/**
 * Modal for creating new words in bulk.
 *
 * Step 1 asks how many words to add. Step 2 shows an editable table with that many rows
 * (Month dropdown, Mi'kmaq text, English text, image upload, audio upload). Every field in
 * every row is required; on submit, invalid cells are highlighted in red and nothing is created
 * until all rows are valid.
 *
 * @author Sean MacDougall
 */

import type {ModalProps} from '@mantine/core'

import {Button, FileInput, Group, Modal, NumberInput, Select, Table, Text, TextInput} from '@mantine/core'
import {isAxiosError} from 'axios'
import {serialize} from 'object-to-formdata'
import {useState} from 'react'
import {useRevalidator} from 'react-router'

import {api} from '@/api'
import {months} from '@/types'

const MAX_WORDS = 50

type Field = 'startMonth' | 'mikmaq' | 'english' | 'image' | 'audio'

type Row = {
  key: number
  startMonth: string | null
  mikmaq: string
  english: string
  image: File | null
  audio: File | null
}

let nextKey = 0
const blankRow = (): Row => ({key: nextKey++, startMonth: null, mikmaq: '', english: '', image: null, audio: null})

// same rule as before: every field must be filled out (text is trimmed)
const isMissing = (row: Row, field: Field) => {
  const value = row[field]
  return typeof value === 'string' ? value.trim() === '' : !value
}

const fields: Field[] = ['startMonth', 'mikmaq', 'english', 'image', 'audio']
const isRowValid = (row: Row) => fields.every(field => !isMissing(row, field))

export function CreateWordModal({onClose, ...props}: ModalProps) {
  const {revalidate} = useRevalidator()

  const [count, setCount] = useState<number | string>(1)
  const [rows, setRows] = useState<Row[] | null>(null) // null = still on the "how many?" step
  const [showErrors, setShowErrors] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [failMessage, setFailMessage] = useState<string | null>(null)

  const _onClose = () => {
    setCount(1)
    setRows(null)
    setShowErrors(false)
    setFailMessage(null)
    onClose()
  }

  const countValid = typeof count === 'number' && Number.isInteger(count) && count >= 1 && count <= MAX_WORDS

  const onContinue = () => {
    if (!countValid) return
    setRows(Array.from({length: count as number}, blankRow))
  }

  const updateRow = <K extends Field>(key: number, field: K, value: Row[K]) => {
    setRows(current => current && current.map(row => (row.key === key ? {...row, [field]: value} : row)))
  }

  const onSubmit = async () => {
    if (!rows) return
    setFailMessage(null)

    // highlight everything that's missing and stop if any word is invalid
    if (!rows.every(isRowValid)) {
      setShowErrors(true)
      return
    }

    setSubmitting(true)
    const remaining: Row[] = []
    let message = 'Something went wrong.'
    for (const row of rows) {
      try {
        const {startMonth, mikmaq, english, image, audio} = row
        await api.post('/words', serialize({startMonth, mikmaq, english, image, audio}))
      } catch (e) {
        // show the server's explanation (e.g. a duplicate word) when it gave one
        const serverError = isAxiosError(e) ? e.response?.data?.error : undefined
        if (typeof serverError === 'string') message = serverError
        remaining.push(row)
      }
    }
    setSubmitting(false)
    await revalidate()

    if (remaining.length === 0) {
      _onClose()
    } else {
      // keep only the words that failed so they can be retried without creating duplicates
      setRows(remaining)
      setFailMessage(message)
    }
  }

  const hasError = (row: Row, field: Field) => showErrors && isMissing(row, field)
  const invalidRowCount = rows && showErrors ? rows.filter(row => !isRowValid(row)).length : 0

  return (
    <Modal
      title="Add new words"
      size={rows ? '95%' : 'sm'}
      closeOnClickOutside={false}
      closeOnEscape={false}
      onClose={_onClose}
      {...props}
    >
      {!rows ? (
        <form
          onSubmit={e => {
            e.preventDefault()
            onContinue()
          }}
        >
          <NumberInput
            label="How many words do you want to add?"
            min={1}
            max={MAX_WORDS}
            allowDecimal={false}
            allowNegative={false}
            clampBehavior="strict"
            value={count}
            onChange={setCount}
            error={count !== '' && !countValid ? `Enter a number from 1 to ${MAX_WORDS}` : undefined}
            data-autofocus
          />
          <Group mt="lg" justify="flex-end">
            <Button variant="default" onClick={_onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!countValid}>
              Continue
            </Button>
          </Group>
        </form>
      ) : (
        <form
          onSubmit={e => {
            e.preventDefault()
            onSubmit()
          }}
        >
          <Table.ScrollContainer minWidth={900} maxHeight="60vh">
            <Table withTableBorder withColumnBorders stickyHeader verticalSpacing="xs">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th w={40}>#</Table.Th>
                  <Table.Th w={170}>Starts in *</Table.Th>
                  <Table.Th>Mi&apos;kmaq *</Table.Th>
                  <Table.Th>English *</Table.Th>
                  <Table.Th>Image *</Table.Th>
                  <Table.Th>Audio *</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {rows.map((row, i) => (
                  <Table.Tr key={row.key}>
                    <Table.Td>{i + 1}</Table.Td>
                    <Table.Td>
                      <Select
                        placeholder="Month"
                        data={months}
                        searchable
                        aria-label={`Row ${i + 1} starting month`}
                        value={row.startMonth}
                        onChange={value => updateRow(row.key, 'startMonth', value)}
                        error={hasError(row, 'startMonth')}
                      />
                    </Table.Td>
                    <Table.Td>
                      <TextInput
                        placeholder="Word in Mi'kmaq"
                        aria-label={`Row ${i + 1} Mi'kmaq word`}
                        value={row.mikmaq}
                        onChange={e => updateRow(row.key, 'mikmaq', e.currentTarget.value)}
                        error={hasError(row, 'mikmaq')}
                      />
                    </Table.Td>
                    <Table.Td>
                      <TextInput
                        placeholder="Word in English"
                        aria-label={`Row ${i + 1} English word`}
                        value={row.english}
                        onChange={e => updateRow(row.key, 'english', e.currentTarget.value)}
                        error={hasError(row, 'english')}
                      />
                    </Table.Td>
                    <Table.Td>
                      <FileInput
                        placeholder="Upload an image"
                        aria-label={`Row ${i + 1} image`}
                        clearable
                        accept="image/*"
                        value={row.image}
                        onChange={file => updateRow(row.key, 'image', file)}
                        error={hasError(row, 'image')}
                      />
                    </Table.Td>
                    <Table.Td>
                      <FileInput
                        placeholder="Upload an audio file"
                        aria-label={`Row ${i + 1} audio`}
                        clearable
                        accept="audio/*"
                        value={row.audio}
                        onChange={file => updateRow(row.key, 'audio', file)}
                        error={hasError(row, 'audio')}
                      />
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
          {invalidRowCount > 0 && (
            <Text c="red" fw="bold" mt="lg" ta="center">
              {invalidRowCount === 1 ? '1 word has' : `${invalidRowCount} words have`} missing fields. Fill in everything
              highlighted in red.
            </Text>
          )}
          {failMessage && (
            <Text c="red" fw="bold" mt="lg" ta="center">
              {failMessage} The words that couldn&apos;t be created are still listed. Please fix them and try again.
            </Text>
          )}
          <Group mt="lg" justify="flex-end">
            <Button variant="default" onClick={_onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Create {rows.length === 1 ? 'word' : 'words'}
            </Button>
          </Group>
        </form>
      )}
    </Modal>
  )
}
