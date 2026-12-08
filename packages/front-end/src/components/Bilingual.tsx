/**
 * Mi'kmaq text with its smaller English meaning underneath, for buttons and headings.
 *
 * Author: Liam Jay
 */
import {Stack, Text} from '@mantine/core'

export function Bilingual({mikmaq, english}: {mikmaq: string; english: string}) {
  return (
    <Stack component="span" gap={0} align="center">
      <Text span inherit lh={1.2}>
        {mikmaq}
      </Text>
      <Text span size="10px" fw={400} lh={1.2} style={{opacity: 0.8}}>
        {english}
      </Text>
    </Stack>
  )
}
