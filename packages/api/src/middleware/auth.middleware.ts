/**
 * Middleware to handle authentication using JWTs.
 *
 * @author Sean MacDougall
 */

import type {Role} from '@/prisma/client'
import type {NextFunction, Request, Response} from 'express'
import type {JwtPayload} from 'jsonwebtoken'

import jwt from 'jsonwebtoken'

import {prisma} from '@/prisma'

// override Express Request type to include user and role properties
declare global {
  namespace Express {
    interface Request {
      user?: string | undefined
      role?: Role | undefined
    }
  }
}

// helper function to send unauthorized response
const unauthorized = (res: Response) => res.status(401).json({message: 'Unauthorized'})

// middleware to verify JWT and authenticate user
// if an auth token is present and valid, the user's ID and role are attached to req.user and req.role
// the role is read from the database on every request, so a deleted account or a role change takes effect immediately
// tokens issued before the account's last password change are rejected (see tokenVersion)
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return unauthorized(res)
  }

  const token = authHeader.split(' ')[1]!

  let decoded: JwtPayload
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET) as JwtPayload
  } catch {
    return unauthorized(res)
  }

  if (!decoded.sub) {
    return unauthorized(res)
  }

  const user = await prisma.user.findUnique({
    where: {id: decoded.sub},
    select: {id: true, role: true, tokenVersion: true}
  })

  // tokens from before tokenVersion existed have no version, which counts as 0
  if (!user || (decoded.ver ?? 0) !== user.tokenVersion) {
    return unauthorized(res)
  }

  req.user = user.id
  req.role = user.role
  next()
}

// middleware that only lets admins through, must be used after requireAuth
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.role !== 'ADMIN') {
    return res.status(403).json({message: 'Forbidden'})
  }
  next()
}
