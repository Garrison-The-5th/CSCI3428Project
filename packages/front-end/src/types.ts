/** Global types */

export const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
] as const

export type Month = (typeof months)[number]

export type Word = {
  id: string
  mikmaq: string
  english: string
  startMonth: Month
  imagePath: string
  audioPath: string
  createdAt: string
}

export type Role = 'ADMIN' | 'TRUSTED'

// the signed-in user
export type User = {
  id: string
  username: string
  name: string
  role: Role
}

// a user as listed on the account management page (admin only)
export type ManagedUser = User & {
  createdAt: string
}
