/**
 * Helper for signing login tokens.
 *
 * The token carries the account's tokenVersion. Changing an account's password bumps that version,
 * which makes every token issued before the change stop working.
 *
 * @author Sean MacDougall
 */

import jwt from 'jsonwebtoken'

export const signToken = (user: {id: string; tokenVersion: number}) =>
  jwt.sign({sub: user.id, ver: user.tokenVersion}, process.env.JWT_SECRET, {expiresIn: '7d'})
