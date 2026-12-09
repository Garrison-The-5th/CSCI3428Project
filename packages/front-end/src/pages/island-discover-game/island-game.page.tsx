/**
 * Goat Island Eskasoni Animal Game
 *
 * An interactive game where players navigate a map, find animals,
 * and answer Mik'maq language animal words to progress through levels.
 *
 * Author: Wenda Tan
 * Author: Liam Jay
 */

import {Box, Button, Container, Group, Image, Modal, SimpleGrid, Stack, Text, Title} from '@mantine/core'
import {useEffect, useRef, useState} from 'react'

import {Bilingual} from '@/components/Bilingual'
import {ExitButton} from '@/components/ExitButton'
import boyImg from '@/assets/images/island_game/boy.png'
import girlImg from '@/assets/images/island_game/girl.png'
import {type Animal, ANIMALS, FINISH_MAP, GAME_LEVELS} from './island-data'
import {IslandSuccessModal} from './IslandSuccessModal'
import {generateAnimalGame} from './island-randomizer'

/** Width / height of the map images (all 1920x1080) */
const MAP_ASPECT = 16 / 9

// --- Types ---
type CharacterType = 'boy' | 'girl' | null
type GameState = 'select-char' | 'playing' | 'victory'

const STORAGE_KEY = 'island_game_character'

// Builds a fresh random set of answers and options for every level
const newGame = () => generateAnimalGame(ANIMALS, GAME_LEVELS.length)

/**
 * Main Component: IslandGamePage
 */
