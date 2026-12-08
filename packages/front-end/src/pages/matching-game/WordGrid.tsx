/**
 * Word Grid Display Component
 *
 * Description: Renders a 3x3 grid of interactive images within a specific
 * background container. This serves as the main game board where users
 * select images to match the current word.
 *
 * Author: Wenda Tan
 */

import type {Word} from '@/types'

import {AspectRatio, BackgroundImage, Box} from '@mantine/core'

import gridImage from '@/assets/images/items/Grid.png'
import placeholderImage from '@/assets/images/items/Random.jpg'
import {toStorageUrl} from '@/utils'
import classes from './WordGrid.module.css'
import {useTrimmedImage} from './useTrimmedImage'

interface WordGridProps {
  /** Array of Word objects to display. Null entries represent empty slots. */
  words: (Word | null)[]
  /** Callback function when a valid image is clicked. Returns the image path. */
  handleSelection: (selectedImage: string) => void
}

/**
 * Component: WordGrid
 * The main container that layers the interactive items on top of the 'shelf' background.
 */
export function WordGrid({words, handleSelection}: WordGridProps) {
  // 1. Map Data to Components
  // Converts the data array into renderable Panels or Placeholders
  const panels = words.map((word, index) => {
    if (word) {
      return <WordPanel key={index} word={word} onClick={() => handleSelection(word.imagePath)} />
    } else {
      return <WordPanelPlaceholder key={index} />
    }
  })

  // 2. Render Layout
  // Each panel is placed over its own cell of the vine frame (see CELL_COLUMNS / CELL_ROWS)
  return (
    <Box w="100%" maw={550} mx="auto" className={classes.board}>
      <AspectRatio ratio={1}>
        <BackgroundImage src={gridImage} pos="relative" w="100%" h="100%">
          {panels.map((panel, index) => {
            const col = CELL_COLUMNS[index % 3]
            const row = CELL_ROWS[Math.floor(index / 3)]
            return (
              <Box
                key={index}
                className={classes.slot}
                style={{left: `${col.start}%`, width: `${col.size}%`, top: `${row.start}%`, height: `${row.size}%`}}
              >
                {panel}
              </Box>
            )
          })}
        </BackgroundImage>
      </AspectRatio>
    </Box>
  )
}

// --- Layout ---

/**
 * Inner edges of each cell in Grid.png, as percentages of the image size.
 * The vine frame is hand-drawn and its cells are NOT evenly sized (the middle
 * column is wider), so an evenly spaced grid drifts off the cells. These values
 * were measured from the bar positions in the image (x: 44/319/626/898 of 950,
 * y: 41/325/601/888 of 947), inset to clear the vines. Re-measure if Grid.png changes.
 */
const CELL_COLUMNS = [
  {start: 6.5, size: 25.2},
  {start: 35.5, size: 28.5},
  {start: 67.8, size: 24.8}
]
const CELL_ROWS = [
  {start: 6.2, size: 26.2},
  {start: 36.2, size: 25.3},
  {start: 65.4, size: 26.5}
]

/**
 * Renders a clickable game piece (Animal/Item).
 * The image is trimmed to its visible drawing so it fills the cell (see useTrimmedImage).
 * Hover zoom is handled in WordGrid.module.css.
 */
function WordPanel({word, onClick}: {word: Word; onClick: () => void}) {
  const original = toStorageUrl(word.imagePath)
  const trimmed = useTrimmedImage(original)
  return (
    <img
      src={trimmed ?? original}
      data-image-path={word.imagePath}
      alt={word.mikmaq}
      onClick={onClick}
      className={classes.panel}
      // Hidden until trimmed so the small untrimmed version doesn't flash
      style={{visibility: trimmed ? 'visible' : 'hidden'}}
    />
  )
}

/**
 * Renders a placeholder for empty slots or loading states.
 * Non-interactive.
 */
function WordPanelPlaceholder() {
  return <img src={placeholderImage} alt="Placeholder" className={classes.placeholder} />
}
