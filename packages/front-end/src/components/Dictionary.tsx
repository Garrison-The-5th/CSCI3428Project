import type {Word} from '@/types'

import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Group,
  Image,
  Modal,
  Paper,
  ScrollArea,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Tooltip
} from '@mantine/core'
import {useDisclosure} from '@mantine/hooks'
import {BooksIcon, CardsIcon, MagnifyingGlassIcon, SpeakerHighIcon} from '@phosphor-icons/react'
import Fuse from 'fuse.js'
import {useRef, useState} from 'react'
import {useLoaderData} from 'react-router'

import {wordsLoader} from '@/router/words.loader'
import {toStorageUrl} from '@/utils'
import {ColorSchemeToggle} from './ColorSchemeToggle'
import {ExitButton} from './ExitButton'
import {Flashcards} from './Flashcards'

/**
 * Author: Liam Jay
 * Purpose: Searchable grid of every word in the dictionary, with a switch to
 * practise them as flashcards. Used by the dictionary modal and the
 * standalone dictionary page.
 */
export function DictionaryBrowser() {
  const {words} = useLoaderData<typeof wordsLoader>()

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
  const [showFlashcards, setShowFlashcards] = useState(false)

  const _words = query.length ? fuse.search(query).map(result => result.item) : words
  const wordCards = _words.map(word => <DictionaryCard key={word.id} word={word} />)

  if (showFlashcards) {
    return (
      // pinned between the fixed header and footer so the whole deck fits without scrolling
      <Box
        pos="fixed"
        left={0}
        right={0}
        bg="var(--mantine-color-body)"
        style={{
          top: 'var(--app-shell-header-height, 0px)',
          bottom: 'var(--app-shell-footer-height, 0px)',
          zIndex: 100,
          overflow: 'hidden'
        }}
      >
        <Flashcards words={words} onExit={() => setShowFlashcards(false)} />
      </Box>
    )
  }

  return (
    <Stack>
      <Group wrap="nowrap">
        <TextInput
          placeholder="Search words..."
          leftSection={<MagnifyingGlassIcon size={20} />}
          value={query}
          onChange={e => setQuery(e.currentTarget.value)}
          aria-label="Search dictionary"
          style={{flex: 1}}
        />
        <Button
          variant="default"
          leftSection={<CardsIcon size={20} />}
          onClick={() => setShowFlashcards(true)}
          h="auto"
          p="4px 16px"
        >
          <Stack gap={0} align="center" p="2px">
            {/* TODO: placeholder until an official Mi'kmaq translation is provided by a translator */}
            <Text size="sm" fw={500}>
              [Mi'kmaq translation needed]
            </Text>
            <Text size="12px" style={{opacity: 0.8}}>
              Flashcards
            </Text>
          </Stack>
        </Button>
      </Group>
      <SimpleGrid cols={{xl: 6, lg: 5, md: 4, sm: 3, base: 2}}>{wordCards}</SimpleGrid>
    </Stack>
  )
}

export function Dictionary() {
  const {words} = useLoaderData<typeof wordsLoader>()
  const [opened, {open, close}] = useDisclosure(false)

  return (
    <>
      <Button variant="default" onClick={open} aria-label="Dictionary" h={48} px="sm">
        <Group gap="xs" wrap="nowrap">
          <BooksIcon size={20} />
          <Stack gap={0} align="center" visibleFrom="md">
            <Text size="sm" fw={500} style={{whiteSpace: 'nowrap'}}>
              Kllusuwaqnn Kwilmumkl
            </Text>
            <Text size="12px" style={{opacity: 0.8}}>
              Dictionary
            </Text>
          </Stack>
        </Group>
      </Button>
      {/* The modal unmounts its content when closed, so reopening it always
          starts back on the dictionary rather than the flashcards. */}
      <Modal
        opened={opened}
        onClose={close}
        title={
          <Group gap="sm">
            <ColorSchemeToggle />
            <Text fw="bold">Kllusuwaqnn Kwilmumkl - Dictionary</Text>
            <Badge variant="light">{words.length} words</Badge>
          </Group>
        }
        transitionProps={{transition: 'fade', duration: 200}}
        fullScreen
        centered
        withCloseButton={false}
        scrollAreaComponent={ScrollArea.Autosize}
      >
        <Group justify="flex-end" mb="sm">
          <ExitButton onClick={close} />
        </Group>
        <DictionaryBrowser />
      </Modal>
    </>
  )
}

function DictionaryCard({word}: {word: Word}) {
  return (
    <Paper withBorder style={{overflow: 'hidden'}}>
      <Stack>
        <Image src={toStorageUrl(word.imagePath)} alt={word.mikmaq} fit="cover" />
        <Group p="md" justify="space-between" wrap="nowrap" align="flex-start">
          <Stack gap="xs">
            <Badge variant="light">{word.startMonth}</Badge>
            <div>
              <Text fw="bold">{word.mikmaq}</Text>
              <Text c="dimmed">{word.english}</Text>
            </div>
          </Stack>
          <AudioButton src={toStorageUrl(word.audioPath)} />
        </Group>
      </Stack>
    </Paper>
  )
}

function AudioButton({src}: {src: string}) {
  const audioRef = useRef<HTMLAudioElement>(null)

  const onClick = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0
      audioRef.current.play()
    }
  }

  return (
    <>
      <Tooltip label="Listen to pronounciation">
        <ActionIcon variant="transparent" onClick={onClick}>
          <SpeakerHighIcon size={32} weight="fill" />
        </ActionIcon>
      </Tooltip>
      <audio ref={audioRef} src={src} />
    </>
  )
}
