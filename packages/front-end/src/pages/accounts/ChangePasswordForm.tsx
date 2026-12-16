/**
 * Form for changing your own password. Requires the current password.
 *
 * @author Sean MacDougall
 */

import {Button, PasswordInput, Text} from '@mantine/core'
import {isNotEmpty, useForm} from '@mantine/form'
import {useState} from 'react'

import {api} from '@/api'
import {getApiError, validatePassword} from '@/utils'

export function ChangePasswordForm() {
  const form = useForm({
    mode: 'uncontrolled',
    initialValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    },
    validate: {
      currentPassword: isNotEmpty('Current password is required'),
      newPassword: validatePassword,
      confirmPassword: (value, values) => (value === values.newPassword ? null : 'Passwords do not match')
    }
  })

  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const onSubmit = async ({currentPassword, newPassword}: typeof form.values) => {
    setError(null)
    setSuccess(false)
    try {
      // every session for the account is signed out by a password change, the API sends back a fresh token for this one
      const {data} = await api.patch<{token: string}>('/users/me/password', {currentPassword, newPassword})
      localStorage.setItem('AuthToken', data.token)
      form.reset()
      setSuccess(true)
    } catch (err) {
      setError(getApiError(err))
    }
  }

  return (
    <form onSubmit={form.onSubmit(onSubmit)}>
      <PasswordInput
        label="Current password"
        withAsterisk
        mb="sm"
        key={form.key('currentPassword')}
        {...form.getInputProps('currentPassword')}
      />
      <PasswordInput
        label="New password"
        placeholder="At least 8 characters"
        withAsterisk
        mb="sm"
        key={form.key('newPassword')}
        {...form.getInputProps('newPassword')}
      />
      <PasswordInput
        label="Confirm new password"
        withAsterisk
        key={form.key('confirmPassword')}
        {...form.getInputProps('confirmPassword')}
      />
      {error && (
        <Text c="red" fw="bold" mt="lg" ta="center">
          {error}
        </Text>
      )}
      {success && (
        <Text c="green" fw="bold" mt="lg" ta="center">
          Your password has been updated.
        </Text>
      )}
      <Button type="submit" mt="lg">
        Change password
      </Button>
    </form>
  )
}
