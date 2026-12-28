import type { PetConfig } from '../types/pet'
import { DIRECTION_YAW_MAP } from '../config/spriteClips'
import type { StudioClipId, StudioDirection } from '../config/spriteClips'

interface StudioPetFrameProps {
  pet: PetConfig
  clipId: StudioClipId
  /** Zero-based frame index inside clip [0, totalFrames - 1] */
  frame: number
  totalFrames: number
  direction: StudioDirection
  size?: number
  showBones?: boolean
  showShadow?: boolean
  showPedestal?: boolean
  accentColor?: string
  className?: string
}

interface Vec2 {
  x: number
  y: number
}

interface PoseParams {
  yawOffsetDeg: number
  hopY: number
  wholeRotDeg: number
  squashX: number
  squashY: number
  // Torso (center height above floor, half-length fwd, half-width side, height radius, pitch)
  torsoY: number
  torsoLen: number
  torsoWid: number
  torsoHt: number
  chestLift: number
  rumpLift: number
  // Head in (fwd, up) coordinates
  headFwd: number
  headUp: number
  headTilt: number
  earWiggleL: number
  earWiggleR: number
  // Tail sway & pitch
  tailLift: number
  tailSway: number
  tailCurve: number
  // Leg paw target positions in (fwd, up, side)
  pawFL: [number, number, number]
  pawFR: [number, number, number]
  pawBL: [number, number, number]
  pawBR: [number, number, number]
  hidePaws?: boolean
  // Face expression
  expression: 'normal' | 'blink' | 'happy' | 'sleep' | 'open' | 'dizzy'
  // Optional FX
  spinnerAngle?: number
  zzzPhase?: number
  heartsPhase?: number
  starsPhase?: number
  speechPop?: number
  sparklePhase?: number
  tapRippleL?: number
  tapRippleR?: number
  motionLines?: number
  swooshOpacity?: number
  showYarn?: number
}

const CX = 66
const FLOOR_Y = 108

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v))
}

