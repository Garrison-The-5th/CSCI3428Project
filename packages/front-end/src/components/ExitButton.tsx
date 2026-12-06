/**
 * Purpose: Shared exit button for modals and games. Replaces the "X" close button with the Tuwey (leave) image
 * and the Mi'kmaq word "Tuwey" underneath.
 *
 * Author: Liam Jay
 */
import {Image, Stack, Text, UnstyledButton} from '@mantine/core'
import {Link} from 'react-router'

import exitImg from '@/assets/images/characters/exitphototuwey.png'

type ExitButtonProps = {
  onClick?: () => void
  /** Navigate to this route instead of calling onClick */
  to?: string
}

export function ExitButton({onClick, to}: ExitButtonProps) {
  const content = (
    <Stack gap={2} align="center">
      <Image src={exitImg} alt="Tuwey" w={48} h={48} fit="contain" />
      <Text size="xs" fw={700}>
        Tuwey
      </Text>
    </Stack>
  )

  if (to) {
    return (
      <UnstyledButton component={Link} to={to} aria-label="Tuwey (exit)" data-cy="exit-button">
        {content}
      </UnstyledButton>
    )
  }
  return (
    <UnstyledButton onClick={onClick} aria-label="Tuwey (exit)" data-cy="exit-button">
      {content}
    </UnstyledButton>
  )
}
