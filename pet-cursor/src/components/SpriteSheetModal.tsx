import {
  Bone,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Download,
  Grid3x3,
  Pause,
  Play,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { PET_PRESETS } from '../config/pets'
import {
  DIRECTION_GRID,
  STUDIO_CLIPS,
  STUDIO_CLIP_MAP,
  STUDIO_SPEEDS,
} from '../config/spriteClips'
import type { StudioClipId, StudioDirection, StudioSpeed } from '../config/spriteClips'
import type { PetConfig, PetId, PetState } from '../types/pet'
import { exportSpriteSheetPng } from '../utils/exportSpriteSheet'
import { StudioPetFrame } from './StudioPetFrame'
import { PetAvatar } from './sprites/PetAvatar'

interface SpriteSheetModalProps {
  open: boolean
  pet: PetConfig
  muted?: boolean
  onSelectPet?: (id: PetId) => void
  onToggleMute?: () => void
  onClose: () => void
  onTestState: (state: PetState) => void
}

type StudioTab = 'studio' | 'grid' | 'json'

const GRID_PREVIEW_COLS = 8

function getClipDisplayLabel(clipLabel: string, usesVoiceLabel: boolean | undefined, pet: PetConfig) {
  if (!usesVoiceLabel) return clipLabel
  const raw = pet.soundText.replace(/!+$/, '').toLowerCase()
  return raw.charAt(0).toUpperCase() + raw.slice(1)
}

/**
 * Interactive Pawsy Sprite Sheet Studio:
 * - 17 complete clips (all 16 from the reference studio + Drag yarn)
 * - Frame-exact playback, scrubber, 0.25x / 0.5x / 1x speeds
 * - 8-direction compass turntable (N, NE, E, SE, S, SW, W, NW)
 * - Color-coded `Show bones` skeleton rig overlay
 * - Full 17×8 sprite-sheet grid view, copyable JSON, & real transparent PNG export
 */
export function SpriteSheetModal({
  open,
  pet,
  muted = false,
  onSelectPet,
  onToggleMute,
  onClose,
  onTestState,
}: SpriteSheetModalProps) {
  const [tab, setTab] = useState<StudioTab>('studio')
  const [clipId, setClipId] = useState<StudioClipId>('idle')
  const [direction, setDirection] = useState<StudioDirection>('se')
  const [frame, setFrame] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState<StudioSpeed>(1)
  const [showBones, setShowBones] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [copied, setCopied] = useState(false)

  const clip = STUDIO_CLIP_MAP[clipId]
  const totalFrames = clip.frames
  const safeFrame = frame % totalFrames

  // Close on Escape
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (tab === 'studio' && e.code === 'Space' && e.target === document.body) {
        e.preventDefault()
        setPlaying((p) => !p)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose, tab])

  // Frame-exact RAF playback timer honoring speed (0.25x / 0.5x / 1x)
  useEffect(() => {
    if (!open || !playing || tab !== 'studio') return
    let rafId = 0
    let last = performance.now()
    let acc = 0
    const msPerFrame = (clip.durationSec * 1000) / clip.frames

    const step = (now: number) => {
      const dt = Math.min(100, now - last)
      last = now
      acc += dt * speed
      if (acc >= msPerFrame) {
        const advance = Math.floor(acc / msPerFrame)
        acc -= advance * msPerFrame
        setFrame((prev) => (prev + advance) % clip.frames)
      }
      rafId = requestAnimationFrame(step)
    }

    rafId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafId)
  }, [open, playing, tab, clip.durationSec, clip.frames, speed])

  if (!open) return null

  const handleSelectClip = (next: StudioClipId) => {
    setClipId(next)
    setFrame(0)
    setPlaying(true)
    setTab('studio')
  }

  const handleStep = (delta: number) => {
    setPlaying(false)
    setFrame((prev) => (prev + delta + totalFrames) % totalFrames)
  }

  const handleExportPng = async () => {
    if (exporting) return
    setExporting(true)
    try {
      await exportSpriteSheetPng(pet, direction, showBones)
    } finally {
      setExporting(false)
    }
  }

  const dirInfo = DIRECTION_GRID.find((d) => d.id === direction) ?? DIRECTION_GRID[8]
  const displayClipName = getClipDisplayLabel(clip.label, clip.usesVoiceLabel, pet)

  const sheetTemplate = {
    petId: pet.id,
    src: `/sprites/${pet.id}-${direction}.png`,
    frameWidth: 128,
    frameHeight: 128,
    columns: GRID_PREVIEW_COLS,
    rows: STUDIO_CLIPS.length,
    clips: Object.fromEntries(
      STUDIO_CLIPS.map((c) => [
        c.id,
        {
          row: c.row,
          frames: c.frames,
          durationSec: c.durationSec,
          fps: c.fps,
          playgroundState: c.playgroundState,
        },
      ]),
    ),
  }

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(sheetTemplate, null, 2))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard fallback ignored
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/35 p-3 backdrop-blur-[4px] sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-title"
      onClick={onClose}
    >
      <div
        className="anim-modal-in flex max-h-[92vh] w-full max-w-[1140px] flex-col overflow-hidden rounded-[28px] bg-[#F9F9F9] shadow-[0_28px_80px_rgba(17,17,17,0.2)] ring-1 ring-[#111111]/10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Studio Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#111111]/[0.07] bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4C430]/20 ring-2 ring-[#F4C430]">
              <PetAvatar pet={pet} size={28} />
            </div>
            <div>
              <h2 id="studio-title" className="font-display text-[17px] font-bold leading-tight text-[#111111]">
                {pet.name} · Sprite Studio
              </h2>
              <p className="text-[11.5px] text-[#756A5E]">
                17 animation clips · 8 directions · Skeleton rig
              </p>
            </div>
          </div>

          {/* Center Tabs & PNG Download */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-1 rounded-full bg-[#111111]/[0.045] p-1">
              {(
                [
                  { id: 'studio', label: 'Studio', icon: SlidersHorizontal },
                  { id: 'grid', label: 'Full grid', icon: Grid3x3 },
                  { id: 'json', label: 'JSON', icon: Code2 },
                ] as const
              ).map((t) => {
                const Icon = t.icon
                const active = tab === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold transition-colors ${
                      active
                        ? 'bg-[#F4C430] text-[#111111] shadow-sm'
                        : 'text-[#5C5248] hover:text-[#111111]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              onClick={handleExportPng}
              disabled={exporting}
              title="Download transparent 1024×2176 PNG sprite sheet (17 rows × 8 frames)"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#111111] px-3.5 py-1.5 text-[12px] font-bold text-[#F5C842] transition-colors hover:bg-[#2A2A2A] disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting ? 'Exporting…' : 'Export PNG'}
            </button>
          </div>

          {/* Right Pet Switcher Avatars + Mute + Close */}
          <div className="flex items-center gap-2">
            {onSelectPet && (
              <div className="hidden items-center gap-1 rounded-full bg-[#111111]/[0.04] p-1 lg:flex">
                {PET_PRESETS.map((preset) => {
                  const selected = preset.id === pet.id
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectPet(preset.id)}
                      title={preset.name}
                      aria-label={`Switch studio pet to ${preset.name}`}
                      className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-110 ${
                        selected ? 'bg-white ring-2 ring-[#F4C430]' : 'opacity-75 hover:opacity-100'
                      }`}
                    >
                      <PetAvatar pet={preset} size={23} />
                    </button>
                  )
                })}
              </div>
            )}

            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute sound' : 'Mute sound'}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#5C5248] hover:bg-[#111111]/[0.06] hover:text-[#111111]"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close sprite studio"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#5C5248] transition-colors hover:bg-[#111111]/[0.07] hover:text-[#111111]"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto">
          {tab === 'studio' && (
            <div className="grid min-h-[540px] grid-cols-1 lg:grid-cols-[1.15fr_0.85fr]">
              {/* Left Turntable Preview Stage */}
              <div className="relative flex flex-col items-center justify-center border-b border-[#111111]/[0.06] bg-[#F9F9F9] p-6 lg:border-b-0 lg:border-r">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  title="Click stage to play / pause"
                  className="group relative flex cursor-pointer items-center justify-center rounded-full p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C430]"
                >
                  <StudioPetFrame
                    pet={pet}
                    clipId={clipId}
                    frame={safeFrame}
                    totalFrames={totalFrames}
                    direction={direction}
                    size={300}
                    showBones={showBones}
                    showShadow
                    showPedestal
                  />
                </button>

                <p className="mt-3 max-w-[360px] text-center text-[12.5px] text-[#756A5E]">
                  {clip.description}
                </p>

                <div className="mt-auto flex w-full items-center justify-between pt-6 text-[11.5px] font-medium text-[#7C7064]">
                  <span>
                    <strong className="font-bold text-[#111111]">{displayClipName}</strong>
                    {' · '}
                    {safeFrame + 1} of {totalFrames} frames, {clip.durationSec}s
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 ring-1 ring-[#111111]/[0.07]">
                    {dirInfo.arrow} {dirInfo.label}
                  </span>
                </div>
              </div>

              {/* Right Control Panel (17 clip pills + scrubber + 8-dir pad + speed + Show bones) */}
              <div className="flex flex-col gap-5 bg-white p-5 sm:p-6">
                {/* 17 Animation Pills */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#8C8073]">
                      Animations ({STUDIO_CLIPS.length})
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10.5px] text-[#8C8073]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#F4C430]" />
                      New clip added
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {STUDIO_CLIPS.map((c) => {
                      const active = c.id === clipId
                      const label = getClipDisplayLabel(c.label, c.usesVoiceLabel, pet)
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => handleSelectClip(c.id)}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[12px] font-semibold transition-all ${
                            active
                              ? 'bg-[#F4C430] text-[#111111] shadow-[0_2px_8px_rgba(244,196,48,0.35)]'
                              : 'bg-[#F4F2EE] text-[#4E443B] hover:bg-[#EAE6DF] hover:text-[#111111]'
                          }`}
                        >
                          {c.isNew && (
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-[#111111]' : 'bg-[#F4C430]'}`}
                              title="New animation added to Pawsy"
                            />
                          )}
                          {label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Frame Playback + Scrubber */}
                <div className="rounded-2xl bg-[#F9F9F9] p-4 ring-1 ring-[#111111]/[0.05]">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleStep(-1)}
                        aria-label="Previous frame"
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white text-[#111111] ring-1 ring-[#111111]/10 hover:bg-[#F4C430]/20"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlaying((p) => !p)}
                        aria-label={playing ? 'Pause animation' : 'Play animation'}
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#111111] text-[#F5C842] shadow-sm transition-transform hover:scale-105 active:scale-95"
                      >
                        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-[1px]" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStep(1)}
                        aria-label="Next frame"
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white text-[#111111] ring-1 ring-[#111111]/10 hover:bg-[#F4C430]/20"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                    <span className="font-mono text-[12px] font-semibold text-[#4E443B]">
                      Frame {safeFrame + 1} of {totalFrames}
                    </span>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={totalFrames - 1}
                    value={safeFrame}
                    onChange={(e) => {
                      setPlaying(false)
                      setFrame(Number(e.target.value))
                    }}
                    aria-label="Scrub animation frame"
                    className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[#E5E2DC] accent-[#F4C430]"
                  />
                </div>

                {/* 8-Direction Compass + Speed + Show Bones */}
                <div className="mt-auto grid grid-cols-[auto_1fr] items-center gap-5">
                  {/* 8-Direction Compass Pad */}
                  <div
                    role="group"
                    aria-label="Character facing direction"
                    className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#F9F9F9] p-2 ring-1 ring-[#111111]/[0.06]"
                  >
                    {DIRECTION_GRID.map((d) => {
                      const active = d.id === direction
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setDirection(d.id === 'center' ? 's' : d.id)}
                          title={d.label}
                          aria-label={d.label}
                          aria-pressed={active}
                          className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[15px] font-bold transition-all ${
                            active
                              ? 'bg-[#F4C430] text-[#111111] shadow-[0_2px_8px_rgba(244,196,48,0.45)]'
                              : 'bg-white text-[#5C5248] ring-1 ring-[#111111]/[0.06] hover:bg-[#F4C430]/20 hover:text-[#111111]'
                          }`}
                        >
                          {d.arrow}
                        </button>
                      )
                    })}
                  </div>

                  {/* Speed Pills + Show Bones + Test on Mat */}
                  <div className="flex flex-col gap-3">
                    <div>
                      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#8C8073]">
                        Speed
                      </span>
                      <div className="flex items-center gap-1.5">
                        {STUDIO_SPEEDS.map((s) => {
                          const active = s === speed
                          return (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setSpeed(s)}
                              className={`cursor-pointer rounded-full px-3 py-1.5 text-[12px] font-bold transition-colors ${
                                active
                                  ? 'bg-[#F4C430] text-[#111111] shadow-sm'
                                  : 'bg-[#F4F2EE] text-[#5C5248] hover:bg-[#EAE6DF]'
                              }`}
                            >
                              {s}x
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setShowBones((b) => !b)}
                        aria-pressed={showBones}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-[12.5px] font-bold transition-all ${
                          showBones
                            ? 'bg-[#F4C430] text-[#111111] ring-1 ring-[#111111]/15'
                            : 'bg-[#F4F2EE] text-[#3C332B] hover:bg-[#EAE6DF]'
                        }`}
                      >
                        <Bone className="h-3.5 w-3.5" />
                        {showBones ? 'Hide bones' : 'Show bones'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onTestState(clip.playgroundState)
                          onClose()
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#111111]/[0.06] px-3.5 py-2 text-[12.5px] font-semibold text-[#111111] transition-colors hover:bg-[#111111]/[0.12]"
                      >
                        Test on mat
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'grid' && (
            <div className="p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-[16px] font-bold text-[#111111]">
                    Complete Sprite Sheet ({STUDIO_CLIPS.length} rows × {GRID_PREVIEW_COLS} sampled frames)
                  </h3>
                  <p className="text-[12px] text-[#756A5E]">
                    Click any row to inspect all frames in Studio · Facing: {dirInfo.label}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBones((b) => !b)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-bold ${
                    showBones ? 'bg-[#F4C430] text-[#111111]' : 'bg-white text-[#4E443B] ring-1 ring-[#111111]/10'
                  }`}
                >
                  <Bone className="h-3.5 w-3.5" />
                  {showBones ? 'Hide bones' : 'Show bones'}
                </button>
              </div>

              <div className="flex flex-col gap-2">
                {STUDIO_CLIPS.map((c) => {
                  const rowLabel = getClipDisplayLabel(c.label, c.usesVoiceLabel, pet)
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelectClip(c.id)}
                      className="group flex cursor-pointer items-center gap-3 overflow-x-auto rounded-2xl bg-white p-2.5 text-left ring-1 ring-[#111111]/[0.06] transition-all hover:ring-[#F4C430]"
                    >
                      <div className="w-[122px] shrink-0 pl-1">
                        <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#111111]">
                          {c.isNew && <span className="h-1.5 w-1.5 rounded-full bg-[#F4C430]" />}
                          {rowLabel}
                        </div>
                        <div className="text-[10.5px] text-[#8C8073]">
                          Row {c.row + 1} · {c.frames}f · {c.durationSec}s
                        </div>
                      </div>

                      <div className="flex flex-1 items-center gap-1.5">
                        {Array.from({ length: GRID_PREVIEW_COLS }).map((_, idx) => {
                          const sampleFrame = Math.floor((idx / GRID_PREVIEW_COLS) * c.frames)
                          return (
                            <div
                              key={idx}
                              className="flex h-[74px] w-[74px] shrink-0 items-center justify-center rounded-xl bg-[#F9F9F9] ring-1 ring-[#111111]/[0.04]"
                            >
                              <StudioPetFrame
                                pet={pet}
                                clipId={c.id}
                                frame={sampleFrame}
                                totalFrames={c.frames}
                                direction={direction}
                                size={66}
                                showBones={showBones}
                                showShadow
                              />
                            </div>
                          )
                        })}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {tab === 'json' && (
            <div className="p-6">
              <div className="rounded-2xl bg-[#1C1A18] p-5 text-[12.5px] text-[#F5EFE6]">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-white">Drop-in Sprite Sheet Metadata (17 clips)</p>
                    <p className="text-[11.5px] text-[#C5B9AB]">
                      Matches the exported <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#F4C430]">pawsy-{pet.id}-{direction}.png</code> layout (128×128 cells).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#F4C430] px-3.5 py-1.5 text-[12px] font-bold text-[#111111] hover:bg-[#E7B622]"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied' : 'Copy JSON'}
                  </button>
                </div>
                <pre className="max-h-[420px] overflow-auto rounded-xl bg-black/35 p-4 leading-relaxed">
                  <code>{JSON.stringify(sheetTemplate, null, 2)}</code>
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
