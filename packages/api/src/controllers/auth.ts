/**
 * Controller for authentication routes.
 *
 * @author Sean MacDougall
 * @author Hunter Turner
 */

import {compare} from 'bcryptjs'
import {Router} from 'express'

import {prisma} from '@/prisma'
import {signToken} from '@/token'

export const auth = Router()

const MAX_ATTEMPTS = 3

function hasTenMinutesPassed(pastDate: Date): boolean {
  const TEN_MINUTES_MS = 10 * 60 * 1000
  return Date.now() - pastDate.getTime() >= TEN_MINUTES_MS
}

auth.post('/', async (req, res) => {
  const {username, password} = req.body

  const user = await prisma.user.findUnique({
    where: {username},
    select: {id: true, password: true, loginFailCount: true, loginLastFail: true, tokenVersion: true}
  })

  if (!user) {
    return res.status(401).json({error: 'Invalid username or password'})
  }

  // treat the count as 0 if the last failure was more than 10 minutes ago
  let failCount = user.loginFailCount
  if (failCount !== 0 && user.loginLastFail && hasTenMinutesPassed(user.loginLastFail)) {
    failCount = 0
  }

  // too many recent failures: block the attempt
  if (failCount >= MAX_ATTEMPTS) {
    return res.status(429).json({error: 'Invalid username or password'})
  }

  // wrong password: record the failure and its time
  if (!(await compare(password, user.password))) {
    await prisma.user.update({
      where: {id: user.id},
      data: {loginFailCount: failCount + 1, loginLastFail: new Date()}
    })
    return res.status(401).json({error: 'Invalid username or password'})
  }

  // success: clear the counter if it was set
  if (user.loginFailCount !== 0) {
    await prisma.user.update({
      where: {id: user.id},
      data: {loginFailCount: 0, loginLastFail: null}
    })
  }

  const token = signToken(user)
  return res.json({token})
})