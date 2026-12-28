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

/** Sub-poses cycled frame-by-frame inside the `move` state (includes rear/back views!) */
export type MovePose = 'idle' | 'walk' | 'trot' | 'turn' | 'leap' | 'back' | 'backDiag'

export interface CursorTheme {
  id: string
  label: string
  color: string
  glow: string
  isLaser?: boolean
}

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
 * Full hierarchical 2D skeletal rig handles mutated at 60 FPS inside usePetPhysics
 * via native SVG `transform` attributes (spine -> neckHead -> ears, 2-bone tail, 4-leg gait!).
 */
export interface PetRigRefs {
  spine: SVGGElement | null
  neckHead: SVGGElement | null
  tail: SVGGElement | null
  tailTip: SVGGElement | null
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
  scrollBody: SVGGElement | null
  scrollHead: SVGGElement | null
  scrollEarL: SVGGElement | null
  scrollEarR: SVGGElement | null
  scrollTail: SVGGElement | null
  scrollEars: SVGGElement | null
  scrollFace: SVGGElement | null
  scrollBackBand: SVGGElement | null
  scrollSwoosh: SVGGElement | null
}

export interface PawsyDesktopAPI {
  isElectron: boolean
  setOverlayMode: (enabled: boolean) => Promise<boolean>
  getOverlayMode: () => Promise<boolean>
  syncPet: (petId: PetId) => void
  onOverlayChanged: (cb: (enabled: boolean) => void) => () => void
  onCursorPoint: (cb: (pt: { x: number; y: number }) => void) => () => void
  onPetChanged: (cb: (petId: PetId) => void) => () => void
}

declare global {
  interface Window {
    pawsyDesktop?: PawsyDesktopAPI
  }
}
