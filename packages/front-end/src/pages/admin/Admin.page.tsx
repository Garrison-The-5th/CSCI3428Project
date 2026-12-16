/**
 * Admin page for managing words.
 *
 * @author Sean MacDougall
 */

import {Bilingual} from '@/components/Bilingual'
import type {adminLoader} from '@/router/admin.loader'
import type {Word} from '@/types'
import type {ModalProps, TableData} from '@mantine/core'

import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Checkbox,
  Divider,
  Group,
  Menu,
  Modal,
  Paper,
  Table,
  Text,
  TextInput,
  UnstyledButton
} from '@mantine/core'
import {
  ArrowLeftIcon,
  CaretDownIcon,
  CaretUpDownIcon,
  CaretUpIcon,
  DotsThreeCircleIcon,
  MagnifyingGlassIcon,
  PencilIcon,
  PlusIcon,
  SignOutIcon,
  TrashIcon,
  UserCircleIcon
} from '@phosphor-icons/react'
import Fuse from 'fuse.js'
import {useState} from 'react'
import {Link, useLoaderData, useRevalidator} from 'react-router'

import {api} from '@/api'
import AudioButton from '@/components/AudioButton'
import ImageButton from '@/components/ImageButton'
import {months} from '@/types'
import {toStorageUrl} from '@/utils'
import {CreateWordModal} from './CreateWord.modal'
import {UpdateWordModal} from './UpdateWord.modal'
import {useModalWithTarget} from './use-modal-with-target'

type SortKey = 'mikmaq' | 'english' | 'startMonth'
type Sort = {key: SortKey; direction: 'asc' | 'desc'}

// months in school-year order (the game starts in September)
const schoolYearMonths = [...months.slice(8), ...months.slice(0, 8)]

const compareText = (a: string, b: string) => a.localeCompare(b, undefined, {sensitivity: 'base'})

// sorts a copy of the words; ties are always broken by the Mi'kmaq word, A to Z
const sortWords = (words: Word[], sort: Sort | null) => {
  if (!sort) return words
  const direction = sort.direction === 'asc' ? 1 : -1
  return [...words].sort((a, b) => {
    const result =
      sort.key === 'startMonth'
        ? schoolYearMonths.indexOf(a.startMonth) - schoolYearMonths.indexOf(b.startMonth)
        : compareText(a[sort.key], b[sort.key])
    return result * direction || compareText(a.mikmaq, b.mikmaq)
  })
}

