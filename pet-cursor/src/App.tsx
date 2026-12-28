import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react'
import { CursorPromptModal } from './components/CursorPromptModal'
import { CustomCursor } from './components/CustomCursor'
import { FilePreviewModal } from './components/FilePreviewModal'
import { GetAppModal } from './components/GetAppModal'
import { PetSprite } from './components/PetSprite'
import { PetTray } from './components/PetTray'
import {
  FileIconProp,
  TreatProp,
  YarnBallProp,
  YarnStringOverlay,
} from './components/PlaygroundProps'
import { SpriteSheetModal } from './components/SpriteSheetModal'
import { StateDock } from './components/StateDock'
import { TopBar } from './components/TopBar'
import { CURSOR_THEMES, DEFAULT_CURSOR_THEME_ID } from './config/cursors'
import { DEFAULT_PET_ID, PET_MAP } from './config/pets'
import { DUST_POOL_SIZE, PAW_POOL_SIZE, PET_SIZE, usePetPhysics } from './hooks/usePetPhysics'
import type { PetId, PetState } from './types/pet'
import { petSound } from './utils/sound'

const PROMPT_DISMISSED_KEY = 'pawsy_cursor_prompt_dismissed'

function readInitialMode() {
  if (typeof window === 'undefined') return { isOverlay: false, initialPet: DEFAULT_PET_ID }
  const params = new URLSearchParams(window.location.search)
  const isOverlay = params.get('overlay') === '1'
  const qp = params.get('pet')
  const initialPet = qp && qp in PET_MAP ? (qp as PetId) : DEFAULT_PET_ID
  return { isOverlay, initialPet }
}

function shouldShowInitialPrompt(isOverlay: boolean): boolean {
  if (isOverlay || typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(PROMPT_DISMISSED_KEY) !== '1'
  } catch {
    return true
  }
}

