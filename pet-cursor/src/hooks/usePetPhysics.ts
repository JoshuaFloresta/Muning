import { useCallback, useEffect, useRef, useState } from 'react'
import { IDLE_REST_TIMEOUT_MS, STATE_MAP } from '../config/states'
import type { MovePose, PetConfig, PetRigRefs, PetState } from '../types/pet'
import { petSound } from '../utils/sound'

export const PET_SIZE = 152
export const YARN_SIZE = 64
export const FILE_W = 86
export const FILE_H = 92
export const DUST_POOL_SIZE = 8
export const PAW_POOL_SIZE = 8

const SPRING_STIFFNESS = 0.075
const SPRING_DAMPING = 0.81
const CHASE_STOP_DIST = 50
const SHAKE_WINDOW_MS = 350

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v))
}

function getSafeArenaBounds(vw: number, vh: number, overlayMode = false) {
  if (overlayMode) {
    return {
      minX: 48,
      maxX: vw - 48,
      minY: 56,
      maxY: vh - 56,
    }
  }
  const isWide = vw >= 900
  return {
    minX: isWide ? 138 : 74,
    maxX: vw - 80,
    minY: 112,
    maxY: vh - 166,
  }
}

function rotateAround(el: SVGGElement | null, deg: number) {
  if (!el) return
  if (Math.abs(deg) < 0.05) {
    el.removeAttribute('transform')
    return
  }
  const pivot = el.dataset.pivot
  if (!pivot) {
    el.setAttribute('transform', `rotate(${deg.toFixed(2)})`)
    return
  }
  el.setAttribute('transform', `rotate(${deg.toFixed(2)} ${pivot})`)
}

function scaleYFromPivot(el: SVGGElement | null, sy: number) {
  if (!el) return
  const pivot = el.dataset.pivot
  if (!pivot) return
  const [px, py] = pivot.split(' ')
  el.setAttribute(
    'transform',
    `translate(${px} ${py}) scale(1 ${sy.toFixed(3)}) translate(${-Number(px)} ${-Number(py)})`,
  )
}

interface DeltaSample {
  dx: number
  dy: number
  t: number
}

interface DustParticle {
  active: boolean
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
}

interface PawPrint {
  active: boolean
  x: number
  y: number
  angle: number
  life: number
  maxLife: number
}

export interface TreatSpot {
  id: number
  x: number
  y: number
}

export interface HeartBurst {
  id: number
  x: number
  y: number
}

interface UsePetPhysicsOptions {
  activePet: PetConfig
  muted: boolean
  pausedByModal: boolean
  overlayMode?: boolean
}

export interface PetPhysicsAPI {
  petState: PetState
  movePose: MovePose
  frameIndex: number
  facingLeft: boolean
  animKey: number
  scrollDizzy: boolean
  sleepTapCount: number
  draggingTarget: 'yarn' | 'file' | null
  treat: TreatSpot | null
  hearts: HeartBurst[]
  petWrapperRef: React.MutableRefObject<HTMLDivElement | null>
  petSpriteScaleRef: React.MutableRefObject<HTMLDivElement | null>
  shadowRef: React.MutableRefObject<HTMLDivElement | null>
  rigRef: React.MutableRefObject<PetRigRefs>
  yarnWrapperRef: React.MutableRefObject<HTMLDivElement | null>
  yarnWheelRef: React.MutableRefObject<SVGGElement | null>
  yarnStringRef: React.MutableRefObject<SVGPathElement | null>
  yarnStringOutlineRef: React.MutableRefObject<SVGPathElement | null>
  fileWrapperRef: React.MutableRefObject<HTMLDivElement | null>
  wobbleStageRef: React.MutableRefObject<HTMLDivElement | null>
  dustRefs: React.MutableRefObject<(HTMLSpanElement | null)[]>
  pawRefs: React.MutableRefObject<(HTMLSpanElement | null)[]>
  triggerCanvasClick: (button: 'left' | 'right' | 'middle') => void
  tapSleepingPet: () => void
  previewState: (state: PetState, lock?: boolean, playSound?: boolean) => void
  triggerPetSwitchGreeting: (nextPet: PetConfig) => void
  tossTreat: () => void
  resetProps: () => void
  startDragYarn: (clientX: number, clientY: number) => void
  startDragFile: (clientX: number, clientY: number) => void
}

const EMPTY_RIG: PetRigRefs = {
  spine: null,
  neckHead: null,
  tail: null,
  tailTip: null,
  leftEar: null,
  rightEar: null,
  leftPupil: null,
  rightPupil: null,
  eyelids: null,
  frontPawL: null,
  frontPawR: null,
  backPawL: null,
  backPawR: null,
  scrollBall: null,
  scrollBody: null,
  scrollHead: null,
  scrollEarL: null,
  scrollEarR: null,
  scrollTail: null,
  scrollEars: null,
  scrollFace: null,
  scrollBackBand: null,
  scrollSwoosh: null,
}

