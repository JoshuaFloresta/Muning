import { useCallback, useEffect, useRef, useState } from 'react'
import { IDLE_REST_TIMEOUT_MS, STATE_MAP } from '../config/states'
import type { PetConfig, PetRigRefs, PetState } from '../types/pet'
import { petSound } from '../utils/sound'

export const PET_SIZE = 156
export const YARN_SIZE = 64
export const FILE_W = 86
export const FILE_H = 92
export const DUST_POOL_SIZE = 8
export const PAW_POOL_SIZE = 8

const SPRING_STIFFNESS = 0.14
const SPRING_DAMPING = 0.78
const SHAKE_WINDOW_MS = 350

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v))
}

function getSafeArenaBounds(vw: number, vh: number) {
  const isWide = vw >= 900
  return {
    minX: isWide ? 142 : 76,
    maxX: vw - 84,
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
}

export interface PetPhysicsAPI {
  petState: PetState
  facingLeft: boolean
  animKey: number
  draggingTarget: 'yarn' | 'file' | null
  treat: TreatSpot | null
  hearts: HeartBurst[]
  // Refs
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
  // Actions
  triggerCanvasClick: (button: 'left' | 'right' | 'middle') => void
  previewState: (state: PetState, lock?: boolean) => void
  triggerPetSwitchGreeting: (nextPet: PetConfig) => void
  tossTreat: () => void
  resetProps: () => void
  startDragYarn: (clientX: number, clientY: number) => void
  startDragFile: (clientX: number, clientY: number) => void
}

const EMPTY_RIG: PetRigRefs = {
  tail: null,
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
  scrollEars: null,
  scrollFace: null,
  scrollBackBand: null,
  scrollSwoosh: null,
}

export function usePetPhysics({
  activePet,
  muted,
  pausedByModal,
}: UsePetPhysicsOptions): PetPhysicsAPI {
  const [petState, setPetState] = useState<PetState>('move')
  const [facingLeft, setFacingLeft] = useState(false)
  const [animKey, setAnimKey] = useState(0)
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
  const treatRef = useRef<TreatSpot | null>(null)

  useEffect(() => {
    petRef.current = activePet
  }, [activePet])
  useEffect(() => {
    mutedRef.current = muted
    petSound.setMuted(muted)
  }, [muted])
  useEffect(() => {
    modalPausedRef.current = pausedByModal
  }, [pausedByModal])

  // Internal FSM + physics refs
  const stateRef = useRef<PetState>('move')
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
  const scrollImpulseRef = useRef(0)
  const rollAngleXRef = useRef(0) // X-axis scroll -> CW/CCW 2D wheel roll
  const rollVelXRef = useRef(0)
  const rollAngleYRef = useRef(0) // Y-axis scroll -> true spherical front/back tumble
  const rollVelYRef = useRef(0)
  const lastScrollAtRef = useRef(0)
  const statePopRef = useRef(0)
  const pawStepDistRef = useRef(0)
  const pawSideRef = useRef(1)
  const lastPawPosRef = useRef({ x: 0, y: 0 })
  const lastYarnDustAtRef = useRef(0)
  const pawTapDustSpawnedRef = useRef(false)
  const wakeStretchUntilRef = useRef(0)

  const tailPhaseRef = useRef(0)
  const gaitPhaseRef = useRef(0)
  const nextBlinkAtRef = useRef(3000)
  const blinkStartAtRef = useRef<number | null>(null)
  const nextEarTwitchAtRef = useRef(3800)
  const twitchStartAtRef = useRef<number | null>(null)
  const twitchEarSideRef = useRef<'left' | 'right'>('left')
  const screenWobbleRef = useRef(0)
  const heartIdRef = useRef(1)
  const treatIdRef = useRef(1)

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
      maxLife: 340,
      size: 10,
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
        p.maxLife = 920
        break
      }
    }
  }, [])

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
        p.vy = -0.5 - Math.random() * 1.3
        p.life = 0
        p.maxLife = 280 + Math.random() * 140
        p.size = 8 + Math.random() * 7
        spawned++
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

        if (
          next !== current &&
          now < stateMinUntilRef.current &&
          nextCfg.priority <= currentCfg.priority
        ) {
          return false
        }

        if (
          next !== current &&
          stateExpiresAtRef.current !== null &&
          nextCfg.priority < currentCfg.priority
        ) {
          return false
        }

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
        // Elastic state-switch pop for fluid, connected transitions
        statePopRef.current = 1
        if (next === 'left_click' || next === 'right_click') {
          pawTapDustSpawnedRef.current = false
        }
        // Cleanly clear scroll roll state if interrupted by another action
        if (current === 'scroll' && next !== 'scroll') {
          rollAngleXRef.current = 0
          rollVelXRef.current = 0
          rollAngleYRef.current = 0
          rollVelYRef.current = 0
          rotateAround(rigRef.current.scrollBall, 0)
          rigRef.current.scrollEars?.removeAttribute('transform')
          rigRef.current.scrollEars?.setAttribute('opacity', '1')
          rigRef.current.scrollFace?.removeAttribute('transform')
          rigRef.current.scrollBackBand?.setAttribute('opacity', '0')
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
    (state: PetState, lock = true) => {
      const now = performance.now()
      lastActivityAtRef.current = now
      const cfg = STATE_MAP[state]
      const lockDur = lock
        ? state === 'rest'
          ? 9000
          : state === 'drag_yarn'
            ? 2400
            : state === 'move'
              ? 0
              : Math.max(cfg.durationMs ?? 1600, 1200)
        : 0
      previewLockedUntilRef.current = now + lockDur
      applyState(state, now, true, state === 'rest' ? null : lockDur || null)

      if (state === 'volume') {
        petSound.playVoice(petRef.current.soundType)
      } else if (state === 'shake_gently') {
        petSound.playPurr()
        spawnHeart(posRef.current.x, posRef.current.y - 44)
      } else if (state === 'shake_hard') {
        screenWobbleRef.current = 1
        petSound.playDizzy()
      } else if (state === 'left_click' || state === 'right_click') {
        spawnDust(posRef.current.x + (state === 'left_click' ? -24 : 24), posRef.current.y + 42, 3)
        petSound.playTap('soft')
      } else if (state === 'middle_click') {
        petSound.playTap('bright')
      } else if (state === 'scroll') {
        // Trigger a silky full forward 360° spherical somersault when clicking Scroll tab
        rollAngleXRef.current = 0
        rollVelXRef.current = 0
        rollAngleYRef.current = 0
        rollVelYRef.current = 25.5
        scrollImpulseRef.current = 1.0
        lastScrollAtRef.current = now
        petSound.playTap('soft')
      } else {
        petSound.playTap('soft')
      }
    },
    [applyState, spawnDust, spawnHeart],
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
    const yarnFloor = clamp(vh * 0.62, bounds.minY + 80, bounds.maxY)
    yarnRef.current = {
      x: clamp(vw * 0.72, bounds.minX + 80, bounds.maxX - 40),
      y: yarnFloor,
      vx: 0,
      vy: -3,
      rot: 0,
      floorY: yarnFloor,
      grounded: false,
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

  // Initialize responsive positions inside safe drafting-mat area
  useEffect(() => {
    const init = () => {
      const vw = window.innerWidth
      const vh = window.innerHeight
      const bounds = getSafeArenaBounds(vw, vh)
      const startX = (bounds.minX + bounds.maxX) * 0.48
      const startY = (bounds.minY + bounds.maxY) * 0.48

      posRef.current = { x: startX, y: startY }
      targetRef.current = { x: startX, y: startY }
      pointerRef.current = { x: startX, y: startY, moved: false }

      const yarnFloor = clamp(vh * 0.62, bounds.minY + 80, bounds.maxY)
      yarnRef.current = {
        x: clamp(vw * 0.72, bounds.minX + 80, bounds.maxX - 36),
        y: yarnFloor,
        vx: 0,
        vy: 0,
        rot: 0,
        floorY: yarnFloor,
        grounded: true,
      }
      yarnTrailRef.current = { x: yarnRef.current.x + 52, y: yarnRef.current.y + 18 }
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
      const bounds = getSafeArenaBounds(vw, vh)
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

  // Pointer, wheel & shake listeners
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now()
      const vw = window.innerWidth
      const vh = window.innerHeight
      const bounds = getSafeArenaBounds(vw, vh)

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

      if (modalPausedRef.current) return

      const prev = pointerRef.current
      const dx = prev.moved ? e.clientX - prev.x : 0
      const dy = prev.moved ? e.clientY - prev.y : 0
      pointerRef.current = { x: e.clientX, y: e.clientY, moved: true }

      // Clamp target strictly to playable desk-mat zone so pet never blocks UI buttons!
      targetRef.current = {
        x: clamp(e.clientX, bounds.minX, bounds.maxX),
        y: clamp(e.clientY + 6, bounds.minY, bounds.maxY),
      }

      const dist = Math.hypot(dx, dy)
      if (dist > 1.5) lastActivityAtRef.current = now

      // Rolling 350ms delta ring buffer shake detector
      const buf = deltaBufferRef.current
      buf.push({ dx, dy, t: now })
      const cutoff = now - SHAKE_WINDOW_MS
      while (buf.length > 0 && buf[0].t < cutoff) buf.shift()

      if (buf.length >= 5) {
        let revX = 0
        let lastSignX = 0
        let sumSpeed = 0
        for (let i = 0; i < buf.length; i++) {
          const s = buf[i]
          sumSpeed += Math.hypot(s.dx, s.dy)
          if (Math.abs(s.dx) > 5) {
            const sign = Math.sign(s.dx)
            if (lastSignX !== 0 && sign !== lastSignX) revX++
            lastSignX = sign
          }
        }

        if (revX >= 4 && sumSpeed >= 520) {
          deltaBufferRef.current = []
          previewLockedUntilRef.current = 0
          if (applyState('shake_hard', now)) {
            screenWobbleRef.current = 1
            petSound.playDizzy()
          }
          return
        }

        if (revX >= 3 && sumSpeed >= 185 && stateRef.current !== 'shake_hard') {
          if (now >= previewLockedUntilRef.current || stateRef.current === 'move' || stateRef.current === 'rest') {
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
        if (stateRef.current === 'rest' && (now >= previewLockedUntilRef.current || dist > 18)) {
          previewLockedUntilRef.current = 0
          applyState('move', now)
        } else if (now >= previewLockedUntilRef.current && stateRef.current !== 'drag_yarn') {
          applyState('move', now)
        }
      }
    }

    const onPointerUp = () => {
      if (dragTargetRef.current === 'yarn') {
        dragTargetRef.current = null
        setDraggingTarget(null)
        // Stay neatly where the user dropped it (just a soft settle, not falling far away!)
        yarnRef.current.floorY = yarnRef.current.y
        yarnRef.current.vy = 0
        yarnRef.current.vx *= 0.25
        yarnRef.current.grounded = true
        previewLockedUntilRef.current = 0
        if (stateRef.current === 'drag_yarn') {
          applyState('move', performance.now(), true, null)
        }
      } else if (dragTargetRef.current === 'file') {
        dragTargetRef.current = null
        setDraggingTarget(null)
      }
    }

    const onWheel = (e: WheelEvent) => {
      if (modalPausedRef.current) return
      const now = performance.now()
      lastActivityAtRef.current = now
      lastScrollAtRef.current = now

      const effDx = e.shiftKey && Math.abs(e.deltaX) < 2 ? e.deltaY : e.deltaX
      const effDy = e.shiftKey && Math.abs(e.deltaX) < 2 ? 0 : e.deltaY

      // Dual-axis spherical scroll physics:
      // - X-axis scroll (deltaX / Shift+wheel): CW right (+deg) / CCW left (-deg) 2D wheel roll
      // - Y-axis scroll (deltaY): TRUE forward/backward 3D sphere tumble!
      //   * scroll down (deltaY > 0) rolls face DOWN over the front -> back fur rolls over TOP
      //   * scroll up   (deltaY < 0) rolls face UP over the top -> back fur rolls up from BOTTOM
      if (Math.abs(effDx) > 0.5) {
        rollVelXRef.current = clamp(rollVelXRef.current + effDx * 0.27, -36, 36)
        velRef.current.vx += clamp(effDx * 0.045, -5.5, 5.5)
      }
      if (Math.abs(effDy) > 0.5) {
        rollVelYRef.current = clamp(rollVelYRef.current + effDy * 0.25, -36, 36)
        velRef.current.vy += clamp(effDy * 0.025, -3.5, 3.5)
      }

      const mag = clamp(Math.hypot(effDx, effDy) / 85, 0.45, 1.6)
      scrollImpulseRef.current = Math.max(scrollImpulseRef.current, mag)

      if (stateRef.current === 'rest') previewLockedUntilRef.current = 0
      applyState('scroll', now, false, 860)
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
    }
  }, [applyState, spawnHeart])

  // Main 60 FPS RAF physics + native SVG rigging loop
  useEffect(() => {
    let rafId = 0
    let lastNow = performance.now()

    const tick = (now: number) => {
      const dt = Math.min(48, Math.max(4, now - lastNow))
      const dtScale = dt / 16.667
      lastNow = now

      const curState = stateRef.current
      const stateAge = Math.max(0, now - stateEnteredAtRef.current)

      // FSM timed exits & idle timeout -> Rest
      if (stateExpiresAtRef.current !== null && now >= stateExpiresAtRef.current) {
        // Hold `scroll` briefly until the tucked ball finishes easing upright onto its paws
        if (curState === 'scroll') {
          const snapX = Math.round(rollAngleXRef.current / 360) * 360
          const snapY = Math.round(rollAngleYRef.current / 360) * 360
          const stillSpinning =
            Math.abs(rollVelXRef.current) > 1.2 ||
            Math.abs(rollVelYRef.current) > 1.2 ||
            Math.abs(snapX - rollAngleXRef.current) > 6 ||
            Math.abs(snapY - rollAngleYRef.current) > 6
          if (stillSpinning && now - lastScrollAtRef.current < 1900) {
            stateExpiresAtRef.current = now + 80
          } else {
            rollAngleXRef.current = 0
            rollVelXRef.current = 0
            rollAngleYRef.current = 0
            rollVelYRef.current = 0
            squashRef.current = { sx: 1.09, sy: 0.91 }
            spawnDust(posRef.current.x, posRef.current.y + 42, 3, 0.85)
            const idle = now - lastActivityAtRef.current >= IDLE_REST_TIMEOUT_MS
            applyState(dragTargetRef.current === 'yarn' ? 'drag_yarn' : idle ? 'rest' : 'move', now, true, null)
          }
        } else {
          const idle = now - lastActivityAtRef.current >= IDLE_REST_TIMEOUT_MS
          const fallback: PetState =
            dragTargetRef.current === 'yarn' ? 'drag_yarn' : idle ? 'rest' : 'move'
          applyState(fallback, now, true, null)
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

      // ─── 1. Critically Damped Spring-Damper Following ───
      const pos = posRef.current
      const vel = velRef.current
      const activeTreat = treatRef.current

      // Dynamic yarn-chase goal: hug close to whichever side of the yarn the pet is approaching from
      // (matches the video where the cat circles, flips left/right, and bats the yarn right next to it!)
      let yarnGoalX = yarnRef.current.x + 48
      let yarnGoalY = yarnRef.current.y - 16
      if (dragTargetRef.current === 'yarn') {
        const dxToPet = pos.x - yarnRef.current.x
        const dyToPet = pos.y - yarnRef.current.y
        const sideSign = Math.abs(dxToPet) > 10 ? Math.sign(dxToPet) : facingRef.current ? -1 : 1
        yarnGoalX = yarnRef.current.x + sideSign * 54
        yarnGoalY = yarnRef.current.y - 14 + clamp(dyToPet * 0.12, -14, 14)
      }

      const goalX = activeTreat
        ? activeTreat.x
        : dragTargetRef.current === 'yarn'
          ? yarnGoalX
          : targetRef.current.x
      const goalY = activeTreat
        ? activeTreat.y - 12
        : dragTargetRef.current === 'yarn'
          ? yarnGoalY
          : targetRef.current.y

      if (pointerRef.current.moved || dragTargetRef.current === 'yarn' || activeTreat) {
        const stiffnessScale =
          activeTreat
            ? 1.35
            : curState === 'rest'
              ? 0.02
              : curState === 'drag_yarn'
                ? 1.18
                : curState === 'shake_hard'
                  ? 0.45
                  : 1.0
        const k = SPRING_STIFFNESS * stiffnessScale
        const d = Math.pow(SPRING_DAMPING, dtScale)

        const ax = (goalX - pos.x) * k * dtScale
        const ay = (goalY - pos.y) * k * dtScale
        vel.vx = (vel.vx + ax) * d
        vel.vy = (vel.vy + ay) * d
        pos.x += vel.vx * dtScale
        pos.y += vel.vy * dtScale
      }

      // Check treat arrival!
      if (activeTreat && Math.hypot(activeTreat.x - pos.x, activeTreat.y - 12 - pos.y) < 30) {
        treatRef.current = null
        setTreat(null)
        spawnHeart(pos.x, pos.y - 44)
        spawnDust(pos.x, pos.y + 38, 4, 1.1)
        applyState('volume', now, true, 1100)
        petSound.playVoice(petRef.current.soundType, 1.08)
      }

      const speed = Math.hypot(vel.vx, vel.vy)
      const accelY = vel.vy - prevVelRef.current.vy
      prevVelRef.current = { vx: vel.vx, vy: vel.vy }

      // Deadzone horizontal flip (during yarn drag, always face directly TOWARD the yarn ball!)
      if (curState === 'drag_yarn') {
        const wantRight = yarnRef.current.x > pos.x
        if (Math.abs(yarnRef.current.x - pos.x) > 8 && wantRight !== facingRef.current) {
          facingRef.current = wantRight
          setFacingLeft(wantRight)
        }
      } else if (curState !== 'shake_hard' && curState !== 'scroll' && Math.abs(vel.vx) > 1.35) {
        const wantRight = vel.vx > 0
        if (wantRight !== facingRef.current) {
          facingRef.current = wantRight
          setFacingLeft(wantRight)
        }
      }

      // Velocity-based tilt (±12deg)
      const targetTilt = curState === 'rest' ? 0 : clamp(vel.vx * 0.9, -12, 12)
      tiltRef.current += (targetTilt - tiltRef.current) * (1 - Math.pow(0.76, dtScale))

      // ─── 2. Vertical Hop + Squash-and-Stretch ───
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
          hopY = -arc * 36
          const stretch = Math.abs(Math.cos(((p - 0.16) / 0.62) * Math.PI))
          targetSx = 1 - stretch * 0.1
          targetSy = 1 + stretch * 0.12
        } else {
          const lp = Math.sin(((p - 0.78) / 0.22) * Math.PI)
          hopY = lp * 3
          targetSx = 1 + lp * 0.11
          targetSy = 1 - lp * 0.1
        }
      } else if (curState === 'scroll') {
        scrollImpulseRef.current *= Math.pow(0.92, dtScale)
        const spinSpeed = Math.hypot(rollVelXRef.current, rollVelYRef.current)
        hopY = -clamp(spinSpeed * 0.52, 2, 15)
        const pulse = Math.sin((rollAngleXRef.current + rollAngleYRef.current) * 0.035) * 0.045
        targetSx = 1 + pulse
        targetSy = 1 - pulse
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
      } else if (curState === 'move') {
        const bounce = Math.sin(gaitPhaseRef.current * 2) * clamp(speed * 0.55, 0, 4.2)
        hopY = -Math.abs(bounce)
        const stretch = clamp(Math.abs(accelY) * 0.014 + speed * 0.005, 0, 0.075)
        targetSx = 1 + stretch
        targetSy = 1 - stretch * 0.72
      } else if (curState === 'rest') {
        const breathe = Math.sin(now * 0.0024)
        targetSx = 1 + breathe * 0.032
        targetSy = 1 - breathe * 0.032
      }

      // Advance & damp dual-axis spherical scroll physics
      rollAngleXRef.current += rollVelXRef.current * dtScale
      rollVelXRef.current *= Math.pow(0.93, dtScale)
      rollAngleYRef.current += rollVelYRef.current * dtScale
      rollVelYRef.current *= Math.pow(0.93, dtScale)

      if (now - lastScrollAtRef.current > 240) {
        if (Math.abs(rollVelXRef.current) < 4.5) {
          const snapX = Math.round(rollAngleXRef.current / 360) * 360
          rollAngleXRef.current += (snapX - rollAngleXRef.current) * (1 - Math.pow(0.82, dtScale))
          if (Math.abs(snapX - rollAngleXRef.current) < 0.8 && Math.abs(rollVelXRef.current) < 0.35) {
            rollAngleXRef.current = 0
            rollVelXRef.current = 0
          }
        }
        if (Math.abs(rollVelYRef.current) < 4.5) {
          const snapY = Math.round(rollAngleYRef.current / 360) * 360
          rollAngleYRef.current += (snapY - rollAngleYRef.current) * (1 - Math.pow(0.82, dtScale))
          if (Math.abs(snapY - rollAngleYRef.current) < 0.8 && Math.abs(rollVelYRef.current) < 0.35) {
            rollAngleYRef.current = 0
            rollVelYRef.current = 0
          }
        }
      }

      // Elastic state-transition pop blend
      if (statePopRef.current > 0.01) {
        statePopRef.current *= Math.pow(0.76, dtScale)
        const popWave = Math.sin(statePopRef.current * Math.PI) * 0.065
        targetSx += popWave
        targetSy -= popWave * 0.8
      }

      // Leave soft fading paw prints while trotting across the desk mat
      if (curState === 'move' && speed > 2.4 && pointerRef.current.moved) {
        const stepDx = pos.x - lastPawPosRef.current.x
        const stepDy = pos.y - lastPawPosRef.current.y
        const moved = Math.hypot(stepDx, stepDy)
        pawStepDistRef.current += moved
        lastPawPosRef.current = { x: pos.x, y: pos.y }
        if (pawStepDistRef.current >= 36) {
          pawStepDistRef.current = 0
          pawSideRef.current *= -1
          const heading = Math.atan2(vel.vy, vel.vx)
          const offX = -Math.sin(heading) * 10 * pawSideRef.current
          const offY = Math.cos(heading) * 5 * pawSideRef.current
          spawnPawPrint(pos.x + offX, pos.y + 42 + offY, (heading * 180) / Math.PI + 90)
        }
      } else {
        lastPawPosRef.current = { x: pos.x, y: pos.y }
      }

      // Subtle yarn fuzz puffs while playfully batting the yarn ball
      if (curState === 'drag_yarn' && now - lastYarnDustAtRef.current > 180) {
        lastYarnDustAtRef.current = now
        spawnDust(yarnRef.current.x, yarnRef.current.y + 18, 1, 0.9)
      }

      hopOffsetRef.current += (hopY - hopOffsetRef.current) * 0.44
      squashRef.current.sx += (targetSx - squashRef.current.sx) * 0.28
      squashRef.current.sy += (targetSy - squashRef.current.sy) * 0.28

      if (petWrapperRef.current) {
        petWrapperRef.current.style.transform = `translate3d(${(pos.x - PET_SIZE / 2).toFixed(1)}px, ${(pos.y - PET_SIZE / 2).toFixed(1)}px, 0)`
      }
      if (petSpriteScaleRef.current) {
        const tilt = curState === 'scroll' ? 0 : tiltRef.current
        petSpriteScaleRef.current.style.transformOrigin = 'center 78%'
        petSpriteScaleRef.current.style.transform = `translate3d(0, ${hopOffsetRef.current.toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg) scale(${squashRef.current.sx.toFixed(3)}, ${squashRef.current.sy.toFixed(3)})`
      }

      // Drive spherical dual-axis scroll rig cleanly around (66, 76):
      // - X-axis rotates whole ball CW/CCW
      // - Y-axis cycles clipped face + fur-back band smoothly vertically over the sphere!
      if (curState === 'scroll') {
        rotateAround(rigRef.current.scrollBall, rollAngleXRef.current)
        const radY = (rollAngleYRef.current * Math.PI) / 180
        const sinY = Math.sin(radY)
        const cosY = Math.cos(radY)
        const faceOffsetY = sinY * 26
        const faceScaleY = Math.max(0.16, Math.abs(cosY))
        const faceOpacity = cosY > -0.18 ? clamp((cosY + 0.18) / 0.48, 0, 1) : 0
        if (rigRef.current.scrollFace) {
          rigRef.current.scrollFace.setAttribute(
            'transform',
            `translate(66 ${76 + faceOffsetY}) scale(1 ${faceScaleY.toFixed(3)}) translate(-66 -76)`,
          )
          rigRef.current.scrollFace.setAttribute('opacity', faceOpacity.toFixed(3))
        }
        if (rigRef.current.scrollEars) {
          // Smoothly tuck ears slightly into the silhouette as the back rolls over top
          const earOffsetY = sinY * 18
          const earScaleY = Math.max(0.25, Math.abs(cosY))
          const earOp = cosY > -0.25 ? clamp((cosY + 0.25) / 0.5, 0, 1) : 0
          rigRef.current.scrollEars.setAttribute(
            'transform',
            `translate(66 ${66 + earOffsetY}) scale(1 ${earScaleY.toFixed(3)}) translate(-66 -66)`,
          )
          rigRef.current.scrollEars.setAttribute('opacity', earOp.toFixed(3))
        }
        const backOffsetY = -sinY * 22
        const backOpacity = cosY < 0.18 ? clamp((0.18 - cosY) / 0.5, 0, 0.95) : 0
        if (rigRef.current.scrollBackBand) {
          rigRef.current.scrollBackBand.setAttribute(
            'transform',
            `translate(0 ${backOffsetY.toFixed(1)})`,
          )
          rigRef.current.scrollBackBand.setAttribute('opacity', backOpacity.toFixed(3))
        }
        if (rigRef.current.scrollSwoosh) {
          const spinMag = Math.hypot(rollVelXRef.current, rollVelYRef.current)
          const swooshOp = clamp(spinMag / 16, 0, 0.85)
          rigRef.current.scrollSwoosh.setAttribute('opacity', swooshOp.toFixed(3))
          rigRef.current.scrollSwoosh.setAttribute(
            'transform',
            `rotate(${(rollAngleXRef.current + rollAngleYRef.current * 0.6).toFixed(1)} 66 76)`,
          )
        }
      }
      if (shadowRef.current) {
        const hNorm = clamp(-hopOffsetRef.current / 38, 0, 1)
        const shScaleX =
          (curState === 'rest' ? 0 : 1 - hNorm * 0.34) *
          (curState === 'shake_hard' ? 1.2 : curState === 'scroll' ? 0.92 : 1)
        const shScaleY = curState === 'rest' ? 0 : 1 - hNorm * 0.25
        const shOpacity = curState === 'rest' ? 0 : 0.16 * (1 - hNorm * 0.56)
        shadowRef.current.style.transform = `translate3d(-50%, 0, 0) scale(${shScaleX.toFixed(3)}, ${shScaleY.toFixed(3)})`
        shadowRef.current.style.opacity = shOpacity.toFixed(3)
      }

      // ─── 3. Native SVG Multi-Part Rig Updates (ZERO origin drift!) ───
      const rig = rigRef.current
      const tailFreq =
        curState === 'rest'
          ? 0.0012
          : curState === 'drag_yarn' || curState === 'shake_gently' || curState === 'shake_hard'
            ? 0.015
            : curState === 'left_click' || curState === 'right_click' || curState === 'middle_click'
              ? 0.012
              : 0.0032 + clamp(speed * 0.0012, 0, 0.009)
      tailPhaseRef.current += dt * tailFreq
      const tailAmp = curState === 'rest' ? 2.5 : curState === 'drag_yarn' ? 16 : 10 + clamp(speed * 0.75, 0, 7)
      rotateAround(rig.tail, Math.sin(tailPhaseRef.current) * tailAmp)

      if (curState === 'move') {
        const gaitSpeed = speed > 0.6 ? 0.011 + clamp(speed * 0.0016, 0, 0.013) : 0.0025
        gaitPhaseRef.current += dt * gaitSpeed
        const swing = speed > 0.6 ? Math.sin(gaitPhaseRef.current) * clamp(9 + speed * 1.4, 8, 21) : Math.sin(gaitPhaseRef.current) * 1.5
        rotateAround(rig.frontPawL, swing)
        rotateAround(rig.frontPawR, -swing)
        rotateAround(rig.backPawL, -swing * 0.85)
        rotateAround(rig.backPawR, swing * 0.85)
      } else if (curState === 'left_click') {
        // Authentic ground tap: quick paw lift -> crisp slap down on mat -> soft bounce
        const p = clamp(stateAge / 340, 0, 1)
        const angle =
          p < 0.28
            ? 24 * Math.sin((p / 0.28) * (Math.PI / 2)) // lift front-left paw up
            : p < 0.52
              ? 24 - ((p - 0.28) / 0.24) * 30 // snappy slap straight onto floor!
              : -6 * (1 - (p - 0.52) / 0.48) // settle flat on desk mat
        if (p >= 0.48 && !pawTapDustSpawnedRef.current) {
          pawTapDustSpawnedRef.current = true
          spawnDust(pos.x - 24, pos.y + 42, 3, 0.9)
        }
        rotateAround(rig.frontPawL, angle)
        rotateAround(rig.frontPawR, 0)
      } else if (curState === 'right_click') {
        // Opposite front-right ground tap: quick paw lift -> crisp slap down -> soft bounce
        const p = clamp(stateAge / 340, 0, 1)
        const angle =
          p < 0.28
            ? -24 * Math.sin((p / 0.28) * (Math.PI / 2)) // lift front-right paw up
            : p < 0.52
              ? -24 + ((p - 0.28) / 0.24) * 30 // snappy slap straight onto floor!
              : 6 * (1 - (p - 0.52) / 0.48)
        if (p >= 0.48 && !pawTapDustSpawnedRef.current) {
          pawTapDustSpawnedRef.current = true
          spawnDust(pos.x + 24, pos.y + 42, 3, 0.9)
        }
        rotateAround(rig.frontPawR, angle)
        rotateAround(rig.frontPawL, 0)
      } else if (curState === 'drag_yarn') {
        // Energetic paw-batting right toward the yarn ball!
        const bat = Math.sin(now * 0.017) * 18
        rotateAround(rig.frontPawL, bat)
        rotateAround(rig.frontPawR, -bat)
        rotateAround(rig.backPawL, Math.sin(now * 0.012) * 6)
        rotateAround(rig.backPawR, -Math.sin(now * 0.012) * 6)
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

      // Eye / pupil tracking (native SVG translate)
      const lookX = activeTreat ? activeTreat.x : dragTargetRef.current === 'yarn' ? yarnRef.current.x : pointerRef.current.x
      const lookY = activeTreat ? activeTreat.y : dragTargetRef.current === 'yarn' ? yarnRef.current.y : pointerRef.current.y
      const rawDx = lookX - pos.x
      const rawDy = lookY - (pos.y - 16)
      const normDist = Math.max(1, Math.hypot(rawDx, rawDy))
      const signedDx = facingRef.current ? -rawDx : rawDx
      const px = clamp((signedDx / normDist) * 1.9, -1.9, 1.9)
      const py = clamp((rawDy / normDist) * 1.4, -1.4, 1.4)
      const pupilT = `translate(${px.toFixed(2)} ${py.toFixed(2)})`
      if (rig.leftPupil) rig.leftPupil.setAttribute('transform', pupilT)
      if (rig.rightPupil) rig.rightPupil.setAttribute('transform', pupilT)

      // Random natural blinking (3–6s) using native SVG scale around explicit pivot
      if (now >= nextBlinkAtRef.current && blinkStartAtRef.current === null) {
        blinkStartAtRef.current = now
      }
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

      // Random adorable ear twitches (3–6s) using native SVG rotation around explicit ear root
      if (now >= nextEarTwitchAtRef.current && twitchStartAtRef.current === null) {
        twitchStartAtRef.current = now
        twitchEarSideRef.current = Math.random() > 0.5 ? 'left' : 'right'
      }
      if (twitchStartAtRef.current !== null) {
        const tp = (now - twitchStartAtRef.current) / 230
        if (tp >= 1) {
          twitchStartAtRef.current = null
          nextEarTwitchAtRef.current = now + 3000 + Math.random() * 3000
          rotateAround(rig.leftEar, 0)
          rotateAround(rig.rightEar, 0)
        } else {
          const angle = Math.sin(tp * Math.PI * 2) * 12
          rotateAround(twitchEarSideRef.current === 'left' ? rig.leftEar : rig.rightEar, angle)
        }
      }

      // Subtle screen-space wobble on Shake Hard
      if (screenWobbleRef.current > 0.01) {
        screenWobbleRef.current *= Math.pow(0.87, dtScale)
        const wx = Math.sin(now * 0.055) * 4 * screenWobbleRef.current
        const wy = Math.cos(now * 0.048) * 2.5 * screenWobbleRef.current
        if (wobbleStageRef.current) {
          wobbleStageRef.current.style.transform = `translate3d(${wx.toFixed(2)}px, ${wy.toFixed(2)}px, 0)`
        }
      } else if (screenWobbleRef.current !== 0) {
        screenWobbleRef.current = 0
        if (wobbleStageRef.current) wobbleStageRef.current.style.transform = ''
      }

      // ─── 4. Yarn Ball Soft Drop + Rolling + Connected Bezier Tail ───
      const yarn = yarnRef.current
      if (dragTargetRef.current !== 'yarn' && !yarn.grounded) {
        yarn.vy += 0.65 * dtScale
        yarn.y += yarn.vy * dtScale
        yarn.x += yarn.vx * 0.35 * dtScale
        yarn.vx *= Math.pow(0.92, dtScale)
        yarn.rot += yarn.vx * 0.85 * dtScale

        if (yarn.y >= yarn.floorY) {
          yarn.y = yarn.floorY
          if (Math.abs(yarn.vy) > 2.2) {
            yarn.vy = -yarn.vy * 0.36
            spawnDust(yarn.x, yarn.y + 26, 2, 0.6)
          } else {
            yarn.vy = 0
            yarn.vx = 0
            yarn.grounded = true
          }
        }
      }

      if (yarnWrapperRef.current) {
        yarnWrapperRef.current.style.transform = `translate3d(${(yarn.x - 32).toFixed(1)}px, ${(yarn.y - 32).toFixed(1)}px, 0)`
      }
      rotateAround(yarnWheelRef.current, yarn.rot)

      // Always keep a cute SHORT wavy trailing yarn string attached to the yarn ball
      // (matching the reference video — no giant leash line across the screen!)
      const dragLagX = clamp(-yarn.vx * 2.2, -26, 26)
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
      const wave = Math.sin(now * 0.0045) * 4
      const dPath = `M ${sx0.toFixed(1)} ${sy0.toFixed(1)} C ${(mx - 6).toFixed(1)} ${(sy0 + 7 + wave).toFixed(1)}, ${(mx + 6).toFixed(1)} ${(ey - 6 - wave).toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`
      if (yarnStringRef.current) yarnStringRef.current.setAttribute('d', dPath)
      if (yarnStringOutlineRef.current) yarnStringOutlineRef.current.setAttribute('d', dPath)

      if (fileWrapperRef.current) {
        fileWrapperRef.current.style.transform = `translate3d(${fileRef.current.x.toFixed(1)}px, ${fileRef.current.y.toFixed(1)}px, 0)`
      }

      // ─── 5. Pooled Micro-Dust Particles ───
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
        const sc = 0.65 + norm * 1.1
        el.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) scale(${sc.toFixed(2)})`
        el.style.opacity = ((1 - norm) * 0.62).toFixed(3)
        el.style.width = `${pt.size}px`
        el.style.height = `${pt.size}px`
      }

      // ─── 6. Pooled Fading Paw Print Trail ───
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
        el.style.opacity = ((1 - norm) * 0.24).toFixed(3)
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [applyState, spawnDust, spawnHeart, spawnPawPrint])

  return {
    petState,
    facingLeft,
    animKey,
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
    previewState,
    triggerPetSwitchGreeting,
    tossTreat,
    resetProps,
    startDragYarn,
    startDragFile,
  }
}
