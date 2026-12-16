/**
 * Helpers for pulling a readable message out of a failed API request.
 *
 * @author Sean MacDougall
 */

import axios from 'axios'

// the API responds with {error: 'message'} for most account errors
export const getApiError = (err: unknown, fallback = 'Something went wrong. Please try again.') => {
  if (axios.isAxiosError(err)) {
    const message = err.response?.data?.error
    if (typeof message === 'string') {
      return message
    }
  }
  return fallback
}
