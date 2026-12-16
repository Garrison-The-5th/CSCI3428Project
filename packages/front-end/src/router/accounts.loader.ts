/**
 * Loader for the account management page.
 * Admins also get the list of every account, trusted users only need their own info.
 *
 * @author Sean MacDougall
 */

import type {ManagedUser} from '@/types'

import {api} from '@/api'
import {authLoader} from './auth.loader'

export const accountsLoader = async () => {
  const auth = await authLoader()
  if (auth.user.role !== 'ADMIN') {
    return {...auth, users: [] as ManagedUser[]}
  }

  const {data} = await api.get<{users: ManagedUser[]}>('/users')
  return {...auth, users: data.users}
}
