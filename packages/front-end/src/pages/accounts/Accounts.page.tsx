/**
 * Account management page.
 * Admins can create, edit and delete accounts, and edit any account's username, name, password and role.
 * Trusted users can only change their own password.
 *
 * @author Sean MacDougall
 */

import type {accountsLoader} from '@/router/accounts.loader'
import type {ManagedUser} from '@/types'

import {ActionIcon, Badge, Box, Button, Divider, Group, Paper, Table, Text, Title, Tooltip} from '@mantine/core'
import {ArrowLeftIcon, PencilIcon, PlusIcon, SignOutIcon, TrashIcon} from '@phosphor-icons/react'
import {Link, useLoaderData, useRevalidator} from 'react-router'

import {useModalWithTarget} from '../admin/use-modal-with-target'
import {ChangePasswordForm} from './ChangePasswordForm'
import {CreateUserModal} from './CreateUser.modal'
import {DeleteUserModal} from './DeleteUser.modal'
import {EditUserModal} from './EditUser.modal'

export function AccountsPage() {
  const {user, users} = useLoaderData<typeof accountsLoader>()
  const isAdmin = user.role === 'ADMIN'

  // sign out button
  const {revalidate} = useRevalidator()
  const signOut = async () => {
    localStorage.removeItem('AuthToken')
    await revalidate()
  }

  const createModal = useModalWithTarget<null>()
  const editModal = useModalWithTarget<ManagedUser>()
  const deleteModal = useModalWithTarget<ManagedUser>()

  return (
    <div>
      <Box p="lg">
        <Group justify="space-between">
          <Group>
            <Button component={Link} to="/admin" leftSection={<ArrowLeftIcon size={16} />} variant="default">
              Back to words
            </Button>
            <Text c="dimmed" size="lg" fw="bold">
              Hello, {user.name}
            </Text>
          </Group>
          <Button leftSection={<SignOutIcon size={16} />} onClick={signOut} variant="default">
            Sign out
          </Button>
        </Group>
      </Box>
      <Divider />
      <Box p="lg">
        {isAdmin ? (
          <>
            <Group justify="space-between" mb="md">
              <Title order={3}>Accounts</Title>
              <Button leftSection={<PlusIcon size={16} />} onClick={() => createModal.open()}>
                Add user
              </Button>
            </Group>
            <Paper withBorder p="md">
              <Table.ScrollContainer minWidth={700} maxHeight={500}>
                <Table highlightOnHover>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Username</Table.Th>
                      <Table.Th>Name</Table.Th>
                      <Table.Th>Role</Table.Th>
                      <Table.Th>Created</Table.Th>
                      <Table.Th />
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {users.map(account => (
                      <Table.Tr key={account.id}>
                        <Table.Td>
                          {account.username}
                          {account.id === user.id && (
                            <Text span c="dimmed" size="sm">
                              {' '}
                              (you)
                            </Text>
                          )}
                        </Table.Td>
                        <Table.Td>{account.name}</Table.Td>
                        <Table.Td>
                          <Badge variant="light" color={account.role === 'ADMIN' ? 'yellow' : 'blue'}>
                            {account.role === 'ADMIN' ? 'Admin' : 'Trusted'}
                          </Badge>
                        </Table.Td>
                        <Table.Td>{new Date(account.createdAt).toLocaleDateString()}</Table.Td>
                        <Table.Td>
                          <Group gap={4} wrap="nowrap">
                            <Tooltip label="Edit account">
                              <ActionIcon
                                variant="subtle"
                                aria-label={`Edit ${account.username}`}
                                onClick={() => editModal.open(account)}
                              >
                                <PencilIcon size={16} />
                              </ActionIcon>
                            </Tooltip>
                            {/* you can't delete your own account */}
                            <Tooltip label={account.id === user.id ? "You can't delete your own account" : 'Delete account'}>
                              <ActionIcon
                                variant="subtle"
                                color="red"
                                aria-label={`Delete ${account.username}`}
                                disabled={account.id === user.id}
                                onClick={() => deleteModal.open(account)}
                              >
                                <TrashIcon size={16} />
                              </ActionIcon>
                            </Tooltip>
                          </Group>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
            </Paper>
          </>
        ) : (
          <Paper withBorder p="lg" maw={450}>
            <Title order={3} mb="xs">
              My account
            </Title>
            <Text c="dimmed" size="sm" mb="md">
              Signed in as {user.username}. You can change your password here. To change your username or name, ask an
              admin.
            </Text>
            <ChangePasswordForm />
          </Paper>
        )}
      </Box>
      <CreateUserModal opened={createModal.opened} onClose={createModal.close} />
      {editModal.target && (
        <EditUserModal
          opened={editModal.opened}
          onClose={editModal.close}
          user={editModal.target}
          isSelf={editModal.target.id === user.id}
        />
      )}
      {deleteModal.target && (
        <DeleteUserModal opened={deleteModal.opened} onClose={deleteModal.close} user={deleteModal.target} />
      )}
    </div>
  )
}
