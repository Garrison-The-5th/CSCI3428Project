/**
 * Success popup shown after a correct answer in the Goat Island game.
 *
 * Author: Liam Jay
 */

import {Button, Modal, Stack, Title} from '@mantine/core'

interface IslandSuccessModalProps {
  opened: boolean
  onNext: () => void
}

export function IslandSuccessModal({opened, onNext}: IslandSuccessModalProps) {
  return (
    <Modal opened={opened} onClose={() => {}} withCloseButton={false} centered radius="lg" size="sm">
      <Stack align="center" gap="lg" py="md">
        <Title order={2} c="green" ta="center" style={{fontSize: '2.5rem'}}>
          Kelu'lk tela'teken!
        </Title>

        <Button onClick={onNext} color="green" size="lg" fullWidth radius="md">
          Si'awi Mila'si
        </Button>
      </Stack>
    </Modal>
  )
}
