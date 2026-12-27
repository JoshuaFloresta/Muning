import type { PetState } from '../types/pet'

export type StudioClipId =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sit'
  | 'loading'
  | 'lie_down'
  | 'sleep'
  | 'wake_up'
  | 'left_paw'
  | 'right_paw'
  | 'both_paws'
  | 'spin_and_fall'
  | 'purr_and_turn'
  | 'stretch'
  | 'meow'
  | 'roll'
  | 'drag_yarn'

export type StudioDirection = 'nw' | 'n' | 'ne' | 'w' | 'center' | 'e' | 'sw' | 's' | 'se'

export interface StudioClipConfig {
  id: StudioClipId
  label: string
  /** Optional override label using the pet's voice (e.g. Meow / Woof / Squeak) */
  usesVoiceLabel?: boolean
  frames: number
  durationSec: number
  fps: number
  description: string
  /** Matching core FSM state when clicking "Test on mat" */
  playgroundState: PetState
  row: number
  isNew?: boolean
}

export const STUDIO_CLIPS: readonly StudioClipConfig[] = [
  {
    id: 'idle',
    label: 'Idle',
    frames: 32,
    durationSec: 4.0,
    fps: 8,
    description: 'Relaxed standing pose with soft breathing, blinking, and slow tail sway',
    playgroundState: 'move',
    row: 0,
  },
  {
    id: 'walk',
    label: 'Walk',
    frames: 16,
    durationSec: 2.0,
    fps: 8,
    description: 'Smooth 4-beat quadruped walk cycle with alternating paws and head bob',
    playgroundState: 'move',
    row: 1,
  },
  {
    id: 'run',
    label: 'Run',
    frames: 12,
    durationSec: 1.5,
    fps: 8,
    description: 'Energetic bounding run cycle with extended stride and airborne suspension',
    playgroundState: 'move',
    row: 2,
  },
  {
    id: 'sit',
    label: 'Sit',
    frames: 32,
    durationSec: 4.0,
    fps: 8,
    description: 'Calm upright sitting pose with subtle ear twitches and curled tail tip',
    playgroundState: 'load',
    row: 3,
    isNew: true,
  },
  {
    id: 'loading',
    label: 'Loading',
    frames: 32,
    durationSec: 4.0,
    fps: 8,
    description: 'Patient sitting pose with a crisp circular loading spinner on the forehead',
    playgroundState: 'load',
    row: 4,
  },
  {
    id: 'lie_down',
    label: 'Lie down',
    frames: 32,
    durationSec: 4.0,
    fps: 8,
    description: 'Cozy awake sphinx/loaf lounge with blinking eyes and gentle tail flick',
    playgroundState: 'rest',
    row: 5,
    isNew: true,
  },
  {
    id: 'sleep',
    label: 'Sleep',
    frames: 32,
    durationSec: 4.0,
    fps: 8,
    description: 'Curled sleeping loaf with closed eyes, rhythmic breathing, and rising Zzzs',
    playgroundState: 'rest',
    row: 6,
  },
  {
    id: 'wake_up',
    label: 'Wake up',
    frames: 42,
    durationSec: 3.5,
    fps: 12,
    description: 'Transition from sleep to blinking awake, play-bow stretch, and stand up',
    playgroundState: 'move',
    row: 7,
    isNew: true,
  },
  {
    id: 'left_paw',
    label: 'Left paw',
    frames: 16,
    durationSec: 1.6,
    fps: 10,
    description: 'Seated left front paw lifts and slaps cleanly down onto the mat',
    playgroundState: 'left_click',
    row: 8,
  },
  {
    id: 'right_paw',
    label: 'Right paw',
    frames: 16,
    durationSec: 1.6,
    fps: 10,
    description: 'Seated right front paw lifts and slaps cleanly down onto the mat',
    playgroundState: 'right_click',
    row: 9,
  },
  {
    id: 'both_paws',
    label: 'Both paws',
    frames: 20,
    durationSec: 1.8,
    fps: 11,
    description: 'Joyful double-paw hop and pounce swipe with yellow sparkles',
    playgroundState: 'middle_click',
    row: 10,
    isNew: true,
  },
  {
    id: 'spin_and_fall',
    label: 'Spin and fall',
    frames: 48,
    durationSec: 3.6,
    fps: 13,
    description: 'Rapid dizzy spin that tumbles upside-down with flailing paws and orbiting stars',
    playgroundState: 'shake_hard',
    row: 11,
  },
  {
    id: 'purr_and_turn',
    label: 'Purr and turn',
    frames: 40,
    durationSec: 3.2,
    fps: 12,
    description: 'Happy side-to-side purr wiggle with squinting eyes, motion lines, and hearts',
    playgroundState: 'shake_gently',
    row: 12,
  },
  {
    id: 'stretch',
    label: 'Stretch',
    frames: 24,
    durationSec: 2.4,
    fps: 10,
    description: 'Deep front play-bow stretch with chest low, rump high, and upright tail',
    playgroundState: 'drag_yarn',
    row: 13,
    isNew: true,
  },
  {
    id: 'meow',
    label: 'Meow',
    usesVoiceLabel: true,
    frames: 28,
    durationSec: 2.4,
    fps: 11,
    description: 'Expressive vocalization with open mouth, speech bubble, and sound waves',
    playgroundState: 'volume',
    row: 14,
  },
  {
    id: 'roll',
    label: 'Roll',
    frames: 32,
    durationSec: 3.0,
    fps: 11,
    description: 'Crouched OIIA cat-loaf horizontal spin ending in a dizzy star spell',
    playgroundState: 'scroll',
    row: 15,
  },
  {
    id: 'drag_yarn',
    label: 'Drag yarn',
    frames: 16,
    durationSec: 1.6,
    fps: 10,
    description: 'Play-bow chase batting the rolling yellow yarn ball and trailing string',
    playgroundState: 'drag_yarn',
    row: 16,
  },
] as const

export const STUDIO_CLIP_MAP: Record<StudioClipId, StudioClipConfig> = Object.fromEntries(
  STUDIO_CLIPS.map((c) => [c.id, c]),
) as Record<StudioClipId, StudioClipConfig>

export const DIRECTION_GRID: readonly { id: StudioDirection; label: string; arrow: string; yawDeg: number }[] = [
  { id: 'nw', label: 'Back-left (NW)', arrow: '↖', yawDeg: -135 },
  { id: 'n', label: 'Back (N)', arrow: '↑', yawDeg: 180 },
  { id: 'ne', label: 'Back-right (NE)', arrow: '↗', yawDeg: 135 },
  { id: 'w', label: 'Left side (W)', arrow: '←', yawDeg: -90 },
  { id: 'center', label: 'Front (Reset)', arrow: '•', yawDeg: 0 },
  { id: 'e', label: 'Right side (E)', arrow: '→', yawDeg: 90 },
  { id: 'sw', label: 'Front-left (SW)', arrow: '↙', yawDeg: -45 },
  { id: 's', label: 'Front (S)', arrow: '↓', yawDeg: 0 },
  { id: 'se', label: 'Front-right (SE)', arrow: '↘', yawDeg: 45 },
]

export const DIRECTION_YAW_MAP: Record<StudioDirection, number> = Object.fromEntries(
  DIRECTION_GRID.map((d) => [d.id, d.yawDeg]),
) as Record<StudioDirection, number>

export const STUDIO_SPEEDS = [0.25, 0.5, 1] as const
export type StudioSpeed = (typeof STUDIO_SPEEDS)[number]