export function IslandGamePage() {
  // --- STATE ---
  const [character, setCharacter] = useState<CharacterType>(() => {
    return (localStorage.getItem(STORAGE_KEY) as CharacterType) || null
  })

  const [gameState, setGameState] = useState<GameState>(() => {
    return localStorage.getItem(STORAGE_KEY) ? 'playing' : 'select-char'
  })

  const [currentLevelIdx, setCurrentLevelIdx] = useState(0)

  // Random answers/options for this play-through (regenerated on restart)
  const [game, setGame] = useState(newGame)

  // Quiz & Modal States
  const [quizOpen, setQuizOpen] = useState(false)
  const [wrongAttempts, setWrongAttempts] = useState(0)
  const [showGameOver, setShowGameOver] = useState(false)
  const [showSuccessModal, setShowSuccessModal] = useState(false)

  const mapRef = useRef<HTMLDivElement>(null)
  // One shared player, so a new click cuts off the previous clip instead of overlapping it
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => () => audioRef.current?.pause(), [])

  const currentLevel = GAME_LEVELS[currentLevelIdx]
  const targetAnimal = game.correctAnswers[currentLevelIdx]
  const quizOptions = game.levelOptions[currentLevelIdx] ?? []

  // --- LOGIC ---

  const handleCharacterSelect = (char: 'boy' | 'girl') => {
    localStorage.setItem(STORAGE_KEY, char)
    setCharacter(char)
    setGameState('playing')
  }

  const handleChangeCharacter = () => {
    localStorage.removeItem(STORAGE_KEY)
    setCharacter(null)
    setGameState('select-char')
    setGame(newGame())
    setCurrentLevelIdx(0)
    setWrongAttempts(0)
    setShowGameOver(false)
    setQuizOpen(false)
    setShowSuccessModal(false)
  }

  const playAudio = (clip: string) => {
    audioRef.current ??= new Audio()
    audioRef.current.src = clip
    audioRef.current.play().catch(() => {})
  }

  const handleOptionClick = (selected: Animal) => {
    playAudio(selected.audio)

    if (selected.id === targetAnimal.id) {
      // 1. Close the quiz
      setQuizOpen(false)
      // 2. Reset wrong attempts
      setWrongAttempts(0)
      // 3. Open Success Modal (Game pauses here until they click Next)
      setShowSuccessModal(true)
    } else {
      // Wrong Answer Logic
      if (wrongAttempts === 0) {
        setWrongAttempts(1)
      } else {
        setQuizOpen(false)
        setShowGameOver(true)
      }
    }
  }

  const handleNextLevel = () => {
    setShowSuccessModal(false)

    if (currentLevelIdx + 1 >= GAME_LEVELS.length) {
      setGameState('victory')
    } else {
      setCurrentLevelIdx(prev => prev + 1)
    }
  }

  const restartGame = () => {
    setGame(newGame())
    setCurrentLevelIdx(0)
    setWrongAttempts(0)
    setShowGameOver(false)
    setQuizOpen(false)
    setShowSuccessModal(false)
    setGameState('playing')
  }

  const handleMapClick = (e: React.MouseEvent) => {
    if (!mapRef.current) return
    const rect = mapRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const xPercent = Math.round((x / rect.width) * 100)
    const yPercent = Math.round((y / rect.height) * 100)
    console.log(`COORDINATES FOR LEVEL ${currentLevelIdx}:`)
    console.log(`top: '${yPercent}%', left: '${xPercent}%'`)
  }

  // --- RENDER 1: SELECTION SCREEN ---
  if (gameState === 'select-char') {
    return (
      <Container py="sm" size="sm" h="var(--app-height)" style={{display: 'flex', alignItems: 'center', overflow: 'hidden'}}>
        <Stack align="center" gap="xl" w="100%">
          <Title order={1} ta="center">
            Choose Your Character
          </Title>
          <Group gap="xl" justify="center" style={{flexDirection: 'row'}}>
            <Stack
              align="center"
              onClick={() => handleCharacterSelect('boy')}
              style={{cursor: 'pointer', transition: 'transform 0.2s'}}
            >
              <Image src={boyImg} w={{base: 120, md: 180}} />
              <Button size="lg" fullWidth>
                Mila'si
              </Button>
            </Stack>
            <Stack
              align="center"
              onClick={() => handleCharacterSelect('girl')}
              style={{cursor: 'pointer', transition: 'transform 0.2s'}}
            >
              <Image src={girlImg} w={{base: 120, md: 180}} />
              <Button size="lg" fullWidth>
                Mila'si
              </Button>
            </Stack>
          </Group>
        </Stack>
      </Container>
    )
  }

  // --- RENDER 2: MAIN GAME ---
  return (
    // Fixed to the space between the header and footer, with page scrolling off;
    // the map shrinks to fit whatever height the top bar leaves
    <Container
      fluid
      p={{base: 'xs', md: 'lg'}}
      h="var(--app-height)"
      style={{display: 'flex', flexDirection: 'column', overflow: 'hidden'}}
    >
      {/* Top Bar */}
      <Group justify="space-between" mb="sm" align="flex-end" style={{flex: 'none'}}>
        <Stack gap={0}>
          <Title order={2} fw={800}>
            Te'puljwe'kati Waisisk
          </Title>
          <Title order={4} c="dimmed">
            Level {currentLevelIdx + 1}
          </Title>
        </Stack>

        <Button variant="subtle" size="xs" color="gray" onClick={handleChangeCharacter}>
          <Bilingual mikmaq="Sa'se'wa'lsi" english="Change Character" />
        </Button>
      </Group>

      {/* --- MODALS --- */}

      {/* 1. Game Over Modal */}
      <Modal opened={showGameOver} onClose={() => {}} withCloseButton={false} centered title="">
        <Stack align="center">
          <Text c="green" fw={700} size="xl">
            Me' mna'q
          </Text>
          <Text ta="center">Tetpaqa'q:</Text>
          <Image src={targetAnimal?.image} w={120} fit="contain" />
          <Text fw={900} size="lg">
            {targetAnimal?.mikmaq}
          </Text>
          <Button fullWidth onClick={restartGame} color="green">
            Mila'si Ap
          </Button>
        </Stack>
      </Modal>

      {/* 2. Success Modal */}
      <IslandSuccessModal opened={showSuccessModal} onNext={handleNextLevel} />

      {/* 3. Quiz Modal */}
      <Modal
        opened={quizOpen}
        onClose={() => !wrongAttempts && setQuizOpen(false)}
        title={`Taluisit wla waisis: ${targetAnimal?.mikmaq}?`}
        size="lg"
        centered
        withCloseButton={false}
        styles={{content: {overflow: 'hidden'}}}
      >
        <Stack>
          {!wrongAttempts && (
            <Group justify="flex-end">
              <ExitButton onClick={() => setQuizOpen(false)} />
            </Group>
          )}
          {wrongAttempts === 1 && (
            <Text c="purple" ta="center" fw={700}>
              Me' mna'q
            </Text>
          )}
          <SimpleGrid cols={{base: 1, sm: 3}}>
            {quizOptions.map(animal => (
              <Stack
                key={animal.id}
                align="center"
                onClick={() => handleOptionClick(animal)}
                p="xs"
                style={{
                  cursor: 'pointer',
                  border: '2px solid var(--mantine-color-default-border)',
                  borderRadius: 8,
                  transition: 'background 0.2s'
                }}
              >
                <Image src={animal.image} h={120} w="auto" fit="contain" />
              </Stack>
            ))}
          </SimpleGrid>
        </Stack>
      </Modal>

      {/* --- MAP AREA --- */}
      {/* Fills the remaining height; acts as a size container so the map can scale to it */}
      <Box
        p={4}
        style={{
          flex: 1,
          minHeight: 0,
          containerType: 'size',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <Box
          ref={mapRef}
          onClick={handleMapClick}
          pos="relative"
          style={{
            // Largest 16:9 box that fits both the width and height available (all maps are 1920x1080).
            // Keeping the exact ratio matters: character positions are percentages of the map.
            width: `min(100cqw, 1300px, calc(100cqh * ${MAP_ASPECT}))`,
            aspectRatio: MAP_ASPECT,
            borderRadius: 16,
            overflow: 'hidden',
            // White frame drawn as a ring so it doesn't eat into the map's 16:9 area
            boxShadow: '0 0 0 4px white, 0 4px 12px rgba(0,0,0,0.15)',
            cursor: 'crosshair'
          }}
        >
          <Image
            src={gameState === 'victory' ? FINISH_MAP : currentLevel.mapImage}
            w="100%"
            h="100%"
            style={{display: 'block'}}
          />

          {gameState === 'victory' && (
            <Stack
              align="center"
              justify="center"
              pos="absolute"
              top={0}
              left={0}
              w="100%"
              h="100%"
              bg="color-mix(in srgb, var(--mantine-color-body) 60%, transparent)"
            >
              <Title order={1} c="green" style={{textShadow: '2px 2px var(--mantine-color-body)', fontSize: '3rem'}}>
                Kisu'lkw!
              </Title>
              <Group mt="md">
                <Button size="xl" onClick={restartGame}>
                  Mila'si Ap
                </Button>
                <Button size="xl" variant="outline" onClick={handleChangeCharacter}>
                  <Bilingual mikmaq="Sa'se'wa'lsi" english="Pick Character" />
                </Button>
              </Group>
            </Stack>
          )}

          {gameState !== 'victory' && (
            <Box
              onClick={e => {
                e.stopPropagation()
                setQuizOpen(true)
              }}
              style={{
                position: 'absolute',
                top: currentLevel.characterPos.top,
                left: currentLevel.characterPos.left,
                width: 'clamp(60px, 15%, 150px)',
                transform: 'translate(-50%, -50%)',
                cursor: 'pointer',
                transition: 'top 0.5s, left 0.5s',
                zIndex: 10
              }}
            >
              <Box style={{animation: 'bounce 2s infinite'}}>
                <Image src={character === 'boy' ? boyImg : girlImg} />
              </Box>
            </Box>
          )}
        </Box>
      </Box>

      <style>{`
        @keyframes bounce {
            0%, 20%, 50%, 80%, 100% {transform: translateY(0);}
            40% {transform: translateY(-10px);}
            60% {transform: translateY(-5px);}
        }
      `}</style>
    </Container>
  )
}