export function usePetPhysics({
  activePet,
  muted,
  pausedByModal,
  overlayMode = false,
}: UsePetPhysicsOptions): PetPhysicsAPI {
  const [petState, setPetState] = useState<PetState>('move')
  const [movePose, setMovePose] = useState<MovePose>('idle')
  const [frameIndex, setFrameIndex] = useState(0)
  const [facingLeft, setFacingLeft] = useState(false)
  const [animKey, setAnimKey] = useState(0)
  const [scrollDizzy, setScrollDizzy] = useState(false)
  const [sleepTapCount, setSleepTapCount] = useState(0)
  const [draggingTarget, setDraggingTarget] = useState<'yarn' | 'file' | null>(null)
  const [treat, setTreat] = useState<TreatSpot | null>(null)
  const [hearts, setHearts] = useState<HeartBurst[]>([])

  const petWrapperRef = useRef<HTMLDivElement | null>(null)
  const petSpriteScaleRef = useRef<HTMLDivElement | null>(null)
  const shadowRef = useRef<HTMLDivElement | null>(null)
  const rigRef = useRef<PetRigRefs>({ ...EMPTY_RIG })
  const yarnWrapperRef = useRef<HTMLDivElement | null>(null)
  const yarnWheelRef = useRef<SVGGElement | null>(null)
  const yarnStringRef = useRef<SVGPathElement | null>(null)
  const yarnStringOutlineRef = useRef<SVGPathElement | null>(null)
  const fileWrapperRef = useRef<HTMLDivElement | null>(null)
  const wobbleStageRef = useRef<HTMLDivElement | null>(null)
  const dustRefs = useRef<(HTMLSpanElement | null)[]>([])
  const pawRefs = useRef<(HTMLSpanElement | null)[]>([])

  const petRef = useRef(activePet)
  const mutedRef = useRef(muted)
  const modalPausedRef = useRef(pausedByModal)
  const overlayModeRef = useRef(overlayMode)
  const treatRef = useRef<TreatSpot | null>(null)
  const stateRef = useRef<PetState>('move')
  const lastRollWhooshAtRef = useRef(0)
  const sleepTapResetTimerRef = useRef<number | null>(null)

  useEffect(() => {
    petRef.current = activePet
  }, [activePet])
  useEffect(() => {
    mutedRef.current = muted
    petSound.setMuted(muted)
    if (!muted && stateRef.current === 'rest') {
      petSound.startSleepLoop(petRef.current.soundType)
    }
  }, [muted])
  useEffect(() => {
    return () => {
      petSound.stopSleepLoop()
      if (sleepTapResetTimerRef.current !== null) window.clearTimeout(sleepTapResetTimerRef.current)
    }
  }, [])
  useEffect(() => {
    modalPausedRef.current = pausedByModal
  }, [pausedByModal])
  useEffect(() => {
    overlayModeRef.current = overlayMode
  }, [overlayMode])

  // FSM & animation refs
  const movePoseRef = useRef<MovePose>('idle')
  const frameIndexRef = useRef(0)
  const frameTimerRef = useRef(0)
  const turnUntilRef = useRef(0)
  const stateEnteredAtRef = useRef(0)
  const stateExpiresAtRef = useRef<number | null>(null)
  const stateMinUntilRef = useRef(0)
  const previewLockedUntilRef = useRef(0)
  const lastActivityAtRef = useRef(0)
  const triggerCountRef = useRef(0)
  const lastStateCooldownRef = useRef<Partial<Record<PetState, number>>>({})

  const posRef = useRef({ x: 0, y: 0 })
  const velRef = useRef({ vx: 0, vy: 0 })
  const prevVelRef = useRef({ vx: 0, vy: 0 })
  const targetRef = useRef({ x: 0, y: 0 })
  const pointerRef = useRef({ x: 0, y: 0, moved: false })
  const facingRef = useRef(false)
  const tiltRef = useRef(0)
  const squashRef = useRef({ sx: 1, sy: 1 })
  const hopOffsetRef = useRef(0)
  const rollAngleRef = useRef(0)
  const rollVelRef = useRef(0)
  const lastScrollAtRef = useRef(0)
  const scrollDizzyUntilRef = useRef(0)
  const chaseActiveUntilRef = useRef(0)
  const chaseAlertUntilRef = useRef(0)
  const lastChaseAlertAtRef = useRef(-Infinity)
  const petRubRef = useRef({ strokeDist: 0, lastSign: 0, rev: 0, lastAt: 0 })
  const pettingPurrAtRef = useRef(0)
  const pettingHeartAtRef = useRef(0)
  const farChaseDelayUntilRef = useRef(0)
  const farChaseActiveRef = useRef(false)
  const farChasePhaseRef = useRef(0)
  const farChaseBounceDustRef = useRef(false)
  const farChaseReadyRef = useRef(true)
  const wakeStretchUntilRef = useRef(0)
  const sleepWakeTapsRef = useRef({ count: 0, lastAt: 0 })
  const pawTapDustSpawnedRef = useRef(false)
  const statePopRef = useRef(0)

  const tailPhaseRef = useRef(0)
  const gaitPhaseRef = useRef(0)
  const headLagRotRef = useRef(0)
  const headLagYRef = useRef(0)
  const earLagRef = useRef(0)
  const spineBobRef = useRef(0)
  const nextBlinkAtRef = useRef(2900)
  const blinkStartAtRef = useRef<number | null>(null)
  const nextEarTwitchAtRef = useRef(3900)
  const twitchStartAtRef = useRef<number | null>(null)
  const twitchEarSideRef = useRef<'left' | 'right'>('left')
  const screenWobbleRef = useRef(0)
  const heartIdRef = useRef(1)
  const treatIdRef = useRef(1)
  const pawStepDistRef = useRef(0)
  const pawSideRef = useRef(1)
  const lastPawPosRef = useRef({ x: 0, y: 0 })
  const lastYarnDustAtRef = useRef(0)

  const dragTargetRef = useRef<'yarn' | 'file' | null>(null)
  const dragOffsetRef = useRef({ x: 0, y: 0 })
  const yarnRef = useRef({ x: 0, y: 0, vx: 0, vy: 0, rot: 0, floorY: 0, grounded: true })
  const yarnTrailRef = useRef({ x: 0, y: 0 })
  const fileRef = useRef({ x: 0, y: 0 })

  const deltaBufferRef = useRef<DeltaSample[]>([])
  const rapidClickRef = useRef({ count: 0, lastAt: 0 })
  const dustPoolRef = useRef<DustParticle[]>(
    Array.from({ length: DUST_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 320,
      size: 9,
    })),
  )
  const pawPoolRef = useRef<PawPrint[]>(
    Array.from({ length: PAW_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      angle: 0,
      life: 0,
      maxLife: 900,
    })),
  )

  const spawnHeart = useCallback((x: number, y: number) => {
    const id = heartIdRef.current++
    setHearts((prev) => [...prev.slice(-4), { id, x, y }])
    window.setTimeout(() => {
      setHearts((prev) => prev.filter((h) => h.id !== id))
    }, 960)
  }, [])

  const spawnDust = useCallback((x: number, y: number, count = 3, spread = 1) => {
    const pool = dustPoolRef.current
    let spawned = 0
    for (let i = 0; i < pool.length && spawned < count; i++) {
      const p = pool[i]
      if (!p.active) {
        p.active = true
        p.x = x + (Math.random() - 0.5) * 18
        p.y = y + (Math.random() - 0.5) * 6
        p.vx = (Math.random() - 0.5) * 2.1 * spread
        p.vy = -0.5 - Math.random() * 1.2
        p.life = 0
        p.maxLife = 260 + Math.random() * 140
        p.size = 7 + Math.random() * 7
        spawned++
      }
    }
  }, [])

  const spawnPawPrint = useCallback((x: number, y: number, angleDeg: number) => {
    const pool = pawPoolRef.current
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i]
      if (!p.active) {
        p.active = true
        p.x = x
        p.y = y
        p.angle = angleDeg
        p.life = 0
        p.maxLife = 880
        break
      }
    }
  }, [])

  const applyState = useCallback(
    (next: PetState, now: number, force = false, customDurationMs?: number | null) => {
      const current = stateRef.current
      const nextCfg = STATE_MAP[next]
      const currentCfg = STATE_MAP[current]

      if (!force) {
        const lastUsed = lastStateCooldownRef.current[next] ?? -Infinity
        if (now - lastUsed < nextCfg.cooldownMs && next !== current) return false
        if (next !== current && now < stateMinUntilRef.current && nextCfg.priority <= currentCfg.priority) return false
        if (next !== current && stateExpiresAtRef.current !== null && nextCfg.priority < currentCfg.priority) return false
        if (current === 'rest' && next !== 'rest') {
          wakeStretchUntilRef.current = now + 260
          spawnDust(posRef.current.x, posRef.current.y + 42, 2, 0.7)
        }
      }

      const changed = next !== current
      stateRef.current = next
      stateEnteredAtRef.current = now
      stateMinUntilRef.current = now + nextCfg.minDurationMs
      const dur = customDurationMs !== undefined ? customDurationMs : nextCfg.durationMs
      stateExpiresAtRef.current = dur !== null ? now + dur : null
      lastStateCooldownRef.current[next] = now

      if (changed || force) {
        statePopRef.current = 1
        // Cozy sleeping purr / snore SFX lifecycle!
        if (next === 'rest') {
          velRef.current = { vx: 0, vy: 0 }
          farChaseActiveRef.current = false
          sleepWakeTapsRef.current = { count: 0, lastAt: 0 }
          setSleepTapCount(0)
          petSound.startSleepLoop(petRef.current.soundType)
        } else if (current === 'rest') {
          sleepWakeTapsRef.current = { count: 0, lastAt: 0 }
          setSleepTapCount(0)
          if (sleepTapResetTimerRef.current !== null) {
            window.clearTimeout(sleepTapResetTimerRef.current)
            sleepTapResetTimerRef.current = null
          }
          petSound.stopSleepLoop()
          if (!force) petSound.playWakeChirp(petRef.current.soundType)
        }
        if (next === 'left_click' || next === 'right_click') pawTapDustSpawnedRef.current = false
        if (current === 'scroll' && next !== 'scroll') {
          rollAngleRef.current = 0
          rollVelRef.current = 0
          scrollDizzyUntilRef.current = 0
          setScrollDizzy(false)
          rotateAround(rigRef.current.scrollBall, 0)
        }
        triggerCountRef.current += 1
        setPetState(next)
        setAnimKey(triggerCountRef.current)
      }
      return true
    },
    [spawnDust],
  )

  const previewState = useCallback(
    (state: PetState, lock = true, playSound = true) => {
      const now = performance.now()
      lastActivityAtRef.current = now
      const cfg = STATE_MAP[state]
      const lockDur = lock
        ? state === 'rest'
          ? 9000
          : state === 'drag_yarn'
            ? 2400
            : state === 'scroll'
              ? 1650
              : state === 'move'
                ? 0
                : Math.max(cfg.durationMs ?? 1600, 1200)
        : 0
      previewLockedUntilRef.current = now + lockDur
      applyState(state, now, true, state === 'rest' ? null : (lock ? lockDur : 780) || null)

      if (!playSound) return
      if (state === 'volume') {
        petSound.playVoice(petRef.current.soundType)
      } else if (state === 'shake_gently') {
        petSound.playPurr()
        spawnHeart(posRef.current.x, posRef.current.y - 44)
      } else if (state === 'shake_hard') {
        screenWobbleRef.current = 1
        petSound.playDizzy()
      } else if (state === 'scroll') {
        // Iconic rapid OIIA-UIA horizontal turntable spin burst on click!
        rollAngleRef.current = 0
        rollVelRef.current = 46
        lastScrollAtRef.current = now
        scrollDizzyUntilRef.current = 0
        setScrollDizzy(false)
        petSound.playRollWhoosh()
      } else if (state === 'middle_click') {
        petSound.playTap('bright')
      } else {
        petSound.playTap('soft')
      }
    },
    [applyState, spawnHeart],
  )

  const triggerPetSwitchGreeting = useCallback(
    (nextPet: PetConfig) => {
      const now = performance.now()
      lastActivityAtRef.current = now
      previewLockedUntilRef.current = now + 950
      applyState('volume', now, true, 950)
      spawnHeart(posRef.current.x, posRef.current.y - 48)
      if (!mutedRef.current) {
        petSound.playVoice(nextPet.soundType, 1 + (Math.random() * 0.08 - 0.04))
      }
    },
    [applyState, spawnHeart],
  )

  const tossTreat = useCallback(() => {
    const vw = window.innerWidth
    const vh = window.innerHeight
    const bounds = getSafeArenaBounds(vw, vh)
    const tx = clamp(bounds.minX + 80 + Math.random() * Math.max(120, bounds.maxX - bounds.minX - 160), bounds.minX + 40, bounds.maxX - 40)
    const ty = clamp(bounds.minY + 60 + Math.random() * Math.max(80, bounds.maxY - bounds.minY - 110), bounds.minY + 40, bounds.maxY - 40)
    const nextTreat: TreatSpot = { id: treatIdRef.current++, x: tx, y: ty }
    treatRef.current = nextTreat
    setTreat(nextTreat)
    previewLockedUntilRef.current = 0
    const now = performance.now()
    lastActivityAtRef.current = now
    applyState('move', now, true, null)
    petSound.playTap('bright')
  }, [applyState])

  const resetProps = useCallback(() => {
    const vw = window.innerWidth
    const vh = window.innerHeight
    const bounds = getSafeArenaBounds(vw, vh)
    const yarnFloor = clamp(vh * 0.6, bounds.minY + 80, bounds.maxY)
    yarnRef.current = {
      x: clamp(vw * 0.72, bounds.minX + 80, bounds.maxX - 40),
      y: yarnFloor,
      vx: 0,
      vy: 0,
      rot: 0,
      floorY: yarnFloor,
      grounded: true,
    }
    fileRef.current = {
      x: Math.max(bounds.minX + 40, vw - FILE_W - 44),
      y: clamp(128, bounds.minY, bounds.maxY - 90),
    }
    spawnDust(yarnRef.current.x, yarnRef.current.y + 24, 3, 0.9)
    petSound.playTap('pop')
  }, [spawnDust])

  const triggerCanvasClick = useCallback(
    (button: 'left' | 'right' | 'middle') => {
      // Sleeping pet ignores clicks on empty space — you must tap the pet twice to wake it!
      if (stateRef.current === 'rest') return
      const now = performance.now()
      lastActivityAtRef.current = now
      previewLockedUntilRef.current = 0

      const rapid = rapidClickRef.current
      if (now - rapid.lastAt < 400) rapid.count += 1
      else rapid.count = 1
      rapid.lastAt = now

      if (rapid.count >= 4) {
        rapid.count = 0
        applyState('volume', now, true)
        spawnHeart(posRef.current.x, posRef.current.y - 46)
        petSound.playVoice(petRef.current.soundType, 1.06)
        return
      }

      if (button === 'middle') {
        applyState('middle_click', now, true)
        spawnDust(posRef.current.x, posRef.current.y + 44, 3, 1.1)
        petSound.playTap('bright')
      } else if (button === 'right') {
        applyState('right_click', now, true)
        petSound.playTap('soft')
      } else {
        applyState('left_click', now, true)
        petSound.playTap('pop')
      }
    },
    [applyState, spawnDust, spawnHeart],
  )

  const tapSleepingPet = useCallback(() => {
    if (stateRef.current !== 'rest') return
    const now = performance.now()
    const taps = sleepWakeTapsRef.current
    if (now - taps.lastAt > 1400) {
      taps.count = 1
    } else {
      taps.count += 1
    }
    taps.lastAt = now

    if (sleepTapResetTimerRef.current !== null) {
      window.clearTimeout(sleepTapResetTimerRef.current)
      sleepTapResetTimerRef.current = null
    }

    if (taps.count >= 2) {
      taps.count = 0
      setSleepTapCount(0)
      lastActivityAtRef.current = now
      previewLockedUntilRef.current = 0
      wakeStretchUntilRef.current = now + 380
      squashRef.current = { sx: 1.12, sy: 0.88 }
      spawnHeart(posRef.current.x, posRef.current.y - 42)
      spawnDust(posRef.current.x, posRef.current.y + 42, 3, 0.9)
      applyState('move', now, true, null)
      petSound.playWakeChirp(petRef.current.soundType)
    } else {
      setSleepTapCount(1)
      squashRef.current = { sx: 1.09, sy: 0.91 }
      petSound.playTap('soft')
      sleepTapResetTimerRef.current = window.setTimeout(() => {
        sleepWakeTapsRef.current.count = 0
        setSleepTapCount(0)
        sleepTapResetTimerRef.current = null
      }, 1400)
    }
  }, [applyState, spawnDust, spawnHeart])

  const startDragYarn = useCallback(
    (clientX: number, clientY: number) => {
      dragTargetRef.current = 'yarn'
      setDraggingTarget('yarn')
      yarnRef.current.grounded = false
      dragOffsetRef.current = {
        x: clientX - yarnRef.current.x,
        y: clientY - yarnRef.current.y,
      }
      pointerRef.current.moved = true
      const now = performance.now()
      lastActivityAtRef.current = now
      previewLockedUntilRef.current = 0
      applyState('drag_yarn', now, true, null)
      petSound.playTap('soft')
    },
    [applyState],
  )

  const startDragFile = useCallback((clientX: number, clientY: number) => {
    dragTargetRef.current = 'file'
    setDraggingTarget('file')
    dragOffsetRef.current = {
      x: clientX - fileRef.current.x,
      y: clientY - fileRef.current.y,
    }
  }, [])

  // Initial layout
  useEffect(() => {
    const init = () => {
      const vw = window.innerWidth
      const vh = window.innerHeight
      const bounds = getSafeArenaBounds(vw, vh, overlayModeRef.current)
      const startX = (bounds.minX + bounds.maxX) * 0.48
      const startY = (bounds.minY + bounds.maxY) * 0.48
      posRef.current = { x: startX, y: startY }
      targetRef.current = { x: startX, y: startY }
      pointerRef.current = { x: startX, y: startY, moved: false }
      lastPawPosRef.current = { x: startX, y: startY }

      const yarnFloor = clamp(vh * 0.6, bounds.minY + 80, bounds.maxY)
      yarnRef.current = {
        x: clamp(vw * 0.72, bounds.minX + 80, bounds.maxX - 36),
        y: yarnFloor,
        vx: 0,
        vy: 0,
        rot: 0,
        floorY: yarnFloor,
        grounded: true,
      }
      yarnTrailRef.current = { x: yarnRef.current.x + 48, y: yarnRef.current.y + 18 }
      fileRef.current = {
        x: Math.max(bounds.minX + 40, vw - FILE_W - 44),
        y: clamp(128, bounds.minY, bounds.maxY - 90),
      }
      lastActivityAtRef.current = performance.now()
    }
    init()

    const onResize = () => {
      const vw = window.innerWidth
      const vh = window.innerHeight
      const bounds = getSafeArenaBounds(vw, vh, overlayModeRef.current)
      yarnRef.current.floorY = clamp(yarnRef.current.floorY, bounds.minY + 60, bounds.maxY)
      yarnRef.current.x = clamp(yarnRef.current.x, bounds.minX, bounds.maxX)
      yarnRef.current.y = clamp(yarnRef.current.y, bounds.minY, yarnRef.current.floorY)
      fileRef.current.x = clamp(fileRef.current.x, 16, vw - FILE_W - 16)
      fileRef.current.y = clamp(fileRef.current.y, 82, vh - FILE_H - 134)
      targetRef.current.x = clamp(targetRef.current.x, bounds.minX, bounds.maxX)
      targetRef.current.y = clamp(targetRef.current.y, bounds.minY, bounds.maxY)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // Pointer, shake & wheel listeners
  useEffect(() => {
    const handlePointerSample = (clientX: number, clientY: number) => {
      const now = performance.now()
      const vw = window.innerWidth
      const vh = window.innerHeight
      const bounds = getSafeArenaBounds(vw, vh, overlayModeRef.current)

      const prev = pointerRef.current
      const dx = prev.moved ? clientX - prev.x : 0
      const dy = prev.moved ? clientY - prev.y : 0
      pointerRef.current = { x: clientX, y: clientY, moved: true }

      targetRef.current = {
        x: clamp(clientX, bounds.minX, bounds.maxX),
        y: clamp(clientY + 6, bounds.minY, bounds.maxY),
      }

      const dist = Math.hypot(dx, dy)
      // In click-through desktop overlay mode, moving the cursor softly wakes the pet so it never gets stuck asleep!
      if (stateRef.current === 'rest') {
        if (overlayModeRef.current && dist > 18) {
          lastActivityAtRef.current = now
          previewLockedUntilRef.current = 0
          applyState('move', now)
        }
        return
      }
      if (dist > 1.5) lastActivityAtRef.current = now

      // Direct cursor petting: stroking directly over the pet triggers continuous purring in place!
      const distToPet = Math.hypot(clientX - posRef.current.x, clientY - (posRef.current.y - 6))
      if (
        distToPet < 48 &&
        dist > 1.2 &&
        !treatRef.current &&
        stateRef.current !== 'shake_hard' &&
        stateRef.current !== 'scroll'
      ) {
        const rub = petRubRef.current
        if (now - rub.lastAt > 520) {
          rub.strokeDist = 0
          rub.lastSign = 0
          rub.rev = 0
        }
        rub.strokeDist += dist
        rub.lastAt = now
        if (Math.abs(dx) > 2.5) {
          const sign = Math.sign(dx)
          if (rub.lastSign !== 0 && sign !== rub.lastSign) rub.rev += 1
          rub.lastSign = sign
        }
        const alreadyPurring = stateRef.current === 'shake_gently'
        if (alreadyPurring || (rub.rev >= 1 && rub.strokeDist >= 24) || rub.strokeDist >= 62) {
          deltaBufferRef.current = []
          velRef.current = { vx: 0, vy: 0 }
          farChaseActiveRef.current = false
          if (alreadyPurring) {
            stateExpiresAtRef.current = now + 820
            previewLockedUntilRef.current = now + 820
          } else {
            applyState('shake_gently', now, false, 820)
            previewLockedUntilRef.current = now + 820
          }
          if (now - pettingPurrAtRef.current > 700) {
            pettingPurrAtRef.current = now
            petSound.playPurr()
          }
          if (now - pettingHeartAtRef.current > 950) {
            pettingHeartAtRef.current = now
            spawnHeart(posRef.current.x, posRef.current.y - 44)
          }
          return
        }
      }

      // Rolling 350ms delta ring buffer: separate tight in-place shakes from broad aggressive chasing sweeps!
      const buf = deltaBufferRef.current
      buf.push({ dx, dy, t: now })
      const cutoff = now - SHAKE_WINDOW_MS
      while (buf.length > 0 && buf[0].t < cutoff) buf.shift()

      let sumSpeed = 0
      let netDx = 0
      let netDy = 0
      let revX = 0
      let lastSignX = 0
      for (let i = 0; i < buf.length; i++) {
        const s = buf[i]
        sumSpeed += Math.hypot(s.dx, s.dy)
        netDx += s.dx
        netDy += s.dy
        if (Math.abs(s.dx) > 5) {
          const sign = Math.sign(s.dx)
          if (lastSignX !== 0 && sign !== lastSignX) revX++
          lastSignX = sign
        }
      }
      const netTravel = Math.hypot(netDx, netDy)

      const isAggressiveSweep = dist > 24 || (buf.length >= 4 && sumSpeed > 260 && netTravel >= sumSpeed * 0.42)
      if (isAggressiveSweep && !treatRef.current && stateRef.current !== 'shake_gently') {
        chaseActiveUntilRef.current = now + 2200
        if (now - lastChaseAlertAtRef.current > 1100) {
          lastChaseAlertAtRef.current = now
          chaseAlertUntilRef.current = now + 150
          squashRef.current = { sx: 0.9, sy: 1.13 }
          spawnDust(posRef.current.x, posRef.current.y + 42, 2, 0.95)
        }
      }

      if (buf.length >= 5) {
        if (revX >= 4 && sumSpeed >= 580 && netTravel < sumSpeed * 0.36) {
          deltaBufferRef.current = []
          previewLockedUntilRef.current = 0
          if (applyState('shake_hard', now)) {
            velRef.current = { vx: 0, vy: 0 }
            farChaseActiveRef.current = false
            screenWobbleRef.current = 1
            petSound.playDizzy()
          }
          return
        }
        if (
          revX >= 3 &&
          sumSpeed >= 220 &&
          netTravel < sumSpeed * 0.45 &&
          now >= chaseActiveUntilRef.current &&
          stateRef.current !== 'shake_hard'
        ) {
          if (now >= previewLockedUntilRef.current || stateRef.current === 'move') {
            deltaBufferRef.current = []
            if (applyState('shake_gently', now)) {
              spawnHeart(posRef.current.x, posRef.current.y - 44)
              petSound.playPurr()
            }
            return
          }
        }
      }

      if (dist > 2 && !treatRef.current) {
        if (now >= previewLockedUntilRef.current && stateRef.current !== 'drag_yarn') {
          applyState('move', now)
        }
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now()
      const vw = window.innerWidth
      const vh = window.innerHeight
      const bounds = getSafeArenaBounds(vw, vh, overlayModeRef.current)

      if (dragTargetRef.current === 'yarn') {
        const y = yarnRef.current
        const nx = clamp(e.clientX - dragOffsetRef.current.x, bounds.minX - 24, bounds.maxX + 20)
        const ny = clamp(e.clientY - dragOffsetRef.current.y, bounds.minY - 12, bounds.maxY + 24)
        y.vx = nx - y.x
        y.vy = ny - y.y
        y.x = nx
        y.y = ny
        y.rot += y.vx * 1.65
        pointerRef.current = { x: nx, y: ny, moved: true }
        lastActivityAtRef.current = now
        return
      }

      if (dragTargetRef.current === 'file') {
        fileRef.current = {
          x: clamp(e.clientX - dragOffsetRef.current.x, 16, vw - FILE_W - 16),
          y: clamp(e.clientY - dragOffsetRef.current.y, 82, vh - FILE_H - 134),
        }
        return
      }

      if (modalPausedRef.current || overlayModeRef.current) return
      handlePointerSample(e.clientX, e.clientY)
    }

    const unsubCursor = overlayMode
      ? window.pawsyDesktop?.onCursorPoint(({ x, y }) => {
          handlePointerSample(x, y)
        })
      : undefined

    const onPointerUp = () => {
      if (dragTargetRef.current === 'yarn') {
        dragTargetRef.current = null
        setDraggingTarget(null)
        yarnRef.current.floorY = yarnRef.current.y
        yarnRef.current.vy = 0
        yarnRef.current.vx *= 0.25
        yarnRef.current.grounded = true
        previewLockedUntilRef.current = 0
        if (stateRef.current === 'drag_yarn') applyState('move', performance.now(), true, null)
      } else if (dragTargetRef.current === 'file') {
        dragTargetRef.current = null
        setDraggingTarget(null)
      }
    }

    const onWheel = (e: WheelEvent) => {
      if (modalPausedRef.current || stateRef.current === 'rest') return
      const now = performance.now()
      lastActivityAtRef.current = now
      lastScrollAtRef.current = now

      const effDx = e.shiftKey && Math.abs(e.deltaX) < 2 ? e.deltaY : e.deltaX
      const effDy = e.shiftKey && Math.abs(e.deltaX) < 2 ? 0 : e.deltaY

      // Rapid OIIA-UIA horizontal turntable spin:
      // scroll right/down -> spin forward (+deg), scroll left/up -> reverse (-deg)
      const deltaRoll = effDx * 0.68 + effDy * 0.72
      rollVelRef.current = clamp(rollVelRef.current + deltaRoll, -58, 58)

      if (Math.abs(effDx) > 0.5) velRef.current.vx += clamp(effDx * 0.04, -5, 5)
      if (Math.abs(effDy) > 0.5) velRef.current.vy += clamp(effDy * 0.025, -3.5, 3.5)

      const prevState = stateRef.current
      scrollDizzyUntilRef.current = 0
      setScrollDizzy(false)
      const entered = applyState('scroll', now, false, 980)
      if (entered && prevState !== 'scroll' && now - lastRollWhooshAtRef.current > 650) {
        lastRollWhooshAtRef.current = now
        petSound.playRollWhoosh()
      }
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    window.addEventListener('wheel', onWheel, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
      window.removeEventListener('wheel', onWheel)
      unsubCursor?.()
    }
  }, [applyState, overlayMode, spawnDust, spawnHeart])

  // Main 60 FPS RAF physics + stepped 2D frame-by-frame pose cycling
  useEffect(() => {
    let rafId = 0
    let lastNow = performance.now()

    const tick = (now: number) => {
      const dt = Math.min(48, Math.max(4, now - lastNow))
      const dtScale = dt / 16.667
      lastNow = now

      const curState = stateRef.current
      const stateAge = Math.max(0, now - stateEnteredAtRef.current)

      // FSM timed exits & idle -> Rest
      if (stateExpiresAtRef.current !== null && now >= stateExpiresAtRef.current) {
        if (curState === 'scroll') {
          if (scrollDizzyUntilRef.current > 0) {
            // Subtle upright post-scroll dizzy finished -> recover smoothly to Move / Rest
            if (now >= scrollDizzyUntilRef.current) {
              scrollDizzyUntilRef.current = 0
              setScrollDizzy(false)
              squashRef.current = { sx: 1.08, sy: 0.92 }
              const idle = now - lastActivityAtRef.current >= IDLE_REST_TIMEOUT_MS
              applyState(dragTargetRef.current === 'yarn' ? 'drag_yarn' : idle ? 'rest' : 'move', now, true, null)
            }
          } else {
            const snap = Math.round(rollAngleRef.current / 360) * 360
            const stillRolling =
              Math.abs(rollVelRef.current) > 1.2 || Math.abs(snap - rollAngleRef.current) > 6
            if (stillRolling && now - lastScrollAtRef.current < 1850) {
              stateExpiresAtRef.current = now + 80
            } else {
              // Subtle upright dizzy spell right inside the loaf (NO upside-down flip, stays parked in place!)
              rollAngleRef.current = 0
              rollVelRef.current = 0
              velRef.current = { vx: 0, vy: 0 }
              farChaseActiveRef.current = false
              squashRef.current = { sx: 1.07, sy: 0.93 }
              if (dragTargetRef.current === 'yarn') {
                applyState('drag_yarn', now, true, null)
              } else {
                lastActivityAtRef.current = now
                scrollDizzyUntilRef.current = now + 1150
                stateExpiresAtRef.current = now + 1150
                previewLockedUntilRef.current = now + 1150
                setScrollDizzy(true)
                petSound.playDizzy()
              }
            }
          }
        } else {
          const idle = now - lastActivityAtRef.current >= IDLE_REST_TIMEOUT_MS
          applyState(dragTargetRef.current === 'yarn' ? 'drag_yarn' : idle ? 'rest' : 'move', now, true, null)
        }
      } else if (
        curState !== 'rest' &&
        dragTargetRef.current !== 'yarn' &&
        !treatRef.current &&
        now >= previewLockedUntilRef.current &&
        now - lastActivityAtRef.current >= IDLE_REST_TIMEOUT_MS
      ) {
        applyState('rest', now, true, null)
      }

      // Dynamic yarn chasing — always trail behind yarn velocity so cat faces forward!
      const pos = posRef.current
      const vel = velRef.current
      const activeTreat = treatRef.current

      let yarnGoalX = yarnRef.current.x + 56
      let yarnGoalY = yarnRef.current.y - 10
      if (dragTargetRef.current === 'yarn') {
        const yvx = yarnRef.current.vx
        const dxToPet = pos.x - yarnRef.current.x
        const sideSign =
          Math.abs(yvx) > 1.4
            ? -Math.sign(yvx)
            : Math.abs(dxToPet) > 10
              ? Math.sign(dxToPet)
              : facingRef.current
                ? -1
                : 1
        yarnGoalX = yarnRef.current.x + sideSign * 62
        yarnGoalY = yarnRef.current.y - 12
      }

      let chaseGoalX = targetRef.current.x
      let chaseGoalY = targetRef.current.y
      let distToDotNow = 0
      if (pointerRef.current.moved && !activeTreat && dragTargetRef.current !== 'yarn') {
        // Keep a playful detached gap so the pet CHASES the cursor/laser dot instead of covering it!
        const dxToDot = targetRef.current.x - pos.x
        const dyToDot = targetRef.current.y - pos.y
        const distToDot = Math.hypot(dxToDot, dyToDot)
        distToDotNow = distToDot
        if (distToDot > CHASE_STOP_DIST) {
          const pull = distToDot - CHASE_STOP_DIST
          chaseGoalX = pos.x + (dxToDot / distToDot) * pull
          chaseGoalY = pos.y + (dyToDot / distToDot) * pull
        } else {
          chaseGoalX = pos.x
          chaseGoalY = pos.y
        }

        // Far-cursor reaction delay + bounding chase animation (matches reference video!)
        if (curState === 'move') {
          if (distToDot < 110) {
            farChaseReadyRef.current = true
            if (farChaseActiveRef.current) {
              // Playful arrival landing squash + dust puff after a long-distance chase!
              farChaseActiveRef.current = false
              farChaseBounceDustRef.current = false
              squashRef.current = { sx: 1.2, sy: 0.82 }
              hopOffsetRef.current = 2.5
              spawnDust(pos.x, pos.y + 42, 4, 1.15)
            }
          } else if (distToDot > 190 && farChaseReadyRef.current && !farChaseActiveRef.current) {
            farChaseReadyRef.current = false
            farChaseDelayUntilRef.current = now + 360
            farChaseActiveRef.current = true
            farChasePhaseRef.current = 0
            farChaseBounceDustRef.current = false
            chaseActiveUntilRef.current = now + 2600
            spawnDust(pos.x, pos.y + 42, 2, 0.75)
          }
        }
      }

      const goalX = activeTreat ? activeTreat.x : dragTargetRef.current === 'yarn' ? yarnGoalX : chaseGoalX
      const goalY = activeTreat ? activeTreat.y - 12 : dragTargetRef.current === 'yarn' ? yarnGoalY : chaseGoalY

      const isDizzy = curState === 'shake_hard' || (curState === 'scroll' && scrollDizzyUntilRef.current > 0)
      const isAnchored = curState === 'rest' || isDizzy || curState === 'shake_gently'
      const isFarDelayBeat =
        curState === 'move' && !activeTreat && dragTargetRef.current !== 'yarn' && now < farChaseDelayUntilRef.current
      const isFarLeaping =
        curState === 'move' && !activeTreat && dragTargetRef.current !== 'yarn' && farChaseActiveRef.current && !isFarDelayBeat

      if (isAnchored) {
        // Stay completely anchored on the current position while sleeping, dizzy, or being petted/purring!
        vel.vx = 0
        vel.vy = 0
      } else if (pointerRef.current.moved || dragTargetRef.current === 'yarn' || activeTreat) {
        const isChasing = now < chaseActiveUntilRef.current && curState === 'move' && !activeTreat
        const isAlertBeat = now < chaseAlertUntilRef.current && curState === 'move' && !activeTreat
        const stiffnessScale = activeTreat
          ? 1.42
          : curState === 'drag_yarn'
            ? 1.85
            : isFarDelayBeat
              ? 0
              : isFarLeaping
                ? 0.84
                : isAlertBeat
                  ? 0.22
                  : isChasing
                    ? 1.1
                    : 1.0
        const dampingBase = isFarLeaping ? 0.845 : isChasing ? 0.83 : SPRING_DAMPING
        const k = SPRING_STIFFNESS * stiffnessScale
        const d = Math.pow(dampingBase, dtScale)
        vel.vx = (vel.vx + (goalX - pos.x) * k * dtScale) * d
        vel.vy = (vel.vy + (goalY - pos.y) * k * dtScale) * d
        pos.x += vel.vx * dtScale
        pos.y += vel.vy * dtScale
      }

      if (activeTreat && Math.hypot(activeTreat.x - pos.x, activeTreat.y - 12 - pos.y) < 30) {
        treatRef.current = null
        setTreat(null)
        spawnHeart(pos.x, pos.y - 44)
        spawnDust(pos.x, pos.y + 38, 4, 1.1)
        applyState('volume', now, true, 1100)
        petSound.playTreatChime()
        petSound.playVoice(petRef.current.soundType, 1.08)
      }

      const speed = Math.hypot(vel.vx, vel.vy)
      const distToGoal = Math.hypot(goalX - pos.x, goalY - pos.y)
      const accelY = vel.vy - prevVelRef.current.vy
      prevVelRef.current = { vx: vel.vx, vy: vel.vy }

      // Horizontal flipping with squash-and-stretch + brief `turn` sub-pose!
      if (curState === 'drag_yarn') {
        const wantRight = yarnRef.current.x > pos.x
        if (Math.abs(yarnRef.current.x - pos.x) > 8 && wantRight !== facingRef.current) {
          facingRef.current = wantRight
          setFacingLeft(wantRight)
          squashRef.current = { sx: 0.86, sy: 1.12 }
        }
      } else if (isFarDelayBeat) {
        // Immediately lock facing toward the far cursor during the wind-up beat
        const dxToTarget = targetRef.current.x - pos.x
        if (Math.abs(dxToTarget) > 12) {
          const wantRight = dxToTarget > 0
          if (wantRight !== facingRef.current) {
            facingRef.current = wantRight
            setFacingLeft(wantRight)
          }
        }
      } else if (curState === 'move' && Math.abs(vel.vx) > 1.35) {
        const wantRight = vel.vx > 0
        if (wantRight !== facingRef.current) {
          facingRef.current = wantRight
          setFacingLeft(wantRight)
          turnUntilRef.current = now + 130
          squashRef.current = { sx: 0.84, sy: 1.13 } // snappy flip squash-and-stretch!
        }
      }

      // Snappy frame-by-frame Move sub-pose cycling (idle / walk / trot / turn / leap / back / backDiag)
      if (curState === 'move') {
        const dotDy = pointerRef.current.y - pos.y
        const movingUp = vel.vy < -1.55 || (speed > 2.2 && dotDy < -44)
        let nextPose: MovePose = 'idle'
        if (isFarDelayBeat) {
          nextPose = 'idle'
        } else if (isFarLeaping) {
          nextPose = 'leap'
        } else if (now < turnUntilRef.current) {
          nextPose = 'turn'
        } else if (movingUp && Math.abs(vel.vy) > Math.abs(vel.vx) * 0.92 && speed > 1.2) {
          nextPose = 'back'
        } else if (movingUp && Math.abs(vel.vx) > 1.1) {
          nextPose = 'backDiag'
        } else if ((vel.vy < -4.2 && speed > 5.8) || distToGoal > 165) {
          nextPose = 'leap'
        } else if (speed > 5.2) {
          nextPose = 'trot'
        } else if (speed > 0.55) {
          nextPose = 'walk'
        }
        if (nextPose !== movePoseRef.current) {
          if (nextPose === 'leap') {
            squashRef.current = { sx: 0.9, sy: 1.14 } // takeoff stretch
          } else if (movePoseRef.current === 'leap') {
            squashRef.current = { sx: 1.12, sy: 0.89 } // landing squash
            spawnDust(pos.x, pos.y + 42, 2, 0.85)
          }
          movePoseRef.current = nextPose
          setMovePose(nextPose)
        }

        const frameIntervalMs =
          nextPose === 'trot' || nextPose === 'back' || nextPose === 'backDiag'
            ? now < chaseActiveUntilRef.current
              ? 78
              : 92
            : nextPose === 'walk'
              ? 122
              : 250
        frameTimerRef.current += dt
        if (frameTimerRef.current >= frameIntervalMs) {
          frameTimerRef.current = 0
          frameIndexRef.current = (frameIndexRef.current + 1) % 4
          setFrameIndex(frameIndexRef.current)
        }
      }

      // Velocity-based tilt (±10deg)
      const targetTilt = curState === 'rest' || curState === 'scroll' ? 0 : clamp(vel.vx * 0.82, -10, 10)
      tiltRef.current += (targetTilt - tiltRef.current) * (1 - Math.pow(0.76, dtScale))

      // Vertical hop + squash-and-stretch
      let hopY = 0
      let targetSx = 1
      let targetSy = 1

      if (curState === 'middle_click') {
        const p = clamp(stateAge / 580, 0, 1)
        if (p < 0.16) {
          hopY = 4
          targetSx = 1.12
          targetSy = 0.87
        } else if (p < 0.78) {
          const arc = Math.sin(((p - 0.16) / 0.62) * Math.PI)
          hopY = -arc * 38
          const stretch = Math.abs(Math.cos(((p - 0.16) / 0.62) * Math.PI))
          targetSx = 1 - stretch * 0.1
          targetSy = 1 + stretch * 0.13
        } else {
          const lp = Math.sin(((p - 0.78) / 0.22) * Math.PI)
          hopY = lp * 3
          targetSx = 1 + lp * 0.11
          targetSy = 1 - lp * 0.1
        }
      } else if (curState === 'scroll') {
        if (scrollDizzyUntilRef.current > 0) {
          // Gentle upright dizzy wobble (no upside-down tumble!)
          const remain = Math.max(0, scrollDizzyUntilRef.current - now)
          const dizzyNorm = 1 - remain / 1150
          hopY = -Math.abs(Math.sin(now * 0.008)) * 2.2 * (1 - dizzyNorm * 0.5)
          tiltRef.current = Math.sin(now * 0.017) * 5.2 * (1 - dizzyNorm * 0.55)
          targetSx = 1 + Math.sin(now * 0.014) * 0.025
          targetSy = 1 - Math.sin(now * 0.014) * 0.025
        } else {
          const spinSpeed = Math.abs(rollVelRef.current)
          const theta = (rollAngleRef.current * Math.PI) / 180
          // Keep the cat loaf crouched low on the floor with a tiny cheeky turntable hop!
          hopY = -Math.abs(Math.sin(theta * 2)) * clamp(spinSpeed * 0.14, 1, 5.5)
          tiltRef.current = Math.sin(theta) * clamp(spinSpeed * 0.08, 0, 3.2)
          const pulse = Math.sin(theta * 2) * clamp(spinSpeed * 0.0009, 0, 0.035)
          targetSx = 1 + pulse
          targetSy = 1 - pulse
        }
      } else if (isFarDelayBeat) {
        // Crouched wind-up beat as the pet spots the far-away cursor before launching!
        hopY = 2.5
        targetSx = 1.13
        targetSy = 0.86
      } else if (isFarLeaping) {
        // Dynamic airborne bounding chase arcs toward the distant cursor!
        farChasePhaseRef.current += dt * 0.011
        const s = Math.abs(Math.sin(farChasePhaseRef.current))
        hopY = -s * clamp(distToDotNow * 0.11, 16, 34)
        const stretch = Math.cos(farChasePhaseRef.current) * 0.08
        targetSx = 1 + Math.abs(stretch) * 1.1
        targetSy = 1 - Math.abs(stretch) * 0.72
        if (s < 0.16 && !farChaseBounceDustRef.current) {
          farChaseBounceDustRef.current = true
          spawnDust(pos.x, pos.y + 42, 2, 0.9)
        } else if (s > 0.35) {
          farChaseBounceDustRef.current = false
        }
      } else if (curState === 'move' && movePoseRef.current === 'leap') {
        hopY = -12
        const stretch = clamp(speed * 0.008, 0.04, 0.1)
        targetSx = 1 + stretch
        targetSy = 1 - stretch * 0.6
      } else if (curState === 'left_click' || curState === 'right_click') {
        const p = clamp(stateAge / 280, 0, 1)
        const snap = Math.sin(p * Math.PI)
        targetSx = 1 + snap * 0.08
        targetSy = 1 - snap * 0.06
      } else if (curState === 'shake_gently') {
        tiltRef.current = Math.sin(now * 0.02) * 6.5
      } else if (curState === 'shake_hard') {
        tiltRef.current = Math.sin(now * 0.026) * 5.5
      } else if (now < wakeStretchUntilRef.current) {
        const wp = 1 - (wakeStretchUntilRef.current - now) / 260
        const w = Math.sin(wp * Math.PI)
        targetSx = 1 + w * 0.1
        targetSy = 1 - w * 0.08
      } else if (curState === 'move' && speed > 0.65) {
        const stretch = clamp(Math.abs(accelY) * 0.012 + speed * 0.005, 0, 0.07)
        targetSx = 1 + stretch
        targetSy = 1 - stretch * 0.72
      } else if (curState === 'rest') {
        const breathe = Math.sin(now * 0.0024)
        targetSx = 1 + breathe * 0.032
        targetSy = 1 - breathe * 0.032
      }

      // Smooth OIIA turntable spin & elastic front-facing settle
      rollAngleRef.current += rollVelRef.current * dtScale
      rollVelRef.current *= Math.pow(0.945, dtScale)
      if (now - lastScrollAtRef.current > 320 && Math.abs(rollVelRef.current) < 4.5) {
        const snap = Math.round(rollAngleRef.current / 360) * 360
        rollAngleRef.current += (snap - rollAngleRef.current) * (1 - Math.pow(0.82, dtScale))
        if (Math.abs(snap - rollAngleRef.current) < 0.8 && Math.abs(rollVelRef.current) < 0.35) {
          rollAngleRef.current = 0
          rollVelRef.current = 0
        }
      }

      if (statePopRef.current > 0.01) {
        statePopRef.current *= Math.pow(0.76, dtScale)
        const popWave = Math.sin(statePopRef.current * Math.PI) * 0.07
        targetSx += popWave
        targetSy -= popWave * 0.8
      }

      // Frame-rate-independent exponential smoothing (silky on 60Hz, 120Hz, 144Hz!)
      hopOffsetRef.current += (hopY - hopOffsetRef.current) * (1 - Math.pow(0.58, dtScale))
      squashRef.current.sx += (targetSx - squashRef.current.sx) * (1 - Math.pow(0.72, dtScale))
      squashRef.current.sy += (targetSy - squashRef.current.sy) * (1 - Math.pow(0.72, dtScale))

      // GPU transforms (zero top/left layout thrashing)
      if (petWrapperRef.current) {
        petWrapperRef.current.style.transform = `translate3d(${(pos.x - PET_SIZE / 2).toFixed(1)}px, ${(pos.y - PET_SIZE / 2).toFixed(1)}px, 0)`
      }
      if (petSpriteScaleRef.current) {
        const tilt = tiltRef.current
        petSpriteScaleRef.current.style.transformOrigin = 'center 78%'
        petSpriteScaleRef.current.style.transform = `translate3d(0, ${hopOffsetRef.current.toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg) scale(${squashRef.current.sx.toFixed(3)}, ${squashRef.current.sy.toFixed(3)})`
      }

      // Soft blurred elliptical floor shadow (scales down & fades on jumps/leaps!)
      if (shadowRef.current) {
        const hNorm = clamp(-hopOffsetRef.current / 40, 0, 1)
        const shScaleX =
          (curState === 'rest' ? 0 : 1 - hNorm * 0.38) *
          (curState === 'shake_hard'
            ? 1.2
            : curState === 'scroll'
              ? 1.04 + 0.18 * Math.abs(Math.sin((rollAngleRef.current * Math.PI) / 180))
              : movePoseRef.current === 'leap'
                ? 0.88
                : 1)
        const shScaleY = curState === 'rest' ? 0 : 1 - hNorm * 0.3
        const shOpacity = curState === 'rest' ? 0 : 0.16 * (1 - hNorm * 0.58)
        shadowRef.current.style.transform = `translate3d(-50%, 0, 0) scale(${shScaleX.toFixed(3)}, ${shScaleY.toFixed(3)})`
        shadowRef.current.style.opacity = shOpacity.toFixed(3)
      }

      // Procedural 2D crouched cat-loaf OIIA-UIA horizontal turntable spin!
      // Front/back = compact round sitting loaf; side profile = longer horizontal loaf with head forward & tail curled behind!
      if (curState === 'scroll') {
        const rigScroll = rigRef.current
        const theta = (rollAngleRef.current * Math.PI) / 180
        const faceCos = Math.cos(theta)
        const faceSin = Math.sin(theta)
        const backCos = -faceCos
        const backSin = -faceSin
        // Loaf stretches lengthwise on side views (theta = ±90° -> 1.26x wider)!
        const bodySx = 1.13 - 0.13 * Math.cos(2 * theta)
        const headX = 66 + faceSin * 13.5
        const headSx = 1.02 - 0.04 * Math.cos(2 * theta)
        const earLx = headX + Math.sin(theta - 1.15) * 13.5
        const earRx = headX + Math.sin(theta + 1.15) * 13.5
        const earFlipL = Math.cos(theta - 1.15) >= 0 ? 1 : -1
        const earFlipR = Math.cos(theta + 1.15) >= 0 ? 1 : -1

        if (rigScroll.scrollBody) {
          rigScroll.scrollBody.setAttribute('transform', `translate(66 0) scale(${bodySx.toFixed(3)} 1)`)
        }
        if (rigScroll.scrollHead) {
          rigScroll.scrollHead.setAttribute('transform', `translate(${headX.toFixed(2)} 0) scale(${headSx.toFixed(3)} 1)`)
        }
        if (rigScroll.scrollEarL) {
          rigScroll.scrollEarL.setAttribute('transform', `translate(${earLx.toFixed(2)} 0) scale(${earFlipL} 1)`)
        }
        if (rigScroll.scrollEarR) {
          rigScroll.scrollEarR.setAttribute('transform', `translate(${earRx.toFixed(2)} 0) scale(${earFlipR} 1)`)
        }
        if (rigScroll.scrollFace) {
          if (faceCos > 0.04) {
            const fx = headX + faceSin * 8.5
            rigScroll.scrollFace.setAttribute('opacity', Math.min(1, faceCos * 2.5).toFixed(3))
            rigScroll.scrollFace.setAttribute('transform', `translate(${fx.toFixed(2)} 0) scale(${faceCos.toFixed(3)} 1)`)
          } else {
            rigScroll.scrollFace.setAttribute('opacity', '0')
          }
        }
        if (rigScroll.scrollBackBand) {
          if (backCos > 0.04) {
            const bx = 66 + backSin * 12
            rigScroll.scrollBackBand.setAttribute('opacity', Math.min(1, backCos * 2.5).toFixed(3))
            rigScroll.scrollBackBand.setAttribute('transform', `translate(${bx.toFixed(2)} 0) scale(${backCos.toFixed(3)} 1)`)
          } else {
            rigScroll.scrollBackBand.setAttribute('opacity', '0')
          }
        }
        if (rigScroll.scrollTail) {
          if (Math.abs(backSin) > 0.14 && faceCos < 0.72) {
            const tailOp = clamp((0.72 - faceCos) * 2.1, 0, 1) * clamp(Math.abs(backSin) * 1.4, 0, 1)
            const tailX = 66 + backSin * 25
            const tailSx = backSin
            rigScroll.scrollTail.setAttribute('opacity', tailOp.toFixed(3))
            rigScroll.scrollTail.setAttribute('transform', `translate(${tailX.toFixed(2)} 0) scale(${tailSx.toFixed(3)} 1)`)
          } else {
            rigScroll.scrollTail.setAttribute('opacity', '0')
          }
        }
        if (rigScroll.scrollSwoosh) {
          const spinMag = Math.abs(rollVelRef.current)
          const wobbleX = Math.sin(now * 0.045) * clamp(spinMag * 0.08, 0, 3)
          rigScroll.scrollSwoosh.setAttribute('opacity', clamp(spinMag / 13, 0, 0.92).toFixed(3))
          rigScroll.scrollSwoosh.setAttribute('transform', `translate(${wobbleX.toFixed(2)} 0)`)
        }
      }

      // ─── Full 60 FPS Hierarchical 2D Skeleton (spine -> neckHead -> ears, 2-bone tail, 4-leg gait!) ───
      const rig = rigRef.current
      const tailFreq =
        curState === 'rest'
          ? 0.0014
          : curState === 'drag_yarn' || curState === 'shake_gently' || movePoseRef.current === 'back'
            ? 0.0135
            : 0.0038 + clamp(speed * 0.0013, 0, 0.009)
      tailPhaseRef.current += dt * tailFreq
      const tailAmp =
        curState === 'rest'
          ? 3.2
          : curState === 'drag_yarn'
            ? 15
            : movePoseRef.current === 'back'
              ? 16
              : 8.5 + clamp(speed * 0.85, 0, 7.5)
      // 2-bone tail wave: base drives sine, tip lags 0.95 rad behind -> fluid whippy curve!
      const tailBaseDeg = Math.sin(tailPhaseRef.current) * tailAmp
      const tailTipDeg = Math.sin(tailPhaseRef.current - 0.95) * tailAmp * 0.88
      rotateAround(rig.tail, tailBaseDeg)
      rotateAround(rig.tailTip, tailTipDeg)

      // Continuous 60 FPS quadruped gait cycle (walk / trot / back / backDiag)
      let gaitBob = 0
      if (curState === 'move' && (movePoseRef.current === 'walk' || movePoseRef.current === 'trot' || movePoseRef.current === 'back' || movePoseRef.current === 'backDiag')) {
        const gRate = movePoseRef.current === 'trot' ? 0.0165 : movePoseRef.current === 'walk' ? 0.0115 : 0.014
        gaitPhaseRef.current += dt * (gRate + clamp(speed * 0.0011, 0, 0.008))
        const amp = movePoseRef.current === 'trot' ? 19 : 13
        const pFL = Math.sin(gaitPhaseRef.current) * amp
        const pFR = Math.sin(gaitPhaseRef.current + Math.PI) * amp
        const pBL = Math.sin(gaitPhaseRef.current + Math.PI * 0.78) * amp * 0.9
        const pBR = Math.sin(gaitPhaseRef.current + Math.PI * 1.78) * amp * 0.9
        rotateAround(rig.frontPawL, pFL)
        rotateAround(rig.frontPawR, pFR)
        rotateAround(rig.backPawL, pBL)
        rotateAround(rig.backPawR, pBR)
        gaitBob = -Math.abs(Math.sin(gaitPhaseRef.current)) * (movePoseRef.current === 'trot' ? 4.2 : 2.2)
      } else if (curState === 'left_click') {
        const p = clamp(stateAge / 340, 0, 1)
        const angle = p < 0.28 ? 24 * Math.sin((p / 0.28) * (Math.PI / 2)) : p < 0.52 ? 24 - ((p - 0.28) / 0.24) * 30 : -6 * (1 - (p - 0.52) / 0.48)
        if (p >= 0.48 && !pawTapDustSpawnedRef.current) {
          pawTapDustSpawnedRef.current = true
          spawnDust(pos.x - 24, pos.y + 42, 3, 0.9)
        }
        rotateAround(rig.frontPawL, angle)
      } else if (curState === 'right_click') {
        const p = clamp(stateAge / 340, 0, 1)
        const angle = p < 0.28 ? -24 * Math.sin((p / 0.28) * (Math.PI / 2)) : p < 0.52 ? -24 + ((p - 0.28) / 0.24) * 30 : 6 * (1 - (p - 0.52) / 0.48)
        if (p >= 0.48 && !pawTapDustSpawnedRef.current) {
          pawTapDustSpawnedRef.current = true
          spawnDust(pos.x + 24, pos.y + 42, 3, 0.9)
        }
        rotateAround(rig.frontPawR, angle)
      } else if (curState === 'drag_yarn') {
        const bat = Math.sin(now * 0.017) * 18
        rotateAround(rig.frontPawL, bat)
        rotateAround(rig.frontPawR, -bat)
        rotateAround(rig.backPawL, Math.sin(now * 0.011) * 5)
        rotateAround(rig.backPawR, -Math.sin(now * 0.011) * 5)
        if (now - lastYarnDustAtRef.current > 190) {
          lastYarnDustAtRef.current = now
          spawnDust(yarnRef.current.x, yarnRef.current.y + 18, 1, 0.85)
        }
      } else if (curState === 'shake_hard') {
        const flail = Math.sin(now * 0.032) * 20
        rotateAround(rig.frontPawL, flail)
        rotateAround(rig.frontPawR, -flail)
        rotateAround(rig.backPawL, -flail)
        rotateAround(rig.backPawR, flail)
      } else {
        rotateAround(rig.frontPawL, 0)
        rotateAround(rig.frontPawR, 0)
        rotateAround(rig.backPawL, 0)
        rotateAround(rig.backPawR, 0)
      }

      // Spine bounce + subtle breathing + gallop arch
      const breathWave = Math.sin(now * (curState === 'rest' ? 0.0024 : 0.004))
      const targetSpineY = curState === 'rest' ? breathWave * 1.1 : gaitBob
      spineBobRef.current += (targetSpineY - spineBobRef.current) * (1 - Math.pow(0.7, dtScale))
      if (rig.spine) {
        const sp = rig.spine
        const breathPitch = curState === 'shake_gently' ? Math.sin(now * 0.022) * 4 : breathWave * 1.2
        sp.setAttribute(
          'transform',
          `translate(0 ${spineBobRef.current.toFixed(2)}) rotate(${breathPitch.toFixed(2)} ${sp.dataset.pivot ?? '66 86'})`,
        )
      }

      // Neck/head secondary overlapping spring (lags behind velocity & vertical hop!)
      const signedVx = facingRef.current ? -vel.vx : vel.vx
      const targetHeadRot =
        curState === 'rest'
          ? breathWave * 2.2
          : curState === 'shake_gently'
            ? Math.sin(now * 0.022 - 0.5) * 6.5
            : clamp(signedVx * 0.85 - vel.vy * 0.4, -10, 10)
      const targetHeadY = clamp(vel.vy * 0.25 + gaitBob * 0.55, -4, 4)
      headLagRotRef.current += (targetHeadRot - headLagRotRef.current) * (1 - Math.pow(0.8, dtScale))
      headLagYRef.current += (targetHeadY - headLagYRef.current) * (1 - Math.pow(0.78, dtScale))
      if (rig.neckHead) {
        const nh = rig.neckHead
        nh.setAttribute(
          'transform',
          `translate(0 ${headLagYRef.current.toFixed(2)}) rotate(${headLagRotRef.current.toFixed(2)} ${nh.dataset.pivot ?? '66 68'})`,
        )
      }

      // Secondary ear inertia flop (trails behind velocity + bounces softly on jumps!)
      const targetEarLag = clamp(-signedVx * 0.9 - vel.vy * 0.8, -12, 12)
      earLagRef.current += (targetEarLag - earLagRef.current) * (1 - Math.pow(0.78, dtScale))

      // Expressive eye glance in movement direction
      const lookX = activeTreat ? activeTreat.x : dragTargetRef.current === 'yarn' ? yarnRef.current.x : pointerRef.current.x
      const lookY = activeTreat ? activeTreat.y : dragTargetRef.current === 'yarn' ? yarnRef.current.y : pointerRef.current.y
      const rawDx = lookX - pos.x
      const rawDy = lookY - (pos.y - 16)
      const normDist = Math.max(1, Math.hypot(rawDx, rawDy))
      const signedDx = facingRef.current ? -rawDx : rawDx
      const px = clamp((signedDx / normDist) * 2.1, -2.1, 2.1)
      const py = clamp((rawDy / normDist) * 1.5, -1.5, 1.5)
      const pupilT = `translate(${px.toFixed(2)} ${py.toFixed(2)})`
      if (rig.leftPupil) rig.leftPupil.setAttribute('transform', pupilT)
      if (rig.rightPupil) rig.rightPupil.setAttribute('transform', pupilT)

      // Natural blinking every 3–6 seconds
      if (now >= nextBlinkAtRef.current && blinkStartAtRef.current === null) blinkStartAtRef.current = now
      if (blinkStartAtRef.current !== null) {
        const bp = (now - blinkStartAtRef.current) / 145
        if (bp >= 1) {
          blinkStartAtRef.current = null
          nextBlinkAtRef.current = now + 3000 + Math.random() * 3000
          scaleYFromPivot(rig.eyelids, 0)
        } else {
          scaleYFromPivot(rig.eyelids, Math.sin(bp * Math.PI))
        }
      }

      // Occasional ear twitches + continuous inertia flop
      if (now >= nextEarTwitchAtRef.current && twitchStartAtRef.current === null) {
        twitchStartAtRef.current = now
        twitchEarSideRef.current = Math.random() > 0.5 ? 'left' : 'right'
      }
      let twitchL = 0
      let twitchR = 0
      if (twitchStartAtRef.current !== null) {
        const tp = (now - twitchStartAtRef.current) / 220
        if (tp >= 1) {
          twitchStartAtRef.current = null
          nextEarTwitchAtRef.current = now + 3000 + Math.random() * 3000
        } else {
          const tw = Math.sin(tp * Math.PI * 2) * 12
          if (twitchEarSideRef.current === 'left') twitchL = tw
          else twitchR = tw
        }
      }
      rotateAround(rig.leftEar, earLagRef.current + twitchL)
      rotateAround(rig.rightEar, -earLagRef.current * 0.85 + twitchR)

      // Micro screen wobble on Shake Hard
      if (screenWobbleRef.current > 0.01) {
        screenWobbleRef.current *= Math.pow(0.87, dtScale)
        const wx = Math.sin(now * 0.055) * 4 * screenWobbleRef.current
        const wy = Math.cos(now * 0.048) * 2.5 * screenWobbleRef.current
        if (wobbleStageRef.current) wobbleStageRef.current.style.transform = `translate3d(${wx.toFixed(2)}px, ${wy.toFixed(2)}px, 0)`
      } else if (screenWobbleRef.current !== 0) {
        screenWobbleRef.current = 0
        if (wobbleStageRef.current) wobbleStageRef.current.style.transform = ''
      }

      // Yarn ball velocity decay, transform & short yellow wavy tail
      const yarn = yarnRef.current
      if (dragTargetRef.current === 'yarn') {
        yarn.vx *= Math.pow(0.82, dtScale)
        yarn.vy *= Math.pow(0.82, dtScale)
      }
      if (yarnWrapperRef.current) {
        yarnWrapperRef.current.style.transform = `translate3d(${(yarn.x - 32).toFixed(1)}px, ${(yarn.y - 32).toFixed(1)}px, 0)`
      }
      rotateAround(yarnWheelRef.current, yarn.rot)

      const dragLagX = clamp(-yarn.vx * 2.1, -24, 24)
      const dragLagY = clamp(-yarn.vy * 1.4, -14, 14)
      const trailAnchorX = yarn.x + (Math.abs(yarn.vx) > 0.8 ? dragLagX + Math.sign(dragLagX || 1) * 32 : 44)
      const trailAnchorY = yarn.y + 20 + dragLagY
      yarnTrailRef.current.x += (trailAnchorX - yarnTrailRef.current.x) * (1 - Math.pow(0.78, dtScale))
      yarnTrailRef.current.y += (trailAnchorY - yarnTrailRef.current.y) * (1 - Math.pow(0.78, dtScale))

      const sx0 = yarn.x + 12
      const sy0 = yarn.y + 19
      const ex = yarnTrailRef.current.x
      const ey = yarnTrailRef.current.y
      const mx = (sx0 + ex) * 0.5
      const wave = Math.sin(now * 0.0045) * 3.5
      const dPath = `M ${sx0.toFixed(1)} ${sy0.toFixed(1)} C ${(mx - 6).toFixed(1)} ${(sy0 + 7 + wave).toFixed(1)}, ${(mx + 6).toFixed(1)} ${(ey - 6 - wave).toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`
      if (yarnStringRef.current) yarnStringRef.current.setAttribute('d', dPath)
      if (yarnStringOutlineRef.current) yarnStringOutlineRef.current.setAttribute('d', dPath)

      if (fileWrapperRef.current) {
        fileWrapperRef.current.style.transform = `translate3d(${fileRef.current.x.toFixed(1)}px, ${fileRef.current.y.toFixed(1)}px, 0)`
      }

      // Soft fading paw prints while trotting
      if (curState === 'move' && speed > 2.6 && pointerRef.current.moved) {
        const moved = Math.hypot(pos.x - lastPawPosRef.current.x, pos.y - lastPawPosRef.current.y)
        pawStepDistRef.current += moved
        lastPawPosRef.current = { x: pos.x, y: pos.y }
        if (pawStepDistRef.current >= 42) {
          pawStepDistRef.current = 0
          pawSideRef.current *= -1
          const heading = Math.atan2(vel.vy, vel.vx)
          spawnPawPrint(pos.x - Math.sin(heading) * 9 * pawSideRef.current, pos.y + 42 + Math.cos(heading) * 5 * pawSideRef.current, (heading * 180) / Math.PI + 90)
        }
      } else {
        lastPawPosRef.current = { x: pos.x, y: pos.y }
      }

      // Pooled dust particles
      const pool = dustPoolRef.current
      for (let i = 0; i < pool.length; i++) {
        const pt = pool[i]
        const el = dustRefs.current[i]
        if (!el) continue
        if (!pt.active) {
          el.style.opacity = '0'
          continue
        }
        pt.life += dt
        if (pt.life >= pt.maxLife) {
          pt.active = false
          el.style.opacity = '0'
          continue
        }
        pt.x += pt.vx * dtScale
        pt.y += pt.vy * dtScale
        pt.vx *= Math.pow(0.92, dtScale)
        const norm = pt.life / pt.maxLife
        el.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) scale(${(0.65 + norm * 1.1).toFixed(2)})`
        el.style.opacity = ((1 - norm) * 0.45).toFixed(3)
        el.style.width = `${pt.size}px`
        el.style.height = `${pt.size}px`
      }

      // Pooled paw prints
      const paws = pawPoolRef.current
      for (let i = 0; i < paws.length; i++) {
        const pw = paws[i]
        const el = pawRefs.current[i]
        if (!el) continue
        if (!pw.active) {
          el.style.opacity = '0'
          continue
        }
        pw.life += dt
        if (pw.life >= pw.maxLife) {
          pw.active = false
          el.style.opacity = '0'
          continue
        }
        const norm = pw.life / pw.maxLife
        el.style.transform = `translate3d(${(pw.x - 6).toFixed(1)}px, ${(pw.y - 6).toFixed(1)}px, 0) rotate(${pw.angle.toFixed(1)}deg) scale(${(1 - norm * 0.25).toFixed(2)})`
        el.style.opacity = ((1 - norm) * 0.16).toFixed(3)
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [applyState, spawnDust, spawnHeart, spawnPawPrint])

  return {
    petState,
    movePose,
    frameIndex,
    facingLeft,
    animKey,
    scrollDizzy,
    sleepTapCount,
    draggingTarget,
    treat,
    hearts,
    petWrapperRef,
    petSpriteScaleRef,
    shadowRef,
    rigRef,
    yarnWrapperRef,
    yarnWheelRef,
    yarnStringRef,
    yarnStringOutlineRef,
    fileWrapperRef,
    wobbleStageRef,
    dustRefs,
    pawRefs,
    triggerCanvasClick,
    tapSleepingPet,
    previewState,
    triggerPetSwitchGreeting,
    tossTreat,
    resetProps,
    startDragYarn,
    startDragFile,
  }
}
