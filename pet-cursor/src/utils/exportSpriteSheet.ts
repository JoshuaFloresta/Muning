import { createElement } from 'react'
import { STUDIO_CLIPS } from '../config/spriteClips'
import type { StudioDirection } from '../config/spriteClips'
import type { PetConfig } from '../types/pet'
import { StudioPetFrame } from '../components/StudioPetFrame'

const CELL_SIZE = 128
const COLS = 8

function loadSvgImage(svgMarkup: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = (err) => {
      URL.revokeObjectURL(url)
      reject(err)
    }
    img.src = url
  })
}

/**
 * Renders all 17 Pawsy animation clips (8 evenly sampled frames per row)
 * into a downloadable transparent PNG sprite sheet (`1024×2176`).
 */
export async function exportSpriteSheetPng(
  pet: PetConfig,
  direction: StudioDirection,
  showBones = false,
): Promise<void> {
  const { renderToStaticMarkup } = await import('react-dom/server')
  const rows = STUDIO_CLIPS.length
  const canvas = document.createElement('canvas')
  canvas.width = COLS * CELL_SIZE
  canvas.height = rows * CELL_SIZE
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  for (let r = 0; r < rows; r++) {
    const clip = STUDIO_CLIPS[r]
    for (let c = 0; c < COLS; c++) {
      const sampleFrame = Math.floor((c / COLS) * clip.frames)
      const svgMarkup = renderToStaticMarkup(
        createElement(StudioPetFrame, {
          pet,
          clipId: clip.id,
          frame: sampleFrame,
          totalFrames: clip.frames,
          direction,
          size: CELL_SIZE,
          showBones,
          showShadow: true,
          showPedestal: false,
        }),
      )
      const img = await loadSvgImage(svgMarkup)
      ctx.drawImage(img, c * CELL_SIZE, r * CELL_SIZE, CELL_SIZE, CELL_SIZE)
    }
  }

  const pngUrl = canvas.toDataURL('image/png')
  const a = document.createElement('a')
  a.href = pngUrl
  a.download = `pawsy-${pet.id}-${direction}${showBones ? '-bones' : ''}-spritesheet.png`
  document.body.appendChild(a)
  a.click()
  a.remove()
}
