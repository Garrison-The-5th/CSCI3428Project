/**
 * Modal for an admin to delete an account. Words the account added are kept.
 *
 * @author Sean MacDougall
 */

import type {ManagedUser} from '@/types'
import type {ModalProps} from '@mantine/core'

import {Button, Checkbox, Group, Modal, Text} from '@mantine/core'
import {useState} from 'react'
import {useRevalidator} from 'react-router'

import {api} from '@/api'
import {getApiError} from '@/utils'

export function DeleteUserModal({onClose, user, ...props}: ModalProps & {user: ManagedUser}) {
  const {revalidate} = useRevalidator()
  const [confirmed, setConfirmed] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const _onClose = () => {
    setConfirmed(false)
    setError(null)
    onClose()
  }

  const onDelete = async () => {
    try {
      await api.delete(`/users/${user.id}`)
      revalidate()
      _onClose()
    } catch (err) {
      setError(getApiError(err))
    }
  }

  return (
    <Modal title="Delete account" closeOnClickOutside={false} closeOnEscape={false} onClose={_onClose} {...props}>
      <Text mb="xs">
        Are you sure you want to delete the account&nbsp;
        <Text span c="blue">
          {user.username}
        </Text>
        ?
      </Text>
      <Text size="sm" c="dimmed" mb="sm">
        They will be signed out immediately and will no longer be able to sign in. Words they added stay in the
        dictionary.
      </Text>
      <Checkbox
        checked={confirmed}
        onChange={e => setConfirmed(e.currentTarget.checked)}
        label="I understand that this action cannot be reversed."
      />
      {error && (
        <Text c="red" fw="bold" mt="lg" ta="center">
          {error}
        </Text>
      )}
      <Group mt="xl" justify="flex-end">
        <Button variant="default" onClick={_onClose}>
          Cancel
        </Button>
        <Button color="red" onClick={onDelete} disabled={!confirmed}>
          Delete account
        </Button>
      </Group>
    </Modal>
  )
}
