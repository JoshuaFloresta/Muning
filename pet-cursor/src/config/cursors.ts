import type { CursorTheme } from '../types/pet'

export const CURSOR_THEMES: readonly CursorTheme[] = [
  {
    id: 'laser-red',
    label: 'Red laser pointer',
    color: '#FF2B42',
    glow: 'rgba(255, 43, 66, 0.42)',
    isLaser: true,
  },
  {
    id: 'yellow',
    label: 'Marigold dot',
    color: '#F4C430',
    glow: 'rgba(244, 196, 48, 0.36)',
  },
  {
    id: 'mint',
    label: 'Mint dot',
    color: '#2DC4A6',
    glow: 'rgba(45, 196, 166, 0.36)',
  },
  {
    id: 'blue',
    label: 'Sky blue dot',
    color: '#3B9EFF',
    glow: 'rgba(59, 158, 255, 0.36)',
  },
  {
    id: 'pink',
    label: 'Pink dot',
    color: '#FF5FA2',
    glow: 'rgba(255, 95, 162, 0.36)',
  },
  {
    id: 'ink',
    label: 'Classic ink',
    color: '#111111',
    glow: 'rgba(17, 17, 17, 0.22)',
  },
] as const

export const DEFAULT_CURSOR_THEME_ID = 'laser-red'
