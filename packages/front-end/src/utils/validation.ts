/**
 * Form validators for account fields. These mirror the rules enforced by the API.
 *
 * @author Sean MacDougall
 */

export const MIN_PASSWORD_LENGTH = 8

export const validateUsername = (value: string) =>
  /^[A-Za-z0-9_.-]{3,32}$/.test(value.trim())
    ? null
    : 'Usernames are 3-32 characters: letters, numbers, ".", "_" and "-"'

export const validatePassword = (value: string) =>
  value.length >= MIN_PASSWORD_LENGTH ? null : `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
