/**
 * Controller for user-related routes.
 *
 * There are two kinds of accounts:
 * - ADMIN: can create, manage and delete every account (username, name, password, role)
 * - TRUSTED: can add/edit words and change their own password
 *
 * Only an admin can create accounts, and an admin chooses whether a new account is a trusted user or an admin.
 * Changing an account's password signs out every existing session for that account.
 *
 * @author Sean MacDougall
 */

import {compare, hash} from 'bcryptjs'
import {Router} from 'express'
import z from 'zod'

import {requireAdmin, requireAuth} from '@/middleware/auth.middleware'
import {prisma} from '@/prisma'
import {Prisma, Role} from '@/prisma/client'
import {signToken} from '@/token'

export const users = Router()

const BCRYPT_ROUNDS = 10

const usernameSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_.-]{3,32}$/, 'Usernames are 3-32 characters: letters, numbers, ".", "_" and "-"')
const nameSchema = z.string().trim().min(1, 'Name is required').max(100, 'Name is too long')
const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')

const createUserSchema = z.object({
  username: usernameSchema,
  name: nameSchema,
  password: passwordSchema,
  role: z.enum(Role).default('TRUSTED')
})

const updateUserSchema = z.object({
  username: usernameSchema.optional(),
  name: nameSchema.optional(),
  password: passwordSchema.optional(),
  role: z.enum(Role).optional()
})

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema
})

// pull a single readable message out of a failed zod parse
const firstIssue = (error: {issues: {message: string}[]}) => error.issues[0]?.message ?? 'Invalid input'

const isPrismaError = (err: unknown, code: string) =>
  err instanceof Prisma.PrismaClientKnownRequestError && err.code === code

// get the currently authenticated user's information
users.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({where: {id: req.user}})
  return res.json({user})
})

// change your own password (admins and trusted users), requires the current password
// every session for the account is signed out, so a fresh token for this session is returned
users.patch('/me/password', requireAuth, async (req, res) => {
  const parsed = changePasswordSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({error: firstIssue(parsed.error)})
  }

  const {currentPassword, newPassword} = parsed.data

  // the password is omitted from queries by default, so it has to be selected explicitly
  const me = await prisma.user.findUniqueOrThrow({where: {id: req.user!}, select: {id: true, password: true}})
  if (!(await compare(currentPassword, me.password))) {
    return res.status(403).json({error: 'Current password is incorrect'})
  }

  if (currentPassword === newPassword) {
    return res.status(400).json({error: 'New password must be different from the current password'})
  }

  const user = await prisma.user.update({
    where: {id: me.id},
    data: {
      password: await hash(newPassword, BCRYPT_ROUNDS),
      tokenVersion: {increment: 1},
      loginFailCount: 0,
      loginLastFail: null
    }
  })
  return res.json({token: signToken(user)})
})

// admin: list every account
users.get('/', requireAuth, requireAdmin, async (_req, res) => {
  const users = await prisma.user.findMany({
    orderBy: [{role: 'asc'}, {username: 'asc'}],
    select: {id: true, username: true, name: true, role: true, createdAt: true}
  })
  return res.json({users})
})

// admin: create an account with a password chosen by the admin
// the role defaults to a trusted user, an admin can choose to make the new account an admin instead
users.post('/', requireAuth, requireAdmin, async (req, res) => {
  const parsed = createUserSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({error: firstIssue(parsed.error)})
  }

  const {username, name, password, role} = parsed.data

  try {
    const user = await prisma.user.create({
      data: {username, name, role, password: await hash(password, BCRYPT_ROUNDS)}
    })
    return res.status(201).json({user})
  } catch (err) {
    if (isPrismaError(err, 'P2002')) {
      return res.status(409).json({error: `The username "${username}" already exists`})
    }
    throw err
  }
})

// admin: change any account's username, name, password and/or role
// setting a new password signs the account out everywhere and clears any failed-login lockout
// an admin cannot change their own role, so there is always at least one admin left
users.patch('/:userId', requireAuth, requireAdmin, async (req, res) => {
  const {userId} = req.params as {userId: string}

  const parsed = updateUserSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({error: firstIssue(parsed.error)})
  }

  const {username, name, password, role} = parsed.data
  if (username === undefined && name === undefined && password === undefined && role === undefined) {
    return res.status(400).json({error: 'Nothing to update'})
  }

  const isSelf = userId === req.user
  if (isSelf && role !== undefined && role !== req.role) {
    return res.status(400).json({error: 'You cannot change your own role'})
  }

  const data: Prisma.UserUpdateInput = {}
  if (username !== undefined) data.username = username
  if (name !== undefined) data.name = name
  if (role !== undefined) data.role = role
  if (password !== undefined) {
    data.password = await hash(password, BCRYPT_ROUNDS)
    data.tokenVersion = {increment: 1}
    data.loginFailCount = 0
    data.loginLastFail = null
  }

  try {
    const user = await prisma.user.update({where: {id: userId}, data})

    // an admin changing their own password signed themselves out too, so give this session a fresh token
    const token = isSelf && password !== undefined ? signToken(user) : undefined
    return res.json({user, token})
  } catch (err) {
    if (isPrismaError(err, 'P2002')) {
      return res.status(409).json({error: `The username "${username}" already exists`})
    }
    if (isPrismaError(err, 'P2025')) {
      return res.status(404).json({error: 'User not found'})
    }
    throw err
  }
})

// admin: delete an account
// the account's sessions stop working immediately, and words they added stay in the dictionary
// an admin cannot delete their own account, so there is always at least one admin left
users.delete('/:userId', requireAuth, requireAdmin, async (req, res) => {
  const {userId} = req.params as {userId: string}

  if (userId === req.user) {
    return res.status(400).json({error: 'You cannot delete your own account'})
  }

  try {
    await prisma.user.delete({where: {id: userId}})
    return res.status(204).end()
  } catch (err) {
    if (isPrismaError(err, 'P2025')) {
      return res.status(404).json({error: 'User not found'})
    }
    throw err
  }
})