function solvePose(clipId: StudioClipId, t: number): PoseParams {
  const twoPi = Math.PI * 2
  const base: PoseParams = {
    yawOffsetDeg: 0,
    hopY: 0,
    wholeRotDeg: 0,
    squashX: 1,
    squashY: 1,
    torsoY: 26,
    torsoLen: 18,
    torsoWid: 15,
    torsoHt: 14,
    chestLift: 0,
    rumpLift: 0,
    headFwd: 12,
    headUp: 48,
    headTilt: 0,
    earWiggleL: 0,
    earWiggleR: 0,
    tailLift: 24,
    tailSway: Math.sin(t * twoPi) * 6,
    tailCurve: 10,
    pawFL: [12, 2, -8],
    pawFR: [12, 2, 8],
    pawBL: [-13, 2, -8],
    pawBR: [-13, 2, 8],
    expression: 'normal',
  }

  // Natural blink window near end of calm loops
  const autoBlink = t > 0.72 && t < 0.79

  switch (clipId) {
    case 'idle': {
      const breathe = Math.sin(t * twoPi * 2)
      return {
        ...base,
        torsoY: 26 + breathe * 1.1,
        headUp: 48 + breathe * 1.4,
        tailSway: Math.sin(t * twoPi) * 9,
        earWiggleL: t > 0.25 && t < 0.34 ? Math.sin(((t - 0.25) / 0.09) * twoPi) * 10 : 0,
        expression: autoBlink ? 'blink' : 'normal',
      }
    }

    case 'walk': {
      const ph = t * twoPi * 2
      const stride = 11
      const lift = (p: number) => Math.max(0, Math.sin(p)) * 7
      return {
        ...base,
        torsoY: 26 + Math.abs(Math.sin(ph)) * 2.2,
        headUp: 48 + Math.sin(ph * 2) * 1.6,
        headFwd: 13.5,
        tailLift: 26,
        tailSway: Math.sin(ph) * 7,
        pawFL: [12 + Math.cos(ph) * stride, 2 + lift(ph), -8],
        pawFR: [12 + Math.cos(ph + Math.PI) * stride, 2 + lift(ph + Math.PI), 8],
        pawBL: [-13 + Math.cos(ph + Math.PI * 0.8) * stride * 0.9, 2 + lift(ph + Math.PI * 0.8), -8],
        pawBR: [-13 + Math.cos(ph + Math.PI * 1.8) * stride * 0.9, 2 + lift(ph + Math.PI * 1.8), 8],
        expression: autoBlink ? 'blink' : 'normal',
      }
    }

    case 'run': {
      const ph = t * twoPi * 2
      const wave = Math.sin(ph)
      const hop = Math.max(0, wave) * 10
      const stretch = Math.cos(ph) * 5
      return {
        ...base,
        hopY: -hop,
        torsoY: 27,
        torsoLen: 22 + Math.abs(stretch) * 0.5,
        chestLift: wave * 4,
        rumpLift: -wave * 4,
        headFwd: 17,
        headUp: 49 + wave * 2.5,
        headTilt: -8,
        tailLift: 16,
        tailSway: Math.sin(ph) * 5,
        tailCurve: 18,
        pawFL: [17 + Math.sin(ph) * 11, 4 + Math.max(0, Math.sin(ph)) * 8, -7],
        pawFR: [15 + Math.sin(ph + 0.5) * 11, 4 + Math.max(0, Math.sin(ph + 0.5)) * 8, 7],
        pawBL: [-18 - Math.sin(ph) * 12, 4 + Math.max(0, -Math.sin(ph)) * 9, -7],
        pawBR: [-16 - Math.sin(ph + 0.5) * 12, 4 + Math.max(0, -Math.sin(ph + 0.5)) * 9, 7],
        squashX: 1 + Math.max(0, wave) * 0.08,
        squashY: 1 - Math.max(0, wave) * 0.06,
      }
    }

    case 'sit': {
      const breathe = Math.sin(t * twoPi * 2)
      return {
        ...base,
        torsoY: 22 + breathe * 0.8,
        torsoLen: 12,
        torsoWid: 16,
        torsoHt: 20,
        chestLift: 6,
        rumpLift: -6,
        headFwd: 2,
        headUp: 52 + breathe * 1.1,
        tailLift: 10,
        tailCurve: 16,
        tailSway: Math.sin(t * twoPi) * 10,
        pawFL: [9, 2, -7.5],
        pawFR: [9, 2, 7.5],
        pawBL: [-4, 2, -12],
        pawBR: [-4, 2, 12],
        earWiggleR: t > 0.45 && t < 0.54 ? Math.sin(((t - 0.45) / 0.09) * twoPi) * 12 : 0,
        expression: autoBlink ? 'blink' : 'normal',
      }
    }

    case 'loading': {
      const breathe = Math.sin(t * twoPi * 2)
      return {
        ...base,
        torsoY: 22 + breathe * 0.6,
        torsoLen: 12,
        torsoWid: 16,
        torsoHt: 20,
        chestLift: 6,
        rumpLift: -6,
        headFwd: 2,
        headUp: 52 + breathe * 0.8,
        tailLift: 8,
        tailCurve: 16,
        tailSway: Math.sin(t * twoPi) * 5,
        pawFL: [9, 2, -7.5],
        pawFR: [9, 2, 7.5],
        pawBL: [-4, 2, -12],
        pawBR: [-4, 2, 12],
        spinnerAngle: t * 360 * 2,
        expression: autoBlink ? 'blink' : 'normal',
      }
    }

    case 'lie_down': {
      const breathe = Math.sin(t * twoPi * 2)
      return {
        ...base,
        torsoY: 14 + breathe * 0.7,
        torsoLen: 20,
        torsoWid: 18,
        torsoHt: 13,
        headFwd: 11,
        headUp: 28 + breathe * 0.9,
        tailLift: 6,
        tailCurve: 18,
        tailSway: Math.sin(t * twoPi) * 8,
        pawFL: [14, 2, -7],
        pawFR: [14, 2, 7],
        pawBL: [-12, 2, -11],
        pawBR: [-12, 2, 11],
        hidePaws: true,
        expression: autoBlink ? 'blink' : 'normal',
      }
    }

    case 'sleep': {
      const breathe = Math.sin(t * twoPi)
      return {
        ...base,
        torsoY: 14 + breathe * 1.1,
        torsoLen: 19,
        torsoWid: 20,
        torsoHt: 14,
        headFwd: 8,
        headUp: 24 + breathe * 1.2,
        headTilt: -6,
        tailLift: 4,
        tailCurve: 18,
        tailSway: Math.sin(t * twoPi) * 3,
        pawFL: [10, 2, -7],
        pawFR: [10, 2, 7],
        pawBL: [-10, 2, -11],
        pawBR: [-10, 2, 11],
        hidePaws: true,
        expression: 'sleep',
        zzzPhase: t,
        squashX: 1 + breathe * 0.03,
        squashY: 1 - breathe * 0.03,
      }
    }

    case 'wake_up': {
      // 0..0.28 sleep -> 0.28..0.48 blink awake -> 0.48..0.82 play-bow stretch -> 0.82..1 stand
      if (t < 0.28) {
        return {
          ...solvePose('sleep', t / 0.28),
          zzzPhase: t < 0.18 ? t / 0.18 : undefined,
        }
      }
      if (t < 0.48) {
        const k = (t - 0.28) / 0.2
        return {
          ...base,
          torsoY: 14 + k * 8,
          torsoLen: 20,
          torsoWid: 18 - k * 2,
          torsoHt: 13 + k,
          headFwd: 8 + k * 6,
          headUp: 24 + k * 14,
          tailLift: 6 + k * 14,
          hidePaws: k < 0.45,
          expression: k < 0.4 ? 'blink' : 'normal',
        }
      }
      if (t < 0.82) {
        const k = Math.sin(((t - 0.48) / 0.34) * Math.PI)
        return {
          ...base,
          torsoY: 23,
          torsoLen: 22 + k * 4,
          chestLift: -11 * k,
          rumpLift: 12 * k,
          headFwd: 15 + k * 3,
          headUp: 38 - k * 7,
          headTilt: -8 * k,
          tailLift: 22 + k * 14,
          pawFL: [22 + k * 5, 2, -8],
          pawFR: [22 + k * 5, 2, 8],
          pawBL: [-15, 2, -8],
          pawBR: [-15, 2, 8],
          expression: k > 0.35 ? 'happy' : 'normal',
        }
      }
      const k = (t - 0.82) / 0.18
      return {
        ...base,
        torsoY: 23 + k * 3,
        headUp: 42 + k * 6,
        squashX: 1 + Math.sin(k * Math.PI) * 0.06,
        squashY: 1 - Math.sin(k * Math.PI) * 0.05,
        expression: 'normal',
      }
    }

    case 'left_paw': {
      // Snappy wind-up -> ground slap down -> subtle ripple
      const lift = t < 0.3 ? Math.sin((t / 0.3) * (Math.PI / 2)) : t < 0.56 ? 1 - (t - 0.3) / 0.26 : 0
      const slap = t >= 0.5 && t <= 0.85 ? (t - 0.5) / 0.35 : 0
      return {
        ...base,
        torsoY: 22,
        torsoLen: 12,
        torsoWid: 16,
        torsoHt: 20,
        chestLift: 6 - (t > 0.45 && t < 0.68 ? 2 : 0),
        rumpLift: -6,
        headFwd: 3,
        headUp: 52,
        headTilt: -4,
        tailLift: 10,
        tailSway: Math.sin(t * twoPi) * 8,
        pawFL: [10 + lift * 9, 2 + lift * 16, -9],
        pawFR: [9, 2, 8],
        pawBL: [-4, 2, -12],
        pawBR: [-4, 2, 12],
        tapRippleL: slap > 0 ? slap : undefined,
      }
    }

    case 'right_paw': {
      const lift = t < 0.3 ? Math.sin((t / 0.3) * (Math.PI / 2)) : t < 0.56 ? 1 - (t - 0.3) / 0.26 : 0
      const slap = t >= 0.5 && t <= 0.85 ? (t - 0.5) / 0.35 : 0
      return {
        ...base,
        torsoY: 22,
        torsoLen: 12,
        torsoWid: 16,
        torsoHt: 20,
        chestLift: 6 - (t > 0.45 && t < 0.68 ? 2 : 0),
        rumpLift: -6,
        headFwd: 3,
        headUp: 52,
        headTilt: 4,
        tailLift: 10,
        tailSway: Math.sin(t * twoPi) * 8,
        pawFL: [9, 2, -8],
        pawFR: [10 + lift * 9, 2 + lift * 16, 9],
        pawBL: [-4, 2, -12],
        pawBR: [-4, 2, 12],
        tapRippleR: slap > 0 ? slap : undefined,
      }
    }

    case 'both_paws': {
      const hop = Math.sin(clamp((t - 0.14) / 0.68, 0, 1) * Math.PI)
      const raise = t < 0.15 ? 0 : Math.sin(clamp((t - 0.15) / 0.68, 0, 1) * Math.PI)
      return {
        ...base,
        hopY: -hop * 20,
        torsoY: 23,
        torsoLen: 13,
        torsoWid: 16,
        torsoHt: 20,
        chestLift: 6,
        rumpLift: -4,
        headFwd: 2,
        headUp: 54,
        tailLift: 14,
        pawFL: [10 + raise * 8, 2 + raise * 25, -13 - raise * 3],
        pawFR: [10 + raise * 8, 2 + raise * 25, 13 + raise * 3],
        pawBL: [-5, 2 + hop * 4, -9],
        pawBR: [-5, 2 + hop * 4, 9],
        squashX: t < 0.15 ? 1.1 : 1 - hop * 0.08,
        squashY: t < 0.15 ? 0.89 : 1 + hop * 0.12,
        expression: 'happy',
        sparklePhase: t,
      }
    }

    case 'spin_and_fall': {
      // 0..0.46 rapid dizzy spin -> 0.46..1 tumble upside down flailing paws with stars!
      if (t < 0.46) {
        const k = t / 0.46
        return {
          ...base,
          yawOffsetDeg: k * 720,
          hopY: -Math.sin(k * Math.PI) * 12,
          headTilt: Math.sin(k * twoPi * 3) * 10,
          expression: 'dizzy',
          starsPhase: t,
          swooshOpacity: Math.sin(k * Math.PI) * 0.85,
        }
      }
      const f = clamp((t - 0.46) / 0.18, 0, 1)
      const flail = Math.sin(t * twoPi * 8) * 6
      return {
        ...base,
        wholeRotDeg: 180 * f,
        hopY: -Math.sin(f * Math.PI) * 16 + 10 * f,
        torsoY: 22,
        headFwd: 13,
        headUp: 42,
        tailLift: 12,
        pawFL: [12 + flail, 2, -9],
        pawFR: [12 - flail, 2, 9],
        pawBL: [-12 - flail, 2, -9],
        pawBR: [-12 + flail, 2, 9],
        expression: 'dizzy',
        starsPhase: t,
      }
    }

    case 'purr_and_turn': {
      const sway = Math.sin(t * twoPi * 3)
      return {
        ...base,
        yawOffsetDeg: Math.sin(t * twoPi) * 42,
        torsoY: 23,
        torsoLen: 13,
        torsoWid: 16,
        torsoHt: 20,
        chestLift: 6,
        rumpLift: -6,
        headFwd: 3,
        headUp: 52,
        headTilt: sway * 8,
        tailLift: 16,
        tailSway: sway * 14,
        pawFL: [9, 2, -7.5],
        pawFR: [9, 2, 7.5],
        pawBL: [-4, 2, -12],
        pawBR: [-4, 2, 12],
        expression: 'happy',
        motionLines: 0.9,
        heartsPhase: t,
      }
    }

    case 'stretch': {
      const bow = Math.sin(t * Math.PI)
      return {
        ...base,
        torsoY: 24,
        torsoLen: 21 + bow * 5,
        chestLift: -11 * bow,
        rumpLift: 12 * bow,
        headFwd: 15 + bow * 3,
        headUp: 40 - bow * 9,
        headTilt: -8 * bow,
        tailLift: 24 + bow * 18,
        tailCurve: 10 - bow * 4,
        pawFL: [20 + bow * 7, 2, -8],
        pawFR: [20 + bow * 7, 2, 8],
        pawBL: [-15, 2, -8],
        pawBR: [-15, 2, 8],
        expression: bow > 0.4 ? 'happy' : 'normal',
      }
    }

    case 'meow': {
      const pop = t < 0.14 ? t / 0.14 : t > 0.85 ? (1 - t) / 0.15 : 1
      return {
        ...base,
        torsoY: 22,
        torsoLen: 12,
        torsoWid: 16,
        torsoHt: 20,
        chestLift: 6,
        rumpLift: -6,
        headFwd: 4,
        headUp: 53 + Math.sin(t * twoPi * 2) * 1.5,
        headTilt: -8 * pop,
        tailLift: 12,
        tailSway: Math.sin(t * twoPi * 2) * 10,
        pawFL: [9, 2, -7.5],
        pawFR: [9, 2, 7.5],
        pawBL: [-4, 2, -12],
        pawBR: [-4, 2, 12],
        expression: pop > 0.25 ? 'open' : 'normal',
        speechPop: pop,
      }
    }

    case 'roll': {
      // 0..0.68 rapid crouched OIIA cat-loaf horizontal spin (2 full turns!) -> 0.68..1 dizzy finale!
      if (t < 0.68) {
        const k = t / 0.68
        return {
          ...base,
          yawOffsetDeg: k * 720,
          hopY: -Math.abs(Math.sin(k * twoPi * 4)) * 4.5,
          torsoY: 16,
          torsoLen: 22,
          torsoWid: 19,
          torsoHt: 14,
          headFwd: 12,
          headUp: 30,
          headTilt: Math.sin(k * twoPi * 2) * 3,
          tailLift: 10,
          tailCurve: 18,
          tailSway: Math.sin(k * twoPi * 4) * 4,
          pawFL: [10, 2, -8],
          pawFR: [10, 2, 8],
          pawBL: [-10, 2, -10],
          pawBR: [-10, 2, 10],
          hidePaws: true,
          expression: 'normal',
          swooshOpacity: 0.85,
        }
      }
      const d = (t - 0.68) / 0.32
      return {
        ...base,
        yawOffsetDeg: 0,
        hopY: -Math.sin(clamp(d / 0.25, 0, 1) * Math.PI) * 5,
        torsoY: 16,
        torsoLen: 22,
        torsoWid: 19,
        torsoHt: 14,
        headFwd: 12,
        headUp: 30,
        headTilt: Math.sin(d * twoPi * 3) * 10 * (1 - d * 0.45),
        tailLift: 10,
        tailCurve: 18,
        tailSway: Math.sin(d * twoPi * 2) * 6,
        pawFL: [10, 2, -8],
        pawFR: [10, 2, 8],
        pawBL: [-10, 2, -10],
        pawBR: [-10, 2, 10],
        hidePaws: true,
        expression: 'dizzy',
        starsPhase: t,
      }
    }

    case 'drag_yarn': {
      const bat = Math.sin(t * twoPi * 2)
      return {
        ...base,
        torsoY: 22,
        torsoLen: 21,
        chestLift: -9,
        rumpLift: 9,
        headFwd: 15,
        headUp: 34,
        headTilt: -10,
        tailLift: 32,
        tailSway: bat * 11,
        pawFL: [22 + bat * 4, 2 + Math.max(0, bat) * 10, -8],
        pawFR: [22 - bat * 4, 2 + Math.max(0, -bat) * 10, 8],
        pawBL: [-14, 2, -8],
        pawBR: [-14, 2, 8],
        showYarn: t,
        sparklePhase: t,
      }
    }
  }
}

