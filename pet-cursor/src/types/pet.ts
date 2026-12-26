export type PetId =
  | 'black-cat'
  | 'orange-cat'
  | 'brown-dog'
  | 'pug'
  | 'dachshund'
  | 'golden-retriever'
  | 'hamster'
  | 'rabbit'

export type PetSpecies =
  | 'cat'
  | 'dog'
  | 'pug'
  | 'dachshund'
  | 'retriever'
  | 'hamster'
  | 'rabbit'

export type PetState =
  | 'move'
  | 'left_click'
  | 'right_click'
  | 'middle_click'
  | 'drag_yarn'
  | 'load'
  | 'scroll'
  | 'volume'
  | 'shake_gently'
  | 'shake_hard'
  | 'rest'

export const STATE_PRIORITY: Record<PetState, number> = {
  rest: 1,
  move: 1,
  load: 2,
  scroll: 2,
  left_click: 3,
  right_click: 3,
  middle_click: 3,
  drag_yarn: 4,
  volume: 4,
  shake_gently: 4,
  shake_hard: 5,
}

export interface SpriteSheetFrameMap {
  row: number
  col: number
  frames: number
  fps?: number
}

export interface SpriteSheetConfig {
  src: string
  frameWidth: number
  frameHeight: number
  columns: number
  rows: number
  states: Partial<Record<PetState, SpriteSheetFrameMap>>
  pixelated?: boolean
}

export interface PetPalette {
  body: string
  bodyDark: string
  belly: string
  earOuter: string
  earInner: string
  eye: string
  eyePupil: string
  nose: string
  mouth: string
  cheek?: string
  accent?: string
  collar?: string
}

export interface PetConfig {
  id: PetId
  name: string
  species: PetSpecies
  soundType: 'cat' | 'dog' | 'pug' | 'hamster' | 'rabbit'
  soundText: string
  treatEmoji: 'fish' | 'bone' | 'seed' | 'carrot'
  noteTitle: string
  noteBody: string
  palette: PetPalette
  spriteSheet?: SpriteSheetConfig
}

export interface StateConfig {
  id: PetState
  label: string
  shortLabel: string
  statusText: string
  dotColor: string
  description: string
  triggerHint: string
  priority: number
  minDurationMs: number
  durationMs: number | null
  cooldownMs: number
  loop: boolean
  sheetCoords: { row: number; col: number; frames: number; fps: number }
}

/**
 * Imperative SVG rig handles mutated via native SVG `transform` attributes
 * (explicit viewBox pivot coords = zero origin drift across all browsers!).
 */
export interface PetRigRefs {
  tail: SVGGElement | null
  leftEar: SVGGElement | null
  rightEar: SVGGElement | null
  leftPupil: SVGGElement | null
  rightPupil: SVGGElement | null
  eyelids: SVGGElement | null
  frontPawL: SVGGElement | null
  frontPawR: SVGGElement | null
  backPawL: SVGGElement | null
  backPawR: SVGGElement | null
  scrollBall: SVGGElement | null
  scrollEars: SVGGElement | null
  scrollFace: SVGGElement | null
  scrollBackBand: SVGGElement | null
  scrollSwoosh: SVGGElement | null
}