export function App() {
  const [{ isOverlay: isOverlayMode, initialPet }] = useState(readInitialMode)
  const isElectron = typeof window !== 'undefined' && Boolean(window.pawsyDesktop?.isElectron)

  const [petId, setPetId] = useState<PetId>(initialPet)
  const [cursorId, setCursorId] = useState<string>(DEFAULT_CURSOR_THEME_ID)
  const [useCustomCursor, setUseCustomCursor] = useState(true)
  const [cursorPromptOpen, setCursorPromptOpen] = useState(() => shouldShowInitialPrompt(isOverlayMode))
  const [volume, setVolume] = useState(80)
  const [muted, setMuted] = useState(false)
  const [volumeHud, setVolumeHud] = useState(false)
  const lastNonZeroVolumeRef = useRef(80)
  const volumeHudTimerRef = useRef<number | null>(null)
  const lastVolumeSfxAtRef = useRef(0)
  const [hoverPreviewState, setHoverPreviewState] = useState<PetState | null>(null)
  const [customNotes, setCustomNotes] = useState<Partial<Record<PetId, string>>>({})

  const [atlasOpen, setAtlasOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [hoveredProp, setHoveredProp] = useState(false)
  const [showHint, setShowHint] = useState(true)

  const [toast, setToast] = useState<string | null>(null)
  const toastTimerRef = useRef<number | null>(null)

  const activePet = useMemo(() => PET_MAP[petId], [petId])
  const activeCursor = useMemo(
    () => CURSOR_THEMES.find((c) => c.id === cursorId) ?? CURSOR_THEMES[0],
    [cursorId],
  )
  const anyModalOpen = atlasOpen || guideOpen || noteOpen || cursorPromptOpen
  const currentNoteText = customNotes[petId] ?? activePet.noteBody

  const physics = usePetPhysics({
    activePet,
    muted,
    pausedByModal: anyModalOpen && !isOverlayMode,
    overlayMode: isOverlayMode,
  })

  // Apply transparent root styling for Electron desktop overlay mode
  useEffect(() => {
    if (!isOverlayMode) return
    document.documentElement.classList.add('pawsy-overlay-mode')
    document.body.classList.add('pawsy-overlay-mode')
    return () => {
      document.documentElement.classList.remove('pawsy-overlay-mode')
      document.body.classList.remove('pawsy-overlay-mode')
    }
  }, [isOverlayMode])

  // Sync pet choice from Electron system tray across playground & overlay windows
  useEffect(() => {
    const api = window.pawsyDesktop
    if (!api) return
    return api.onPetChanged((nextId) => {
      if (nextId in PET_MAP) setPetId(nextId)
    })
  }, [])

  const showToast = useCallback((message: string) => {
    setToast(message)
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 1850)
  }, [])

  const handleChangeVolume = useCallback(
    (nextRaw: number) => {
      const clamped = Math.round(Math.max(0, Math.min(100, nextRaw)))
      const prevEffective = muted ? 0 : volume
      const increasing = clamped >= prevEffective

      setVolume(clamped)
      petSound.setVolume(clamped / 100)

      if (clamped === 0) {
        setMuted(true)
        petSound.setMuted(true)
      } else {
        lastNonZeroVolumeRef.current = clamped
        setMuted(false)
        petSound.setMuted(false)
      }

      setVolumeHud(true)
      if (volumeHudTimerRef.current !== null) window.clearTimeout(volumeHudTimerRef.current)
      volumeHudTimerRef.current = window.setTimeout(() => setVolumeHud(false), 1600)

      // Produce pet sound & speech bubble when volume increases or decreases!
      const now = performance.now()
      if (clamped > 0 && now - lastVolumeSfxAtRef.current > 140) {
        lastVolumeSfxAtRef.current = now
        const pitch = increasing ? 1.0 + (clamped / 100) * 0.14 : 0.88 + (clamped / 100) * 0.1
        petSound.playVoice(activePet.soundType, pitch)
        physics.previewState('volume', false, false)
      }
    },
    [activePet.soundType, muted, physics, volume],
  )

  // Keyboard shortcuts (T = treat, V = voice, M = mute, L = load, R = rest, ArrowUp/+/ArrowDown/- = volume)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        anyModalOpen
      ) {
        return
      }
      const key = e.key.toLowerCase()
      if (key === 't') {
        physics.tossTreat()
      } else if (key === 'v') {
        physics.previewState('volume', true)
      } else if (key === 'm') {
        setMuted((prev) => {
          const next = !prev
          showToast(next ? 'Sound muted' : 'SFX enabled')
          return next
        })
      } else if (key === 'l') {
        physics.previewState('load', true)
      } else if (key === 'r') {
        physics.previewState('rest', true)
      } else if (e.key === 'ArrowUp' || e.key === '+' || e.key === '=') {
        e.preventDefault()
        handleChangeVolume((muted ? 0 : volume) + 10)
      } else if (e.key === 'ArrowDown' || e.key === '-') {
        e.preventDefault()
        handleChangeVolume((muted ? 0 : volume) - 10)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [anyModalOpen, handleChangeVolume, muted, physics, showToast, volume])

  const handlePlaygroundMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return
    setShowHint(false)
    const button: 'left' | 'right' | 'middle' =
      e.button === 1 ? 'middle' : e.button === 2 ? 'right' : 'left'
    if (button === 'middle') e.preventDefault()
    physics.triggerCanvasClick(button)
  }

  const handleYarnPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    physics.startDragYarn(e.clientX, e.clientY)
  }

  const handleFilePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    physics.startDragFile(e.clientX, e.clientY)
  }

  const handleSelectPet = useCallback(
    (nextId: PetId) => {
      setPetId(nextId)
      window.pawsyDesktop?.syncPet(nextId)
      physics.triggerPetSwitchGreeting(PET_MAP[nextId])
    },
    [physics],
  )

  const handleEnableCursorChoice = useCallback(
    (dontAskAgain: boolean) => {
      if (dontAskAgain) {
        try {
          window.localStorage.setItem(PROMPT_DISMISSED_KEY, '1')
        } catch {
          // Ignore storage errors
        }
      }
      setCursorPromptOpen(false)
      if (isElectron && window.pawsyDesktop) {
        void window.pawsyDesktop.setOverlayMode(true)
      } else {
        setUseCustomCursor(true)
        showToast('Pawsy cursor enabled')
      }
    },
    [isElectron, showToast],
  )

  const handleKeepDefaultCursorChoice = useCallback(
    (dontAskAgain: boolean) => {
      if (dontAskAgain) {
        try {
          window.localStorage.setItem(PROMPT_DISMISSED_KEY, '1')
        } catch {
          // Ignore storage errors
        }
      }
      setCursorPromptOpen(false)
      if (!isElectron) {
        setUseCustomCursor(false)
        showToast('Using system pointer')
      }
    },
    [isElectron, showToast],
  )

  const handleSelectDockState = useCallback(
    (state: PetState) => {
      setHoverPreviewState(null)
      physics.previewState(state, true)
    },
    [physics],
  )

  const handleToggleMute = useCallback(() => {
    if (muted) {
      const restore = lastNonZeroVolumeRef.current > 0 ? lastNonZeroVolumeRef.current : 80
      setVolume(restore)
      petSound.setVolume(restore / 100)
      setMuted(false)
      petSound.setMuted(false)
      showToast(`Volume ${restore}%`)
    } else {
      setMuted(true)
      petSound.setMuted(true)
      showToast('Sound muted')
    }
  }, [muted, showToast])

  const handleResetProps = useCallback(() => {
    physics.resetProps()
    showToast('Desk props reset')
  }, [physics, showToast])

  const displayedState = hoverPreviewState ?? physics.petState
  const cursorMode: 'default' | 'prop' | 'grabbing' = physics.draggingTarget
    ? 'grabbing'
    : hoveredProp
      ? 'prop'
      : 'default'

  // Pure transparent click-through desktop overlay mode (Electron)
  if (isOverlayMode) {
    return (
      <div className="pointer-events-none relative h-full w-full overflow-hidden bg-transparent">
        <div
          ref={physics.wobbleStageRef}
          className="pointer-events-none fixed inset-0 overflow-hidden will-change-transform"
        >
          {physics.hearts.map((h) => (
            <span
              key={h.id}
              className="anim-heart pointer-events-none fixed left-0 top-0 z-20 text-[18px] leading-none"
              style={{ left: h.x - 9, top: h.y - 9 }}
              aria-hidden="true"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="#F4C430">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            </span>
          ))}
          {Array.from({ length: PAW_POOL_SIZE }).map((_, idx) => (
            <span
              key={`paw-${idx}`}
              ref={(el) => {
                physics.pawRefs.current[idx] = el
              }}
              className="pointer-events-none fixed left-0 top-0 will-change-transform"
              style={{ opacity: 0, width: 12, height: 12 }}
              aria-hidden="true"
            >
              <svg width="12" height="12" viewBox="0 0 16 16" fill="#6F5F50">
                <ellipse cx="8" cy="10.8" rx="3.4" ry="2.7" />
                <circle cx="4.3" cy="6.6" r="1.45" />
                <circle cx="6.8" cy="4.8" r="1.45" />
                <circle cx="9.6" cy="4.8" r="1.45" />
                <circle cx="11.9" cy="6.8" r="1.4" />
              </svg>
            </span>
          ))}
          {Array.from({ length: DUST_POOL_SIZE }).map((_, idx) => (
            <span
              key={idx}
              ref={(el) => {
                physics.dustRefs.current[idx] = el
              }}
              className="pointer-events-none fixed left-0 top-0 rounded-full bg-white will-change-transform"
              style={{
                opacity: 0,
                boxShadow: '0 2px 5px rgba(48,34,18,0.14)',
              }}
            />
          ))}
          <div
            ref={physics.petWrapperRef}
            className="pointer-events-none absolute left-0 top-0 will-change-transform"
            style={{ width: PET_SIZE, height: PET_SIZE }}
          >
            <div
              ref={physics.shadowRef}
              className="pointer-events-none absolute bottom-[22px] left-1/2 h-[14px] w-[76px] rounded-full bg-[#111111] will-change-transform"
              style={{
                transform: 'translate3d(-50%, 0, 0)',
                opacity: 0.16,
                filter: 'blur(6px)',
              }}
            />
            <div
              ref={physics.petSpriteScaleRef}
              className="relative h-full w-full will-change-transform"
              style={{ transformOrigin: 'center 78%' }}
            >
              <PetSprite
                pet={activePet}
                state={displayedState}
                movePose={physics.movePose}
                frameIndex={physics.frameIndex}
                size={PET_SIZE}
                facingLeft={physics.facingLeft}
                animKey={physics.animKey}
                rigRef={physics.rigRef}
                proceduralRig
                hideGroundShadow
                scrollDizzy={displayedState === 'scroll' && physics.scrollDizzy}
                accentColor={activeCursor.color}
                showRestCushion={displayedState === 'rest'}
              />
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className="desk-mat-bg relative flex h-full w-full flex-col overflow-hidden"
      onContextMenu={(e) => {
        if (!anyModalOpen) e.preventDefault()
      }}
    >
      {/* Top Split Floating Pills */}
      <TopBar
        activePet={activePet}
        activeState={displayedState}
        activeCursor={activeCursor}
        volume={volume}
        muted={muted}
        isElectron={isElectron}
        onSelectCursor={setCursorId}
        onChangeVolume={handleChangeVolume}
        onToggleMute={handleToggleMute}
        onOpenCursorPrompt={() => setCursorPromptOpen(true)}
        onOpenAtlas={() => setAtlasOpen(true)}
        onOpenGuide={() => setGuideOpen(true)}
        onTossTreat={physics.tossTreat}
        onResetProps={handleResetProps}
      />

      {/* Left Vertical Companion Tray */}
      <PetTray activePet={activePet} onSelectPet={handleSelectPet} />

      {/* Interactive Desk-Mat Playground */}
      <main
        onMouseDown={handlePlaygroundMouseDown}
        onWheel={() => setShowHint(false)}
        onContextMenu={(e) => e.preventDefault()}
        className={`${useCustomCursor ? 'pawsy-mat-cursor' : 'cursor-default'} relative flex-1 w-full overflow-hidden`}
        aria-label="Interactive Pawsy desk mat playground"
      >
        {showHint && !anyModalOpen && (
          <div className="pointer-events-none fixed left-1/2 top-[78px] z-20 hidden -translate-x-1/2 items-center gap-2 rounded-full bg-white/75 px-3.5 py-1.5 text-[11.5px] font-medium text-[#756A5E] ring-1 ring-[#231E1A]/[0.06] backdrop-blur-sm md:inline-flex">
            <span>Click to tap</span>
            <span className="text-[#C6B9AB]">·</span>
            <span>Scroll to roll</span>
            <span className="text-[#C6B9AB]">·</span>
            <span>Pet to purr</span>
            <span className="text-[#C6B9AB]">·</span>
            <span>Drag yarn</span>
          </div>
        )}
        {volumeHud && (
          <div
            role="status"
            aria-live="polite"
            className="glass-pill pointer-events-none fixed left-1/2 top-[76px] z-40 flex -translate-x-1/2 items-center gap-3 rounded-full px-4 py-2"
          >
            <span className="text-[11.5px] font-bold text-[#111111]">
              {muted || volume === 0 ? 'Muted' : 'Volume'}
            </span>
            <div className="h-2 w-24 overflow-hidden rounded-full bg-[#111111]/10">
              <div
                className="h-full rounded-full bg-[#F4C430] transition-[width] duration-100"
                style={{ width: `${muted ? 0 : volume}%` }}
              />
            </div>
            <span className="min-w-[36px] text-right font-mono text-[12px] font-bold tabular-nums text-[#111111]">
              {muted ? 0 : volume}%
            </span>
          </div>
        )}
        {toast && !volumeHud && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed left-1/2 top-[76px] z-40 -translate-x-1/2 rounded-full bg-[#231E1A]/90 px-4 py-1.5 text-[12px] font-semibold text-[#FAF6F0] shadow-lg"
          >
            {toast}
          </div>
        )}
      </main>

      {/* Screen-Space Wobble Stage & GPU-Transformed Elements */}
      <div
        ref={physics.wobbleStageRef}
        className="pointer-events-none fixed inset-0 z-10 overflow-hidden will-change-transform"
      >
        <YarnStringOverlay
          stringRef={physics.yarnStringRef}
          outlineRef={physics.yarnStringOutlineRef}
        />

        {/* Dropped Treat Toy */}
        {physics.treat && (
          <TreatProp
            key={physics.treat.id}
            kind={activePet.treatEmoji}
            x={physics.treat.x}
            y={physics.treat.y}
          />
        )}

        {/* Floating Happy Heart Bursts */}
        {physics.hearts.map((h) => (
          <span
            key={h.id}
            className="anim-heart pointer-events-none fixed left-0 top-0 z-20 text-[18px] leading-none"
            style={{ left: h.x - 9, top: h.y - 9 }}
            aria-hidden="true"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#F4C430">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </span>
        ))}

        {/* Pooled Fading Paw-Print Trail */}
        {Array.from({ length: PAW_POOL_SIZE }).map((_, idx) => (
          <span
            key={`paw-${idx}`}
            ref={(el) => {
              physics.pawRefs.current[idx] = el
            }}
            className="pointer-events-none fixed left-0 top-0 will-change-transform"
            style={{ opacity: 0, width: 12, height: 12 }}
            aria-hidden="true"
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="#6F5F50">
              <ellipse cx="8" cy="10.8" rx="3.4" ry="2.7" />
              <circle cx="4.3" cy="6.6" r="1.45" />
              <circle cx="6.8" cy="4.8" r="1.45" />
              <circle cx="9.6" cy="4.8" r="1.45" />
              <circle cx="11.9" cy="6.8" r="1.4" />
            </svg>
          </span>
        ))}

        {/* Pooled Micro-Dust Puff Particles */}
        {Array.from({ length: DUST_POOL_SIZE }).map((_, idx) => (
          <span
            key={idx}
            ref={(el) => {
              physics.dustRefs.current[idx] = el
            }}
            className="pointer-events-none fixed left-0 top-0 rounded-full bg-white will-change-transform"
            style={{
              opacity: 0,
              boxShadow: '0 2px 5px rgba(48,34,18,0.09)',
            }}
          />
        ))}

        {/* Draggable Sticky Desk Note */}
        <div
          ref={physics.fileWrapperRef}
          onPointerEnter={() => setHoveredProp(true)}
          onPointerLeave={() => setHoveredProp(false)}
          className="pointer-events-auto absolute left-0 top-0 will-change-transform"
        >
          <FileIconProp
            filename={activePet.noteTitle}
            dragging={physics.draggingTarget === 'file'}
            onPointerDown={handleFilePointerDown}
            onDoubleClick={() => setNoteOpen(true)}
          />
        </div>

        {/* Draggable Coral Yarn Ball */}
        <div
          ref={physics.yarnWrapperRef}
          onPointerEnter={() => setHoveredProp(true)}
          onPointerLeave={() => setHoveredProp(false)}
          className="pointer-events-auto absolute left-0 top-0 will-change-transform"
        >
          <YarnBallProp
            wheelRef={physics.yarnWheelRef}
            dragging={physics.draggingTarget === 'yarn'}
            onPointerDown={handleYarnPointerDown}
          />
        </div>

        {/* Active Flat 2D Pet Silhouette + Soft Blurred Elliptical Floor Shadow */}
        <div
          ref={physics.petWrapperRef}
          className="pointer-events-none absolute left-0 top-0 will-change-transform"
          style={{ width: PET_SIZE, height: PET_SIZE }}
        >
          <div
            ref={physics.shadowRef}
            className="pointer-events-none absolute bottom-[22px] left-1/2 h-[14px] w-[76px] rounded-full bg-[#111111] will-change-transform"
            style={{
              transform: 'translate3d(-50%, 0, 0)',
              opacity: 0.16,
              filter: 'blur(6px)',
            }}
          />
          <div
            ref={physics.petSpriteScaleRef}
            className="relative h-full w-full will-change-transform"
            style={{ transformOrigin: 'center 78%' }}
          >
            <PetSprite
              pet={activePet}
              state={displayedState}
              movePose={physics.movePose}
              frameIndex={physics.frameIndex}
              size={PET_SIZE}
              facingLeft={physics.facingLeft}
              animKey={hoverPreviewState ? undefined : physics.animKey}
              rigRef={physics.rigRef}
              proceduralRig
              hideGroundShadow
              scrollDizzy={displayedState === 'scroll' && physics.scrollDizzy}
              accentColor={activeCursor.color}
              showRestCushion={displayedState === 'rest'}
            />
          </div>

          {/* Double-tap target & subtle prompt while sleeping */}
          {physics.petState === 'rest' && !hoverPreviewState && (
            <>
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm transition-all duration-150 ${
                  physics.sleepTapCount === 1
                    ? 'scale-105 bg-[#F4C430] text-[#111111] ring-1 ring-[#111111]/15'
                    : 'bg-white/90 text-[#5C5248] ring-1 ring-[#111111]/10'
                }`}
              >
                {physics.sleepTapCount === 1 ? '1/2 · Tap again!' : 'Tap 2× to wake'}
              </div>
              <button
                type="button"
                data-pet-prop="true"
                onClick={(e) => {
                  e.stopPropagation()
                  if (physics.sleepTapCount >= 1) setHoveredProp(false)
                  physics.tapSleepingPet()
                }}
                onPointerDown={(e) => e.stopPropagation()}
                onPointerEnter={() => setHoveredProp(true)}
                onPointerLeave={() => setHoveredProp(false)}
                aria-label={`Tap ${activePet.name} twice to wake up`}
                title="Tap 2 times to wake up"
                className="pointer-events-auto absolute bottom-[18px] left-1/2 h-[86px] w-[116px] -translate-x-1/2 cursor-pointer rounded-full bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C430]"
              />
            </>
          )}
        </div>
      </div>

      {/* Bottom Floating Command Capsule */}
      <StateDock
        activePet={activePet}
        activeState={displayedState}
        onSelectState={handleSelectDockState}
        onHoverState={setHoverPreviewState}
      />

      {/* Custom Tactile Desk-Mat Cursor / Laser Pointer */}
      {useCustomCursor && (
        <CustomCursor disabled={anyModalOpen} mode={cursorMode} theme={activeCursor} />
      )}

      {/* Modals */}
      <CursorPromptModal
        open={cursorPromptOpen}
        pet={activePet}
        isElectron={isElectron}
        onEnableCursor={handleEnableCursorChoice}
        onKeepDefault={handleKeepDefaultCursorChoice}
        onClose={() => setCursorPromptOpen(false)}
      />
      <SpriteSheetModal
        open={atlasOpen}
        pet={activePet}
        muted={muted}
        onSelectPet={handleSelectPet}
        onToggleMute={handleToggleMute}
        onClose={() => setAtlasOpen(false)}
        onTestState={handleSelectDockState}
      />
      <GetAppModal
        open={guideOpen}
        pet={activePet}
        onClose={() => setGuideOpen(false)}
      />
      <FilePreviewModal
        open={noteOpen}
        pet={activePet}
        noteValue={currentNoteText}
        onNoteChange={(val) => setCustomNotes((prev) => ({ ...prev, [petId]: val }))}
        onClose={() => setNoteOpen(false)}
      />
    </div>
  )
}

export default App