export function AdminPage() {
  const {user, words} = useLoaderData<typeof adminLoader>()

  // sign out button
  const {revalidate} = useRevalidator()
  const signOut = async () => {
    localStorage.removeItem('AuthToken')
    await revalidate()
  }

  const fuse = new Fuse(words, {
    keys: [
      'mikmaq',
      'english',
      {
        name: 'startMonth',
        weight: 0.5
      }
    ],
    threshold: 0.3
  })

  const [query, setQuery] = useState('')
  const searchResults = query.length ? fuse.search(query).map(result => result.item) : words

  // clicking a column header cycles: ascending -> descending -> unsorted
  const [sort, setSort] = useState<Sort | null>(null)
  const toggleSort = (key: SortKey) => {
    setSort(current => {
      if (current?.key !== key) return {key, direction: 'asc'}
      return current.direction === 'asc' ? {key, direction: 'desc'} : null
    })
  }
  const _words = sortWords(searchResults, sort)

  const sortHeader = (label: string, key: SortKey) => {
    const direction = sort?.key === key ? sort.direction : null
    const Icon = direction === 'asc' ? CaretUpIcon : direction === 'desc' ? CaretDownIcon : CaretUpDownIcon
    return (
      <UnstyledButton
        onClick={() => toggleSort(key)}
        aria-label={`Sort by ${label}`}
        style={{font: 'inherit', color: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 4}}
      >
        {label}
        <Icon size={14} />
      </UnstyledButton>
    )
  }

  const createModal = useModalWithTarget<null>()
  const editModal = useModalWithTarget<Word>()
  const deleteModal = useModalWithTarget<Word>()

  const table: TableData = {
    head: [
      sortHeader("Mi'kmaq", 'mikmaq'),
      sortHeader('English', 'english'),
      sortHeader('Month', 'startMonth'),
      'Image',
      'Audio',
      'Created',
      ''
    ],
    body: _words.map(word => [
      word.mikmaq,
      word.english,
      <Badge variant="light">{word.startMonth}</Badge>,
      <ImageButton variant="subtle" key={word.id} src={toStorageUrl(word.imagePath)} />,
      <AudioButton variant="subtle" key={word.id} src={toStorageUrl(word.audioPath)} />,
      <Badge variant="light" c="green">
        {new Date(word.createdAt).toLocaleDateString()}
      </Badge>,
      <Menu>
        <Menu.Target>
          <ActionIcon variant="subtle">
            <DotsThreeCircleIcon size={16} />
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item leftSection={<PencilIcon size={16} />} onClick={() => editModal.open(word)}>
            Edit word
          </Menu.Item>
          <Menu.Item color="red" leftSection={<TrashIcon size={16} />} onClick={() => deleteModal.open(word)}>
            Delete word
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    ])
  }

  return (
    <div>
      <Box p="lg">
        <Group justify="space-between">
          <Group>
            <Button component={Link} to="/" leftSection={<ArrowLeftIcon size={16} />} variant="default">
              <Bilingual mikmaq="Apaja'si" english="Back to app" />
            </Button>
            <Text c="dimmed" size="lg" fw="bold">
              Hello, {user.name}
            </Text>
          </Group>
          <Group>
            <Button component={Link} to="/admin/accounts" leftSection={<UserCircleIcon size={16} />} variant="default">
              {user.role === 'ADMIN' ? 'Accounts' : 'My account'}
            </Button>
            <Button leftSection={<SignOutIcon size={16} />} onClick={signOut} variant="default">
              Sign out
            </Button>
          </Group>
        </Group>
      </Box>
      <Divider />
      <Box p="lg">
        <Group justify="space-between" mb="md">
          <TextInput
            leftSection={<MagnifyingGlassIcon size={16} />}
            placeholder="Search..."
            value={query}
            onChange={e => setQuery(e.currentTarget.value)}
          />
          <div>
            <Button leftSection={<PlusIcon size={16} />} onClick={() => createModal.open()}>
              Add words
            </Button>
          </div>
        </Group>
        <Paper withBorder p="md">
          <Table.ScrollContainer minWidth={1000} maxHeight={500}>
            <Table
              data={table}
              highlightOnHover
              layout="fixed"
              styles={{thead: {backgroundColor: 'light-dark(var(--mantine-color-gray-1), var(--mantine-color-dark-6))'}}}
            />
          </Table.ScrollContainer>
          {!_words.length && (
            <Text c="dimmed" ta="center" mt="md" size="sm">
              No words found
            </Text>
          )}
        </Paper>
      </Box>
      <CreateWordModal opened={createModal.opened} onClose={createModal.close} />
      {editModal.target && (
        <UpdateWordModal opened={editModal.opened} onClose={editModal.close} word={editModal.target} />
      )}
      {deleteModal.target && (
        <DeleteWordModal opened={deleteModal.opened} onClose={deleteModal.close} word={deleteModal.target} />
      )}
    </div>
  )
}

function DeleteWordModal({onClose, word, ...props}: ModalProps & {word: Word}) {
  const {revalidate} = useRevalidator()
  const onDelete = async () => {
    await api.delete(`/words/${word.id}`)
    revalidate()
    onClose()
  }

  const [confirmed, setConfirmed] = useState(false)

  return (
    <Modal title="Delete word" closeOnClickOutside={false} closeOnEscape={false} onClose={onClose} {...props}>
      <Text mb="sm">
        Are you sure you want to delete word&nbsp;
        <Text span c="blue">
          {word.mikmaq}
        </Text>
        ?
      </Text>
      <Checkbox
        checked={confirmed}
        onChange={e => setConfirmed(e.currentTarget.checked)}
        label="I understand that this action cannot be reversed."
      />
      <Group mt="xl" justify="flex-end">
        <Button variant="default" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={onDelete} disabled={!confirmed}>
          Delete word
        </Button>
      </Group>
    </Modal>
  )
}
