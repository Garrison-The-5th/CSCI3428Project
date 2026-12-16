/**
 * Modal for an admin to edit any account's username, name and password.
 *
 * @author Sean MacDougall
 */

import type {ManagedUser} from '@/types'
import type {ModalProps} from '@mantine/core'

import {Button, Group, Modal, PasswordInput, Select, Text, TextInput} from '@mantine/core'
import {isNotEmpty, useForm} from '@mantine/form'
import {useState} from 'react'
import {useRevalidator} from 'react-router'

import {api} from '@/api'
import {getApiError, validatePassword, validateUsername} from '@/utils'

export function EditUserModal({onClose, user, isSelf, ...props}: ModalProps & {user: ManagedUser; isSelf: boolean}) {
  const {id, username, name, role} = user
  const form = useForm({
    mode: 'uncontrolled',
    initialValues: {
      username,
      name,
      password: '',
      role
    },
    validate: {
      username: validateUsername,
      name: isNotEmpty('Name is required'),
      // the password is optional here, leaving it blank keeps the current one
      password: value => (value === '' ? null : validatePassword(value))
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
    // only send what actually changed
    const changes: Partial<typeof values> = {}
    if (values.username.trim() !== username) changes.username = values.username.trim()
    if (values.name.trim() !== name) changes.name = values.name.trim()
    if (values.password !== '') changes.password = values.password
    // you can't change your own role, so there is always at least one admin
    if (!isSelf && values.role !== role) changes.role = values.role

    if (!Object.keys(changes).length) {
      _onClose()
      return
    }

    try {
      const {data} = await api.patch<{token?: string}>(`/users/${id}`, changes)
      // changing your own password signs out every session, the API sends back a fresh token for this one
      if (data.token) {
        localStorage.setItem('AuthToken', data.token)
      }
      revalidate()
      _onClose()
    } catch (err) {
      setError(getApiError(err))
    }
  }

  return (
    <Modal title="Edit account" closeOnClickOutside={false} closeOnEscape={false} onClose={_onClose} {...props}>
      <form onSubmit={form.onSubmit(onSubmit)}>
        <TextInput
          label="Username"
          withAsterisk
          mb="sm"
          key={form.key('username')}
          {...form.getInputProps('username')}
        />
        <TextInput label="Name" withAsterisk mb="sm" key={form.key('name')} {...form.getInputProps('name')} />
        <PasswordInput
          label="New password"
          placeholder="Leave blank to keep the current password"
          description="Setting a new password signs this account out everywhere and unlocks it if it was locked after failed sign-ins."
          key={form.key('password')}
          {...form.getInputProps('password')}
        />
        <Select
          label="Role"
          description={
            isSelf
              ? 'You cannot change your own role.'
              : 'Admins can manage every account. Trusted users can add and edit words and change their own password.'
          }
          data={[
            {value: 'TRUSTED', label: 'Trusted user'},
            {value: 'ADMIN', label: 'Admin'}
          ]}
          allowDeselect={false}
          disabled={isSelf}
          mt="sm"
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
          <Button type="submit">Save changes</Button>
        </Group>
      </form>
    </Modal>
  )
}
