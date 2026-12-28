import { Cookie, HelpCircle, LayoutGrid, Minus, Monitor, MousePointerClick, Plus, RotateCcw, Volume1, Volume2, VolumeX } from 'lucide-react'
import { CURSOR_THEMES } from '../config/cursors'
import { STATE_MAP } from '../config/states'
import type { CursorTheme, PetConfig, PetState } from '../types/pet'
import { PetAvatar } from './sprites/PetAvatar'

interface TopBarProps {
  activePet: PetConfig
  activeState: PetState
  activeCursor: CursorTheme
  volume: number
  muted: boolean
  isElectron?: boolean
  onSelectCursor: (id: string) => void
  onChangeVolume: (next: number) => void
  onToggleMute: () => void
  onOpenCursorPrompt: () => void
  onOpenAtlas: () => void
  onOpenGuide: () => void
  onTossTreat: () => void
  onResetProps: () => void
}

/**
 * Original Pawsy split floating header:
 * Left: Brand badge + live FSM status dot/label
 * Right: Treat toy launcher, prop reset, Animation Atlas, sound pill, guide
 */
export function TopBar({
  activePet,
  activeState,
  activeCursor,
  volume,
  muted,
  isElectron = false,
  onSelectCursor,
  onChangeVolume,
  onToggleMute,
  onOpenCursorPrompt,
  onOpenAtlas,
  onOpenGuide,
  onTossTreat,
  onResetProps,
}: TopBarProps) {
  const stateCfg = STATE_MAP[activeState]

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 select-none">
      {/* Left Floating Brand & Live Mood Pill */}
      <div className="glass-pill pointer-events-auto flex items-center gap-3 rounded-full py-1.5 pl-2 pr-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4C430]/18 ring-1 ring-[#F4C430]/50">
          <PetAvatar pet={activePet} size={30} />
        </div>
        <div className="flex items-center gap-2.5">
          <span className="font-display text-[19px] font-bold tracking-[-0.02em] text-[#111111] leading-none">
            Pawsy
          </span>
          <span className="hidden h-4 w-px bg-[#111111]/10 sm:block" />
          <span className="hidden items-center gap-1.5 rounded-full bg-[#231E1A]/[0.045] px-2.5 py-1 text-[11.5px] font-semibold text-[#5C5248] sm:inline-flex">
            <span
              className="h-2 w-2 rounded-full transition-colors duration-200"
              style={{ backgroundColor: stateCfg.dotColor }}
            />
            <span>{activePet.name}</span>
            <span className="text-[#9B8F82]">·</span>
            <span className="text-[#231E1A]">{stateCfg.statusText}</span>
          </span>
        </div>
      </div>

      {/* Right Floating Utility Cluster */}
      <div className="glass-pill pointer-events-auto flex items-center gap-1 rounded-full p-1.5">
        <button
          type="button"
          onClick={onTossTreat}
          title="Toss a treat (T)"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#F4C430] px-3.5 py-2 text-[13px] font-bold text-[#111111] shadow-[0_3px_10px_rgba(244,196,48,0.28)] transition-all duration-150 hover:bg-[#E7B622] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
        >
          <Cookie className="h-3.5 w-3.5" strokeWidth={2.4} />
          <span className="hidden sm:inline">Toss treat</span>
        </button>

        {/* Cursor / Laser pointer color swatches */}
        <div
          role="group"
          aria-label="Choose cursor or laser pointer color"
          className="hidden items-center gap-1 rounded-full bg-[#111111]/[0.04] px-2 py-1.5 sm:flex"
        >
          {CURSOR_THEMES.map((th) => {
            const selected = th.id === activeCursor.id
            return (
              <button
                key={th.id}
                type="button"
                onClick={() => onSelectCursor(th.id)}
                title={th.label}
                aria-label={th.label}
                aria-pressed={selected}
                className={`relative h-4 w-4 cursor-pointer rounded-full transition-transform duration-150 hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] ${
                  selected ? 'scale-115 ring-2 ring-[#111111]/75 ring-offset-1 ring-offset-white' : ''
                }`}
                style={{
                  backgroundColor: th.color,
                  boxShadow: th.isLaser && selected ? `0 0 8px ${th.glow}` : undefined,
                }}
              />
            )
          })}
        </div>

        <button
          type="button"
          onClick={onOpenCursorPrompt}
          title={isElectron ? 'Enable Desktop Cursor Mode (Ctrl+Shift+D)' : 'Choose cursor mode'}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#111111]/[0.05] px-2.5 py-2 text-[12.5px] font-semibold text-[#111111] transition-colors hover:bg-[#F4C430]/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C430]"
        >
          {isElectron ? <Monitor className="h-3.5 w-3.5" strokeWidth={2.3} /> : <MousePointerClick className="h-3.5 w-3.5" strokeWidth={2.3} />}
          <span className="hidden lg:inline">{isElectron ? 'Use on desktop' : 'Use cursor'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenAtlas}
          title="Open 17-clip Sprite Sheet Studio"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-semibold text-[#4E443B] transition-colors hover:bg-[#231E1A]/[0.05] hover:text-[#231E1A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A59]"
        >
          <LayoutGrid className="h-3.5 w-3.5" strokeWidth={2.2} />
          <span className="hidden md:inline">Sprite sheet</span>
        </button>

        <button
          type="button"
          onClick={onResetProps}
          aria-label="Reset props position"
          title="Reset yarn & note position"
          className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-full text-[#665B50] transition-colors hover:bg-[#231E1A]/[0.05] hover:text-[#231E1A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A59]"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.2} />
        </button>

        <span className="mx-0.5 h-4 w-px bg-[#231E1A]/10" />

        {/* Master Volume Controls with live percentage readout */}
        <div
          role="group"
          aria-label="Pet sound volume"
          className="flex items-center gap-1 rounded-full bg-[#111111]/[0.04] px-1.5 py-1"
        >
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            aria-pressed={muted}
            title={muted ? 'Sound muted (M)' : `Volume ${volume}% (M to mute)`}
            className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C430] ${
              muted || volume === 0
                ? 'bg-transparent text-[#8E8276] hover:text-[#111111]'
                : 'bg-[#E5F4EF] text-[#286B5B] hover:bg-[#D5ECE4]'
            }`}
          >
            {muted || volume === 0 ? (
              <VolumeX className="h-3.5 w-3.5" strokeWidth={2.3} />
            ) : volume < 50 ? (
              <Volume1 className="h-3.5 w-3.5" strokeWidth={2.3} />
            ) : (
              <Volume2 className="h-3.5 w-3.5" strokeWidth={2.3} />
            )}
          </button>

          <button
            type="button"
            onClick={() => onChangeVolume(volume - 10)}
            aria-label="Decrease volume"
            title="Decrease volume (- / ↓)"
            className="hidden h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#5C5248] transition-colors hover:bg-[#111111]/[0.08] hover:text-[#111111] sm:inline-flex"
          >
            <Minus className="h-3 w-3" strokeWidth={2.6} />
          </button>

          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={muted ? 0 : volume}
            onChange={(e) => onChangeVolume(Number(e.target.value))}
            aria-label="Volume level"
            className="h-1.5 w-14 cursor-pointer appearance-none rounded-full bg-[#111111]/15 accent-[#F4C430] sm:w-20"
          />

          <button
            type="button"
            onClick={() => onChangeVolume(volume + 10)}
            aria-label="Increase volume"
            title="Increase volume (+ / ↑)"
            className="hidden h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#5C5248] transition-colors hover:bg-[#111111]/[0.08] hover:text-[#111111] sm:inline-flex"
          >
            <Plus className="h-3 w-3" strokeWidth={2.6} />
          </button>

          <span
            data-testid="volume-readout"
            className="min-w-[34px] pr-1 text-right font-mono text-[11.5px] font-bold tabular-nums text-[#111111]"
          >
            {muted ? 0 : volume}%
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenGuide}
          aria-label="About Pawsy and shortcuts"
          title="Guide & shortcuts"
          className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-full text-[#665B50] transition-colors hover:bg-[#231E1A]/[0.05] hover:text-[#231E1A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A59]"
        >
          <HelpCircle className="h-4 w-4" strokeWidth={2.1} />
        </button>
      </div>
    </header>
  )
}