export function StudioPetFrame({
  pet,
  clipId,
  frame,
  totalFrames,
  direction,
  size = 240,
  showBones = false,
  showShadow = true,
  showPedestal = false,
  accentColor = '#F4C430',
  className = '',
}: StudioPetFrameProps) {
  const safeTotal = Math.max(1, totalFrames)
  const t = ((frame % safeTotal) + safeTotal) % safeTotal / safeTotal
  const pose = solvePose(clipId, t)

  const baseYaw = DIRECTION_YAW_MAP[direction]
  const yawDeg = baseYaw + pose.yawOffsetDeg
  const theta = (yawDeg * Math.PI) / 180
  const faceCos = Math.cos(theta)
  const faceSin = Math.sin(theta)
  const backCos = -faceCos

  // 2.5D cylindrical projection helper: (fwd, up, side) -> (svgX, svgY)
  const proj = (fwd: number, up: number, side = 0): Vec2 => ({
    x: CX + fwd * faceSin + side * faceCos,
    y: FLOOR_Y - up,
  })
  const depthOf = (fwd: number, side = 0) => fwd * faceCos - side * faceSin

  const p = pet.palette
  const isBlackCat = pet.id === 'black-cat'
  const isOrangeCat = pet.id === 'orange-cat'
  const isPug = pet.species === 'pug'
  const isDachshund = pet.species === 'dachshund'
  const isHamster = pet.species === 'hamster'
  const isRabbit = pet.species === 'rabbit'
  const isDogLike = pet.species === 'dog' || pet.species === 'retriever'

  // Anchor joints in 2.5D space (shared by BOTH the silhouette AND the neon skeleton overlay!)
  const pelvis = proj(-pose.torsoLen * 0.58, pose.torsoY + pose.rumpLift)
  const chest = proj(pose.torsoLen * 0.58, pose.torsoY + pose.chestLift)
  const midSpine = { x: (pelvis.x + chest.x) * 0.5, y: (pelvis.y + chest.y) * 0.5 - 2 }
  const headCenter = proj(pose.headFwd, pose.headUp)
  const neck: Vec2 = { x: (chest.x + headCenter.x) * 0.5, y: (chest.y + headCenter.y) * 0.5 + 3 }

  const earDistSide = isHamster ? 13 : isRabbit ? 8 : isDachshund || isDogLike ? 15 : 13
  const earTipHeight = isRabbit ? 26 : isHamster ? 12 : isDachshund ? -2 : 17
  const earLBase = proj(pose.headFwd, pose.headUp + 10, -earDistSide * 0.85)
  const earRBase = proj(pose.headFwd, pose.headUp + 10, earDistSide * 0.85)
  const earLTip = proj(pose.headFwd, pose.headUp + 10 + earTipHeight, -earDistSide * 1.15 - pose.earWiggleL * 0.15)
  const earRTip = proj(pose.headFwd, pose.headUp + 10 + earTipHeight, earDistSide * 1.15 + pose.earWiggleR * 0.15)

  const tailBase = proj(-pose.torsoLen * 0.85, pose.torsoY + pose.rumpLift + 2)
  const tailMid = proj(-pose.torsoLen - pose.tailCurve * 0.55, pose.torsoY + pose.rumpLift + pose.tailLift * 0.55, pose.tailSway * 0.55)
  const tailTip = proj(-pose.torsoLen - pose.tailCurve, pose.torsoY + pose.rumpLift + pose.tailLift, pose.tailSway)

  const shoulderL = proj(pose.torsoLen * 0.45, pose.torsoY + pose.chestLift - 4, -pose.torsoWid * 0.5)
  const shoulderR = proj(pose.torsoLen * 0.45, pose.torsoY + pose.chestLift - 4, pose.torsoWid * 0.5)
  const hipL = proj(-pose.torsoLen * 0.48, pose.torsoY + pose.rumpLift - 4, -pose.torsoWid * 0.5)
  const hipR = proj(-pose.torsoLen * 0.48, pose.torsoY + pose.rumpLift - 4, pose.torsoWid * 0.5)

  const pawFL = proj(...pose.pawFL)
  const pawFR = proj(...pose.pawFR)
  const pawBL = proj(...pose.pawBL)
  const pawBR = proj(...pose.pawBR)

  // Torso projected silhouette dimensions
  const torsoCx = (pelvis.x + chest.x) * 0.5
  const torsoCy = (pelvis.y + chest.y) * 0.5
  const torsoRx = Math.hypot(pose.torsoLen * faceSin, pose.torsoWid * faceCos) + (pose.hidePaws ? 10 : 8.5)
  const torsoPitchDeg = Math.atan2(chest.y - pelvis.y, chest.x - pelvis.x) * (180 / Math.PI)
  const headRx = isHamster ? 21 : 19.8
  const headRy = isHamster ? 17.5 : 17.2

  const renderEarShape = (basePt: Vec2, tipPt: Vec2, side: -1 | 1) => {
    if (pet.species === 'cat') {
      const mx = (basePt.x + tipPt.x) * 0.5
      const dirX = tipPt.x - basePt.x
      const perp = Math.abs(dirX) < 3 ? 6.2 : 5.6
      return (
        <path
          d={`M ${basePt.x - perp} ${basePt.y + 4.5} C ${basePt.x - perp * 1.05} ${basePt.y - 3} ${tipPt.x - 2} ${tipPt.y + 1.5} ${tipPt.x} ${tipPt.y} C ${tipPt.x + 2} ${tipPt.y + 1.5} ${basePt.x + perp * 1.05} ${basePt.y - 3} ${basePt.x + perp} ${basePt.y + 4.5} Z`}
          fill={p.earOuter}
          key={`e-${side}-${mx}`}
        />
      )
    }
    if (isRabbit) {
      const mx = (basePt.x + tipPt.x) * 0.5
      const my = (basePt.y + tipPt.y) * 0.5
      const rot = Math.atan2(tipPt.x - basePt.x, basePt.y - tipPt.y) * (180 / Math.PI)
      return <ellipse cx={mx} cy={my} rx="4.4" ry="13.5" transform={`rotate(${rot.toFixed(1)} ${mx} ${my})`} fill={p.earOuter} />
    }
    if (isHamster) {
      return <circle cx={basePt.x} cy={basePt.y - 3} r="5.8" fill={p.earOuter} />
    }
    if (isDachshund) {
      return (
        <path
          d={`M ${basePt.x} ${basePt.y - 2} C ${basePt.x + side * 8} ${basePt.y + 4} ${basePt.x + side * 8} ${basePt.y + 20} ${basePt.x + side * 2} ${basePt.y + 21} C ${basePt.x - side * 2} ${basePt.y + 21} ${basePt.x - side * 2} ${basePt.y + 8} ${basePt.x} ${basePt.y - 2} Z`}
          fill={p.earOuter}
        />
      )
    }
    if (isPug) {
      return <path d={`M ${basePt.x} ${basePt.y - 4} L ${basePt.x + side * 12} ${basePt.y + 4} L ${basePt.x + side * 5} ${basePt.y + 13} Z`} fill={p.earOuter} />
    }
    return <ellipse cx={basePt.x} cy={basePt.y + 9} rx="5.8" ry="11.5" transform={`rotate(${side * -14} ${basePt.x} ${basePt.y + 5})`} fill={p.earOuter} />
  }

  // Depth-sorted render items (tail, legs, torso)
  const limbItems = [
    {
      id: 'tail',
      depth: depthOf(-pose.torsoLen - 8, pose.tailSway),
      el: isRabbit ? (
        <circle cx={tailMid.x} cy={tailMid.y} r="8.5" fill={p.belly} />
      ) : isHamster ? (
        <circle cx={tailMid.x} cy={tailMid.y} r="4.8" fill={p.belly} />
      ) : isPug ? (
        <path
          d={`M ${tailBase.x} ${tailBase.y} Q ${tailMid.x} ${tailMid.y - 8} ${tailTip.x} ${tailTip.y} Q ${tailBase.x} ${tailBase.y - 4} ${tailBase.x + 2} ${tailBase.y - 6}`}
          fill="none"
          stroke={p.bodyDark}
          strokeWidth="6.4"
          strokeLinecap="round"
        />
      ) : (
        <path
          d={`M ${tailBase.x} ${tailBase.y} Q ${tailMid.x} ${tailMid.y} ${tailTip.x} ${tailTip.y}`}
          fill="none"
          stroke={p.bodyDark}
          strokeWidth="7.4"
          strokeLinecap="round"
        />
      ),
    },
    ...(pose.hidePaws
      ? []
      : [
          {
            id: 'pawBL',
            depth: depthOf(pose.pawBL[0], pose.pawBL[2]),
            el: <path d={`M ${hipL.x} ${hipL.y} L ${pawBL.x} ${pawBL.y}`} stroke={p.bodyDark} strokeWidth="9.2" strokeLinecap="round" />,
          },
          {
            id: 'pawBR',
            depth: depthOf(pose.pawBR[0], pose.pawBR[2]),
            el: <path d={`M ${hipR.x} ${hipR.y} L ${pawBR.x} ${pawBR.y}`} stroke={p.bodyDark} strokeWidth="9.2" strokeLinecap="round" />,
          },
          {
            id: 'pawFL',
            depth: depthOf(pose.pawFL[0], pose.pawFL[2]),
            el: (
              <g>
                <path d={`M ${shoulderL.x} ${shoulderL.y} L ${pawFL.x} ${pawFL.y}`} stroke={p.body} strokeWidth="9.4" strokeLinecap="round" />
                {isDachshund && <circle cx={pawFL.x} cy={pawFL.y} r="3.8" fill={p.accent} />}
              </g>
            ),
          },
          {
            id: 'pawFR',
            depth: depthOf(pose.pawFR[0], pose.pawFR[2]),
            el: (
              <g>
                <path d={`M ${shoulderR.x} ${shoulderR.y} L ${pawFR.x} ${pawFR.y}`} stroke={p.body} strokeWidth="9.4" strokeLinecap="round" />
                {isDachshund && <circle cx={pawFR.x} cy={pawFR.y} r="3.8" fill={p.accent} />}
              </g>
            ),
          },
        ]),
    {
      id: 'torso',
      depth: 0,
      el: (
        <g transform={`rotate(${(faceSin * torsoPitchDeg * 0.45).toFixed(2)} ${torsoCx} ${torsoCy})`}>
          <ellipse cx={torsoCx} cy={torsoCy} rx={torsoRx} ry={pose.torsoHt} fill={p.body} />
          {/* Belly / coat accents */}
          {backCos > 0.15 && isOrangeCat && (
            <g fill={p.accent} opacity={clamp(backCos * 1.4, 0, 0.85)}>
              <rect x={torsoCx - 11} y={torsoCy - 6} width="22" height="3.2" rx="1.6" />
              <rect x={torsoCx - 13} y={torsoCy + 1} width="26" height="3.4" rx="1.7" />
              <rect x={torsoCx - 9} y={torsoCy + 8} width="18" height="3" rx="1.5" />
            </g>
          )}
          {backCos > 0.15 && isHamster && (
            <rect x={torsoCx - 3} y={torsoCy - 12} width="6" height="22" rx="3" fill={p.bodyDark} opacity={0.72} />
          )}
          {backCos > 0.15 && isBlackCat && (
            <ellipse cx={torsoCx} cy={torsoCy + 1} rx="10" ry="7" fill="#1F1F1F" opacity={0.55} />
          )}
        </g>
      ),
    },
  ].sort((a, b) => a.depth - b.depth)

  // Face projection
  const faceAnchorX = headCenter.x + faceSin * 11
  const faceScaleX = Math.max(0.05, faceCos)
  const faceOpacity = faceCos > 0.05 ? clamp(faceCos * 2.2, 0, 1) : 0
  const eyeSpread = 7.4

  const renderFaceFeatures = () => (
    <g
      transform={`translate(${faceAnchorX.toFixed(2)} ${headCenter.y.toFixed(2)}) scale(${faceScaleX.toFixed(3)} 1)`}
      opacity={faceOpacity}
    >
      {isOrangeCat && (
        <g fill={p.accent} opacity={0.85}>
          <rect x="-1.4" y="-13.5" width="2.8" height="6" rx="1.4" />
          <rect x="-6.6" y="-12" width="2.3" height="5" rx="1.15" transform="rotate(-12 -6.6 -12)" />
          <rect x="4.3" y="-12" width="2.3" height="5" rx="1.15" transform="rotate(12 4.3 -12)" />
        </g>
      )}
      {isPug && <ellipse cx="0" cy="4.8" rx="9" ry="6.6" fill={p.accent} />}
      {isDachshund && (
        <g fill={p.accent}>
          <ellipse cx="-7" cy="-7.2" rx="2.5" ry="1.35" />
          <ellipse cx="7" cy="-7.2" rx="2.5" ry="1.35" />
        </g>
      )}
      {(isHamster || isRabbit || isOrangeCat) && (
        <g fill={isOrangeCat ? '#F7B2AC' : p.cheek} opacity={isOrangeCat ? 0.55 : 0.78}>
          <circle cx="-10.2" cy="3.2" r={isHamster ? 3.8 : 2.9} />
          <circle cx="10.2" cy="3.2" r={isHamster ? 3.8 : 2.9} />
        </g>
      )}

      {pose.expression === 'sleep' && (
        <g stroke={isBlackCat ? p.eye : '#222222'} strokeWidth="2.2" strokeLinecap="round" fill="none">
          <path d={`M ${-eyeSpread - 3.5} -0.5 Q ${-eyeSpread} 3 ${-eyeSpread + 3.5} -0.5`} />
          <path d={`M ${eyeSpread - 3.5} -0.5 Q ${eyeSpread} 3 ${eyeSpread + 3.5} -0.5`} />
        </g>
      )}
      {pose.expression === 'blink' && (
        <g stroke={isBlackCat ? p.eye : '#222222'} strokeWidth="2.1" strokeLinecap="round" fill="none">
          <path d={`M ${-eyeSpread - 4} 0 L ${-eyeSpread + 4} 0`} />
          <path d={`M ${eyeSpread - 4} 0 L ${eyeSpread + 4} 0`} />
        </g>
      )}
      {pose.expression === 'happy' && (
        <g stroke={isBlackCat ? p.eye : '#222222'} strokeWidth="2.3" strokeLinecap="round" fill="none">
          <path d={`M ${-eyeSpread - 3.5} 0.8 Q ${-eyeSpread} -3.8 ${-eyeSpread + 3.5} 0.8`} />
          <path d={`M ${eyeSpread - 3.5} 0.8 Q ${eyeSpread} -3.8 ${eyeSpread + 3.5} 0.8`} />
        </g>
      )}
      {pose.expression === 'dizzy' && (
        <g stroke={isBlackCat ? p.eye : '#222222'} strokeWidth="1.7" strokeLinecap="round" fill="none">
          <path d={`M ${-eyeSpread} -1 m -0.4 0 a 1.15 1.15 0 1 0 2.3 0 a 2.5 2.5 0 1 0 -5 0 a 3.9 3.9 0 1 0 7.8 0`} />
          <path d={`M ${eyeSpread} -1 m -0.4 0 a 1.15 1.15 0 1 0 2.3 0 a 2.5 2.5 0 1 0 -5 0 a 3.9 3.9 0 1 0 7.8 0`} />
        </g>
      )}
      {(pose.expression === 'normal' || pose.expression === 'open') && (
        isBlackCat ? (
          <>
            <ellipse cx={-eyeSpread} cy="-1" rx="5.4" ry="6.2" fill={p.eye} />
            <ellipse cx={eyeSpread} cy="-1" rx="5.4" ry="6.2" fill={p.eye} />
            <ellipse cx={-eyeSpread} cy="-1" rx="2.5" ry="4.1" fill={p.eyePupil} />
            <ellipse cx={eyeSpread} cy="-1" rx="2.5" ry="4.1" fill={p.eyePupil} />
            <circle cx={-eyeSpread - 1.3} cy="-3.2" r="1.2" fill="#FFFFFF" opacity={0.95} />
            <circle cx={-eyeSpread + 1.1} cy="1.2" r="0.6" fill="#FFFFFF" opacity={0.65} />
            <circle cx={eyeSpread - 1.3} cy="-3.2" r="1.2" fill="#FFFFFF" opacity={0.95} />
            <circle cx={eyeSpread + 1.1} cy="1.2" r="0.6" fill="#FFFFFF" opacity={0.65} />
          </>
        ) : (
          <>
            <circle cx={-eyeSpread} cy="-1" r={isPug ? 3.8 : 3.5} fill={p.eye} />
            <circle cx={eyeSpread} cy="-1" r={isPug ? 3.8 : 3.5} fill={p.eye} />
            <circle cx={-eyeSpread - 1.2} cy="-2.4" r="1.3" fill="#FFFFFF" opacity={0.96} />
            <circle cx={-eyeSpread + 0.9} cy="0.5" r="0.58" fill="#FFFFFF" opacity={0.62} />
            <circle cx={eyeSpread - 1.2} cy="-2.4" r="1.3" fill="#FFFFFF" opacity={0.96} />
            <circle cx={eyeSpread + 0.9} cy="0.5" r="0.58" fill="#FFFFFF" opacity={0.62} />
          </>
        )
      )}

      {!isBlackCat && (
        <g>
          <ellipse cx="0" cy="3.5" rx={isDogLike || isPug || isDachshund ? 3.1 : 2.2} ry={isDogLike || isPug || isDachshund ? 2.05 : 1.55} fill={p.nose} />
          <circle cx="-0.75" cy="2.8" r="0.6" fill="#FFFFFF" opacity={0.55} />
        </g>
      )}
      {pet.species === 'cat' && (
        <g stroke={isBlackCat ? '#383838' : '#FFFFFF'} strokeWidth="1.05" strokeLinecap="round" opacity={isBlackCat ? 0.55 : 0.65}>
          <line x1="-14" y1="1.8" x2="-21" y2="0.6" />
          <line x1="-13.6" y1="4.2" x2="-20.5" y2="5" />
          <line x1="14" y1="1.8" x2="21" y2="0.6" />
          <line x1="13.6" y1="4.2" x2="20.5" y2="5" />
        </g>
      )}
      {pose.expression === 'open' ? (
        <g>
          <ellipse cx="0" cy="7.2" rx="3.8" ry="4.2" fill={p.mouth} />
          <ellipse cx="0" cy="8.5" rx="2.3" ry="1.6" fill="#FFBAC3" opacity={0.82} />
        </g>
      ) : (
        !isBlackCat && <path d="M -3.2 5.8 Q 0 8.5 3.2 5.8" stroke={isPug ? '#1A1310' : '#4B3730'} strokeWidth="1.2" strokeLinecap="round" fill="none" />
      )}
    </g>
  )

  const renderBones = () => {
    if (!showBones) return null
    const line = (a: Vec2, b: Vec2, color: string) => (
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth="2" strokeLinecap="round" />
    )
    const dot = (pt: Vec2, color: string, r = 2.6) => (
      <g key={`${pt.x.toFixed(1)}-${pt.y.toFixed(1)}-${color}`}>
        <circle cx={pt.x} cy={pt.y} r={r} fill={color} stroke="#FFFFFF" strokeWidth="0.9" />
      </g>
    )
    return (
      <g opacity={0.96} pointerEvents="none">
        {/* Spine chain (cyan) */}
        {line(pelvis, midSpine, '#22D3EE')}
        {line(midSpine, chest, '#22D3EE')}
        {line(chest, neck, '#22D3EE')}
        {line(neck, headCenter, '#22D3EE')}
        {/* Ears (pink) */}
        {line(headCenter, earLBase, '#F472B6')}
        {line(earLBase, earLTip, '#F472B6')}
        {line(headCenter, earRBase, '#F472B6')}
        {line(earRBase, earRTip, '#F472B6')}
        {/* 2-bone tail (yellow) */}
        {line(tailBase, tailMid, '#FACC15')}
        {line(tailMid, tailTip, '#FACC15')}
        {/* Front legs (green) */}
        {line(chest, shoulderL, '#4ADE80')}
        {line(shoulderL, pawFL, '#4ADE80')}
        {line(chest, shoulderR, '#4ADE80')}
        {line(shoulderR, pawFR, '#4ADE80')}
        {/* Hind legs (violet) */}
        {line(pelvis, hipL, '#A78BFA')}
        {line(hipL, pawBL, '#A78BFA')}
        {line(pelvis, hipR, '#A78BFA')}
        {line(hipR, pawBR, '#A78BFA')}
        {/* Joint nodes */}
        {dot(pelvis, '#22D3EE', 2.8)}
        {dot(midSpine, '#22D3EE', 2.3)}
        {dot(chest, '#22D3EE', 2.8)}
        {dot(neck, '#22D3EE', 2.2)}
        {dot(headCenter, '#F472B6', 3.1)}
        {dot(earLTip, '#F472B6', 2)}
        {dot(earRTip, '#F472B6', 2)}
        {dot(tailBase, '#FACC15', 2.4)}
        {dot(tailMid, '#FACC15', 2.2)}
        {dot(tailTip, '#FACC15', 2)}
        {dot(pawFL, '#4ADE80', 2.3)}
        {dot(pawFR, '#4ADE80', 2.3)}
        {dot(pawBL, '#A78BFA', 2.3)}
        {dot(pawBR, '#A78BFA', 2.3)}
      </g>
    )
  }

  const renderStar = (cx: number, cy: number, s: number, fill: string) => (
    <path
      d={`M ${cx} ${cy - s} Q ${cx + s * 0.16} ${cy - s * 0.16} ${cx + s} ${cy} Q ${cx + s * 0.16} ${cy + s * 0.16} ${cx} ${cy + s} Q ${cx - s * 0.16} ${cy + s * 0.16} ${cx - s} ${cy} Q ${cx - s * 0.16} ${cy - s * 0.16} ${cx} ${cy - s} Z`}
      fill={fill}
    />
  )

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 132 132"
      className={`block select-none overflow-visible ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Optional radial dotted pedestal mat like the Studio video */}
      {showPedestal && (
        <g>
          <ellipse cx="66" cy="109" rx="50" ry="13" fill="#EAEAEA" opacity="0.65" />
          <ellipse cx="66" cy="109" rx="44" ry="10.5" fill="none" stroke="#F4C430" strokeWidth="1.2" strokeDasharray="2 7" opacity="0.7" />
          {[-34, -18, 18, 34].map((dx) => (
            <circle key={dx} cx={66 + dx} cy={112} r="1.4" fill="#D0D0D0" />
          ))}
        </g>
      )}

      {/* Grounded elliptical shadow */}
      {showShadow && (
        <ellipse
          cx={66}
          cy={109}
          rx={clamp((pose.torsoLen * Math.abs(faceSin) + pose.torsoWid * Math.abs(faceCos) + 12) * (1 - clamp(-pose.hopY / 45, 0, 0.35)), 16, 40)}
          ry={clamp(5.2 * (1 - clamp(-pose.hopY / 45, 0, 0.3)), 3, 6)}
          fill="rgba(17, 17, 17, 0.13)"
        />
      )}

      {/* Main articulated pet group */}
      <g
        transform={`translate(${CX} ${FLOOR_Y + pose.hopY}) rotate(${pose.wholeRotDeg.toFixed(1)}) scale(${pose.squashX.toFixed(3)} ${pose.squashY.toFixed(3)}) translate(${-CX} ${-FLOOR_Y})`}
      >
        {limbItems.map((it) => (
          <g key={it.id}>{it.el}</g>
        ))}

        {/* Head & ears */}
        <g transform={`rotate(${(pose.headTilt * (faceCos >= 0 ? 1 : -1)).toFixed(1)} ${headCenter.x} ${headCenter.y})`}>
          {renderEarShape(earLBase, earLTip, -1)}
          {renderEarShape(earRBase, earRTip, 1)}
          <ellipse cx={headCenter.x} cy={headCenter.y} rx={headRx} ry={headRy} fill={p.body} />
          <ellipse cx={headCenter.x - 3} cy={headCenter.y - 10} rx="9" ry="3.6" fill={isBlackCat ? '#343434' : '#FFFFFF'} opacity={isBlackCat ? 0.36 : 0.16} />
          {renderFaceFeatures()}

          {/* Forehead loading spinner */}
          {pose.spinnerAngle !== undefined && (
            <g transform={`translate(${headCenter.x} ${headCenter.y - 10}) rotate(${pose.spinnerAngle.toFixed(1)})`}>
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => (
                <circle
                  key={deg}
                  cx={Math.cos((deg * Math.PI) / 180) * 5.2}
                  cy={Math.sin((deg * Math.PI) / 180) * 5.2}
                  r={idx === 0 ? 1.5 : 1.05}
                  fill={isBlackCat ? '#FFFFFF' : '#111111'}
                  opacity={0.22 + (idx / 7) * 0.78}
                />
              ))}
            </g>
          )}
        </g>

        {/* Skeletal bones debug overlay */}
        {renderBones()}
      </g>

      {/* Studio FX overlays */}
      {pose.showYarn !== undefined && (
        <g transform={`translate(${98 + Math.sin(pose.showYarn * Math.PI * 2) * 3} 99)`}>
          <circle cx="0" cy="0" r="10.5" fill="#F4C430" />
          <path d="M -7 -4 C -2 -7 5 -5 8 1 M -8 3 C -2 7 6 5 8 -1" stroke="#C89212" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </g>
      )}

      {pose.tapRippleL !== undefined && (
        <ellipse
          cx={pawFL.x}
          cy={FLOOR_Y + 1}
          rx={6 + pose.tapRippleL * 14}
          ry={2.2 + pose.tapRippleL * 3.8}
          fill="none"
          stroke={accentColor}
          strokeWidth="1.8"
          opacity={clamp(1 - pose.tapRippleL, 0, 1)}
        />
      )}
      {pose.tapRippleR !== undefined && (
        <ellipse
          cx={pawFR.x}
          cy={FLOOR_Y + 1}
          rx={6 + pose.tapRippleR * 14}
          ry={2.2 + pose.tapRippleR * 3.8}
          fill="none"
          stroke={accentColor}
          strokeWidth="1.8"
          opacity={clamp(1 - pose.tapRippleR, 0, 1)}
        />
      )}

      {pose.swooshOpacity !== undefined && pose.swooshOpacity > 0.05 && (
        <g fill="none" strokeLinecap="round" opacity={pose.swooshOpacity}>
          <path d="M 22 92 C 20 103 42 108 66 108 C 90 108 112 103 110 92" stroke="#F4C430" strokeWidth="2.8" />
          <path d="M 30 80 C 42 74 90 74 102 80" stroke="#111111" strokeWidth="1.5" opacity="0.2" strokeDasharray="10 8" />
        </g>
      )}

      {pose.motionLines !== undefined && (
        <g stroke="#9E9E9E" strokeWidth="2" strokeLinecap="round" fill="none" opacity={pose.motionLines}>
          <path d="M 28 60 Q 23 68 28 76" />
          <path d="M 22 63 Q 18 68 22 73" />
          <path d="M 105 60 Q 110 68 105 76" />
          <path d="M 111 63 Q 115 68 111 73" />
        </g>
      )}

      {pose.heartsPhase !== undefined && (
        <g fill="#F4C430">
          {[0, 0.5].map((off, i) => {
            const p0 = (pose.heartsPhase! + off) % 1
            const hx = i === 0 ? 94 : 102
            const hy = 62 - p0 * 26
            const op = p0 < 0.2 ? p0 / 0.2 : 1 - (p0 - 0.2) / 0.8
            return (
              <path
                key={i}
                d={`M ${hx} ${hy + 3} c -4 -4 -7 -7 -4 -10 c 2 -1.5 4 0 4 1.5 c 0 -1.5 2 -3 4 -1.5 c 3 3 0 6 -4 10 z`}
                opacity={clamp(op, 0, 1)}
              />
            )
          })}
        </g>
      )}

      {pose.sparklePhase !== undefined && (
        <g>
          {renderStar(28, 48 - Math.sin(pose.sparklePhase * Math.PI * 2) * 3, 6.2, '#F4C430')}
          {renderStar(104, 46 + Math.sin(pose.sparklePhase * Math.PI * 2) * 3, 5.6, '#F5C842')}
        </g>
      )}

      {pose.starsPhase !== undefined && (
        <g>
          {[0, 1, 2].map((i) => {
            const a = pose.starsPhase! * Math.PI * 2 + (i * Math.PI * 2) / 3
            return <g key={i}>{renderStar(66 + Math.cos(a) * 24, 34 + Math.sin(a) * 6, 7 - i * 0.5, i === 1 ? '#F5C842' : '#F4C430')}</g>
          })}
        </g>
      )}

      {pose.zzzPhase !== undefined && (
        <g fill="#555555" fontWeight="700" fontFamily="Fredoka, sans-serif">
          {[
            { txt: 'z', sz: 13, x: 80, off: 0 },
            { txt: 'Z', sz: 16, x: 91, off: 0.33 },
            { txt: 'z', sz: 11.5, x: 101, off: 0.66 },
          ].map((z, idx) => {
            const zp = (pose.zzzPhase! + z.off) % 1
            const op = zp < 0.2 ? zp / 0.2 : 1 - (zp - 0.2) / 0.8
            return (
              <text key={idx} x={z.x + zp * 5} y={76 - zp * 28} fontSize={z.sz} opacity={clamp(op, 0, 1)}>
                {z.txt}
              </text>
            )
          })}
        </g>
      )}

      {pose.speechPop !== undefined && pose.speechPop > 0.05 && (
        <g transform={`translate(63 24) scale(${pose.speechPop.toFixed(2)}) translate(-63 -24)`}>
          <path
            d="M 30 9 H 96 C 103 9 108 14 108 21.5 C 108 29 103 34 96 34 H 67 L 60 42 L 56 34 H 30 C 23 34 18 29 18 21.5 C 18 14 23 9 30 9 Z"
            fill="#111111"
          />
          <text
            x="63"
            y="26.2"
            textAnchor="middle"
            fontSize={pet.soundText.length > 5 ? '11.2' : '13'}
            fontWeight="800"
            fill="#F5C842"
            fontFamily="Fredoka, sans-serif"
          >
            {pet.soundText}
          </text>
        </g>
      )}
    </svg>
  )
}
