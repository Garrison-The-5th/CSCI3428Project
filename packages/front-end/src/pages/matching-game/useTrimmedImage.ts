/**
 * Transparent-edge trimming for word images
 *
 * Word images are uploaded as square PNGs, but the drawing often fills only
 * 35-60% of the width, with the rest transparent padding. That makes the
 * drawings look tiny inside the grid cells. This hook crops each image down
 * to its visible drawing (plus a small margin) so `object-fit: contain` can
 * scale the drawing itself to fill its cell without ever spilling past it.
 *
 * Falls back to the original image if it has no transparency, fails to load,
 * or can't be read (e.g. served cross-origin without CORS).
 */
import {useEffect, useState} from 'react'

/** Alpha above this counts as part of the drawing (ignores faint halo pixels) */
const ALPHA_THRESHOLD = 20
/** Breathing room kept around the drawing, as a fraction of its larger side */
const MARGIN = 0.04

// One crop per image URL for the whole session, shared across rounds
const cache = new Map<string, Promise<string>>()

function trimTransparentEdges(src: string): Promise<string> {
  const cached = cache.get(src)
  if (cached) return cached

  const result = new Promise<string>(resolve => {
    const img = new Image()
    img.onerror = () => resolve(src)
    img.onload = () => {
      try {
        const {naturalWidth: width, naturalHeight: height} = img
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d', {willReadFrequently: true})
        if (!ctx) return resolve(src)
        ctx.drawImage(img, 0, 0)
        const {data} = ctx.getImageData(0, 0, width, height)

        // Find the bounding box of the visible pixels
        let minX = width
        let minY = height
        let maxX = -1
        let maxY = -1
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            if (data[(y * width + x) * 4 + 3] > ALPHA_THRESHOLD) {
              if (x < minX) minX = x
              if (x > maxX) maxX = x
              if (y < minY) minY = y
              if (y > maxY) maxY = y
            }
          }
        }

        // Fully transparent, or nothing to trim: keep the original
        if (maxX < 0 || (minX === 0 && minY === 0 && maxX === width - 1 && maxY === height - 1)) {
          return resolve(src)
        }

        const margin = Math.round(Math.max(maxX - minX, maxY - minY) * MARGIN)
        const left = Math.max(0, minX - margin)
        const top = Math.max(0, minY - margin)
        const cropW = Math.min(width, maxX + margin + 1) - left
        const cropH = Math.min(height, maxY + margin + 1) - top

        const out = document.createElement('canvas')
        out.width = cropW
        out.height = cropH
        out.getContext('2d')?.drawImage(canvas, left, top, cropW, cropH, 0, 0, cropW, cropH)
        resolve(out.toDataURL('image/png'))
      } catch {
        // Canvas is tainted (cross-origin image) — use the image as-is
        resolve(src)
      }
    }
    img.src = src
  })

  cache.set(src, result)
  return result
}

/**
 * Returns a cropped version of `src`, or `undefined` while it's being prepared
 * (so callers can hide the image briefly instead of flashing the tiny version).
 */
export function useTrimmedImage(src: string): string | undefined {
  const [trimmed, setTrimmed] = useState<{src: string; result: string}>()

  useEffect(() => {
    let active = true
    trimTransparentEdges(src).then(result => {
      if (active) setTrimmed({src, result})
    })
    return () => {
      active = false
    }
  }, [src])

  // Ignore a stale result left over from the previous image
  return trimmed?.src === src ? trimmed.result : undefined
}
