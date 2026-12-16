/**
 * Modal for an admin to create a new trusted user account.
 *
 * @author Sean MacDougall
 */

import type {Role} from '@/types'
import type {ModalProps} from '@mantine/core'

import {Button, Group, Modal, PasswordInput, Select, Text, TextInput} from '@mantine/core'
import {isNotEmpty, useForm} from '@mantine/form'
import {useState} from 'react'
import {useRevalidator} from 'react-router'

import {api} from '@/api'
import {getApiError, validatePassword, validateUsername} from '@/utils'

export function CreateUserModal({onClose, ...props}: ModalProps) {
  const form = useForm({
    mode: 'uncontrolled',
    initialValues: {
      username: '',
      name: '',
      password: '',
      role: 'TRUSTED' as Role
    },
    validate: {
      username: validateUsername,
      name: isNotEmpty('Name is required'),
      password: validatePassword
    }
  })

  const {revalidate} = useRevalidator()
  const [error, setError] = useState<string | null>(null)

  const _onClose = () => {
    form.reset()
    setError(null)
    onClose()
  }

  const onSubmit = async (values: typeof form.values) => {
    try {
      await api.post('/users', values)
      revalidate()
      _onClose()
    } catch (err) {
      setError(getApiError(err))
    }
  }

  return (
    <Modal title="Add user" closeOnClickOutside={false} closeOnEscape={false} onClose={_onClose} {...props}>
      <Text size="sm" c="dimmed" mb="md">
        You choose their first password, and they can change it themselves after signing in.
      </Text>
      <form onSubmit={form.onSubmit(onSubmit)}>
        <TextInput
          label="Username"
          placeholder="Username they will sign in with"
          withAsterisk
          mb="sm"
          key={form.key('username')}
          {...form.getInputProps('username')}
        />
        <TextInput
          label="Name"
          placeholder="Display name"
          withAsterisk
          mb="sm"
          key={form.key('name')}
          {...form.getInputProps('name')}
        />
        <PasswordInput
          label="Password"
          placeholder="At least 8 characters"
          withAsterisk
          mb="sm"
          key={form.key('password')}
          {...form.getInputProps('password')}
        />
        <Select
          label="Role"
          description="Trusted users can add and edit words and change their own password. Admins can also manage every account."
          data={[
            {value: 'TRUSTED', label: 'Trusted user'},
            {value: 'ADMIN', label: 'Admin'}
          ]}
          allowDeselect={false}
          key={form.key('role')}
          {...form.getInputProps('role')}
        />
        {error && (
          <Text c="red" fw="bold" mt="lg" ta="center">
            {error}
          </Text>
        )}
        <Group mt="lg" justify="flex-end">
          <Button variant="default" onClick={_onClose}>
            Cancel
          </Button>
          <Button type="submit">Create user</Button>
        </Group>
      </form>
    </Modal>
  )
}
