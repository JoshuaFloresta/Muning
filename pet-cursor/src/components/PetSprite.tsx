import type { CSSProperties, MutableRefObject } from 'react'
import { STATE_MAP } from '../config/states'
import type { MovePose, PetConfig, PetRigRefs, PetState } from '../types/pet'

interface PetSpriteProps {
  pet: PetConfig
  state: PetState
  /** Sub-pose inside `move` state (idle / walk / trot / turn / leap) */
  movePose?: MovePose
  /** Stepped frame index (0..3) for snappy frame-by-frame 2D animation */
  frameIndex?: number
  size?: number
  facingLeft?: boolean
  showRestCushion?: boolean
  animKey?: number
  paused?: boolean
  rigRef?: MutableRefObject<PetRigRefs>
  proceduralRig?: boolean
  hideGroundShadow?: boolean
  /** Shows gentle upright spiral eyes & stars after finishing a scroll loaf spin */
  scrollDizzy?: boolean
  /** Optional accent color for tap ripples (tracks cursor/laser theme) */
  accentColor?: string
  className?: string
}

/**
 * Minimalist flat 2D cartoon pet silhouette renderer (NO harsh borders or white sticker outlines).
 * Features oversized expressive eyes (#F5C842 on Black Cat) that blink and glance toward
 * movement, tiny pointed ears, a curved tapering tail, frame-by-frame `Move` sub-poses
 * (idle, walk, trot, turn, leap), and a compact rounded ball `Scroll` silhouette.
 */
export function PetSprite({
  pet,
  state,
  movePose = 'walk',
  frameIndex = 0,
  size = 148,
  facingLeft = false,
  showRestCushion = true,
  animKey,
  paused = false,
  rigRef,
  proceduralRig = false,
  hideGroundShadow = false,
  scrollDizzy = false,
  accentColor = '#F4C430',
  className = '',
}: PetSpriteProps) {
  // Drop-in external PNG/WebP sprite sheet adapter
  if (pet.spriteSheet?.states[state]) {
    const sheet = pet.spriteSheet
    const map = sheet.states[state]!
    const fps = map.fps ?? STATE_MAP[state].sheetCoords.fps
    const scale = size / sheet.frameWidth
    const sheetW = sheet.columns * sheet.frameWidth * scale
    const sheetH = sheet.rows * sheet.frameHeight * scale
    const startX = -map.col * sheet.frameWidth * scale
    const posY = -map.row * sheet.frameHeight * scale
    const endX = startX - map.frames * sheet.frameWidth * scale

    const style: CSSProperties = {
      width: size,
      height: size,
      backgroundImage: `url(${sheet.src})`,
      backgroundSize: `${sheetW}px ${sheetH}px`,
      backgroundPosition: `${startX}px ${posY}px`,
      backgroundRepeat: 'no-repeat',
      imageRendering: sheet.pixelated ? 'pixelated' : 'auto',
      transform: facingLeft ? 'scaleX(-1)' : undefined,
      ['--sheet-end-x' as string]: `${endX}px`,
      animation:
        paused || map.frames <= 1
          ? undefined
          : `sheet-play ${map.frames / fps}s steps(${map.frames}) infinite`,
    }

    return <div className={`select-none ${className}`} style={style} />
  }

  const p = pet.palette
  const isBlackCat = pet.id === 'black-cat'
  const isOrangeCat = pet.id === 'orange-cat'
  const isPug = pet.species === 'pug'
  const isDachshund = pet.species === 'dachshund'
  const isHamster = pet.species === 'hamster'
  const isRabbit = pet.species === 'rabbit'
  const isDogLike = pet.species === 'dog' || pet.species === 'retriever'
  const pauseStyle: CSSProperties | undefined = paused ? { animationPlayState: 'paused' } : undefined

  const bindRig = <K extends keyof PetRigRefs>(key: K) =>
    rigRef
      ? (el: SVGGElement | null) => {
          rigRef.current[key] = el
        }
      : undefined

  // Discrete frame-by-frame gait offsets for snappy playful 2D animation
  const f = frameIndex % 4
  const stepLegA = movePose === 'idle' ? 0 : f === 0 ? -13 : f === 1 ? 0 : f === 2 ? 13 : 0
  const stepLegB = -stepLegA
  const bodyBob = movePose === 'idle' ? 0 : movePose === 'trot' ? (f % 2 === 1 ? -4.5 : 0.8) : f % 2 === 1 ? -2.2 : 0

  // Thumbnail CSS animation ONLY when active & not procedurally rigged
  const miniAnimClass =
    proceduralRig || paused
      ? undefined
      : state === 'move'
        ? 'anim-trot-mini'
        : state === 'middle_click'
          ? 'anim-hop-mini'
          : state === 'scroll'
            ? 'anim-scroll-roll-mini'
            : state === 'shake_gently'
              ? 'anim-wiggle-mini'
              : state === 'shake_hard'
                ? 'anim-dizzy-mini'
                : state === 'rest'
                  ? 'anim-breathe-mini'
                  : undefined

  const renderLeftEar = (cx: number, cy: number) => {
    switch (pet.species) {
      case 'cat':
        return (
          <g>
            {/* Plush rounded cat ear contour */}
            <path
              d={`M ${cx - 15} ${cy - 5} C ${cx - 17} ${cy - 14} ${cx - 16} ${cy - 22.5} ${cx - 13.5} ${cy - 23} C ${cx - 11} ${cy - 23.5} ${cx - 6} ${cy - 17} ${cx - 2.5} ${cy - 12.5} Z`}
              fill={p.earOuter}
            />
            {!isBlackCat && (
              <path
                d={`M ${cx - 12.8} ${cy - 8.5} C ${cx - 13.6} ${cy - 13.5} ${cx - 13.2} ${cy - 18.2} ${cx - 11.8} ${cy - 18.5} C ${cx - 10.4} ${cy - 18.7} ${cx - 7.5} ${cy - 14.5} ${cx - 5.2} ${cy - 11.5} Z`}
                fill={p.earInner}
              />
            )}
          </g>
        )
      case 'rabbit':
        return (
          <g>
            <ellipse cx={cx - 8} cy={cy - 24} rx="5.2" ry="15" transform={`rotate(-11 ${cx - 8} ${cy - 24})`} fill={p.earOuter} />
            <ellipse cx={cx - 8} cy={cy - 23} rx="2.4" ry="9.5" transform={`rotate(-11 ${cx - 8} ${cy - 23})`} fill={p.earInner} />
          </g>
        )
      case 'hamster':
        return (
          <g>
            <circle cx={cx - 13} cy={cy - 12} r="6.2" fill={p.earOuter} />
            <circle cx={cx - 13} cy={cy - 12} r="3.4" fill={p.earInner} />
          </g>
        )
      case 'dachshund':
        return <path d={`M ${cx - 12} ${cy - 9} C ${cx - 24} ${cy - 6} ${cx - 25} ${cy + 14} ${cx - 17} ${cy + 16} C ${cx - 13} ${cy + 16} ${cx - 12} ${cy + 4} ${cx - 11} ${cy - 4} Z`} fill={p.earOuter} />
      case 'pug':
        return <path d={`M ${cx - 8} ${cy - 14} L ${cx - 22} ${cy - 8} L ${cx - 16} ${cy + 3} Z`} fill={p.earOuter} />
      case 'dog':
      case 'retriever':
        return <ellipse cx={cx - 16} cy={cy} rx="6.4" ry="12.5" transform={`rotate(20 ${cx - 16} ${cy})`} fill={p.earOuter} />
    }
  }

  const renderRightEar = (cx: number, cy: number) => {
    switch (pet.species) {
      case 'cat':
        return (
          <g>
            {/* Plush rounded cat ear contour */}
            <path
              d={`M ${cx + 2.5} ${cy - 12.5} C ${cx + 6} ${cy - 17} ${cx + 11} ${cy - 23.5} ${cx + 13.5} ${cy - 23} C ${cx + 16} ${cy - 22.5} ${cx + 17} ${cy - 14} ${cx + 15} ${cy - 5} Z`}
              fill={p.earOuter}
            />
            {!isBlackCat && (
              <path
                d={`M ${cx + 5.2} ${cy - 11.5} C ${cx + 7.5} ${cy - 14.5} ${cx + 10.4} ${cy - 18.7} ${cx + 11.8} ${cy - 18.5} C ${cx + 13.2} ${cy - 18.2} ${cx + 13.6} ${cy - 13.5} ${cx + 12.8} ${cy - 8.5} Z`}
                fill={p.earInner}
              />
            )}
          </g>
        )
      case 'rabbit':
        return (
          <g>
            <ellipse cx={cx + 8} cy={cy - 25} rx="5.2" ry="15" transform={`rotate(10 ${cx + 8} ${cy - 25})`} fill={p.earOuter} />
            <ellipse cx={cx + 8} cy={cy - 24} rx="2.4" ry="9.5" transform={`rotate(10 ${cx + 8} ${cy - 24})`} fill={p.earInner} />
          </g>
        )
      case 'hamster':
        return (
          <g>
            <circle cx={cx + 13} cy={cy - 12} r="6.2" fill={p.earOuter} />
            <circle cx={cx + 13} cy={cy - 12} r="3.4" fill={p.earInner} />
          </g>
        )
      case 'dachshund':
        return <path d={`M ${cx + 12} ${cy - 9} C ${cx + 24} ${cy - 6} ${cx + 25} ${cy + 14} ${cx + 17} ${cy + 16} C ${cx + 13} ${cy + 16} ${cx + 12} ${cy + 4} ${cx + 11} ${cy - 4} Z`} fill={p.earOuter} />
      case 'pug':
        return <path d={`M ${cx + 8} ${cy - 14} L ${cx + 22} ${cy - 8} L ${cx + 16} ${cy + 3} Z`} fill={p.earOuter} />
      case 'dog':
      case 'retriever':
        return <ellipse cx={cx + 16} cy={cy} rx="6.4" ry="12.5" transform={`rotate(-20 ${cx + 16} ${cy})`} fill={p.earOuter} />
    }
  }

  /** Curved 2-bone tapering tail (`tail` base + lagged `tailTip` for whippy organic motion!) */
  const renderCurvedTail = (
    basePath: string,
    pivotX: number,
    pivotY: number,
    midX: number,
    midY: number,
    tipPath: string,
    tipX: number,
    tipY: number,
  ) => {
    if (isRabbit) {
      return (
        <g ref={bindRig('tail')} data-pivot={`${pivotX} ${pivotY}`}>
          <circle cx={pivotX} cy={pivotY} r="9" fill={p.belly} />
          <circle cx={pivotX - 2} cy={pivotY - 2} r="3.4" fill="#FFFFFF" opacity={0.45} />
        </g>
      )
    }
    if (isHamster) {
      return (
        <g ref={bindRig('tail')} data-pivot={`${pivotX} ${pivotY}`}>
          <circle cx={pivotX} cy={pivotY} r="5" fill={p.belly} />
        </g>
      )
    }
    return (
      <g ref={bindRig('tail')} data-pivot={`${pivotX} ${pivotY}`}>
        <path d={basePath} fill="none" stroke={p.bodyDark} strokeWidth="8.8" strokeLinecap="round" strokeLinejoin="round" />
        <g ref={bindRig('tailTip')} data-pivot={`${midX} ${midY}`}>
          <path d={tipPath} fill="none" stroke={p.bodyDark} strokeWidth="6.1" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={tipX} cy={tipY} r="3.1" fill={isOrangeCat ? p.belly : p.bodyDark} />
        </g>
      </g>
    )
  }

  const renderFace = (
    cx: number,
    cy: number,
    expression: 'normal' | 'happy' | 'sleep' | 'open' | 'dizzy' = 'normal',
    trackPupils = false,
    eyeSpread = 7.4,
  ) => {
    return (
      <g>
        {isOrangeCat && (
          <g fill={p.accent} opacity={0.85}>
            <rect x={cx - 1.4} y={cy - 13.5} width="2.8" height="6" rx="1.4" />
            <rect x={cx - 6.8} y={cy - 12} width="2.4" height="5" rx="1.2" transform={`rotate(-12 ${cx - 6.8} ${cy - 12})`} />
            <rect x={cx + 4.4} y={cy - 12} width="2.4" height="5" rx="1.2" transform={`rotate(12 ${cx + 4.4} ${cy - 12})`} />
          </g>
        )}
        {isDachshund && (
          <g fill={p.accent}>
            <ellipse cx={cx - 7} cy={cy - 7.5} rx="2.5" ry="1.35" />
            <ellipse cx={cx + 7} cy={cy - 7.5} rx="2.5" ry="1.35" />
          </g>
        )}
        {isPug && (
          <>
            <path d={`M ${cx - 6} ${cy - 10} Q ${cx} ${cy - 12} ${cx + 6} ${cy - 10}`} stroke={p.bodyDark} strokeWidth="1.2" fill="none" strokeLinecap="round" />
            <ellipse cx={cx} cy={cy + 4.8} rx="9.2" ry="7" fill={p.accent} />
          </>
        )}
        {(isDogLike || isDachshund) && <ellipse cx={cx} cy={cy + 5} rx="7.5" ry="5.3" fill={p.belly} />}
        {isOrangeCat && <ellipse cx={cx} cy={cy + 5.5} rx="7" ry="4.4" fill={p.belly} opacity={0.92} />}
        {isHamster && (
          <>
            <ellipse cx={cx} cy={cy + 5.5} rx="12.5" ry="7.4" fill={p.belly} />
            <circle cx={cx - 10.6} cy={cy + 2.5} r="4.1" fill={p.cheek} opacity={0.8} />
            <circle cx={cx + 10.6} cy={cy + 2.5} r="4.1" fill={p.cheek} opacity={0.8} />
          </>
        )}
        {isRabbit && (
          <>
            <circle cx={cx - 9} cy={cy + 3.5} r="3" fill={p.cheek} opacity={0.76} />
            <circle cx={cx + 9} cy={cy + 3.5} r="3" fill={p.cheek} opacity={0.76} />
          </>
        )}

        {expression === 'sleep' && (
          <g stroke={isBlackCat ? p.eye : '#222222'} strokeWidth="2.2" strokeLinecap="round" fill="none">
            <path d={`M ${cx - eyeSpread - 3.5} ${cy - 0.5} Q ${cx - eyeSpread} ${cy + 3} ${cx - eyeSpread + 3.5} ${cy - 0.5}`} />
            <path d={`M ${cx + eyeSpread - 3.5} ${cy - 0.5} Q ${cx + eyeSpread} ${cy + 3} ${cx + eyeSpread + 3.5} ${cy - 0.5}`} />
          </g>
        )}

        {expression === 'happy' && (
          <g stroke={isBlackCat ? p.eye : '#222222'} strokeWidth="2.3" strokeLinecap="round" fill="none">
            <path d={`M ${cx - eyeSpread - 3.5} ${cy + 0.8} Q ${cx - eyeSpread} ${cy - 3.8} ${cx - eyeSpread + 3.5} ${cy + 0.8}`} />
            <path d={`M ${cx + eyeSpread - 3.5} ${cy + 0.8} Q ${cx + eyeSpread} ${cy - 3.8} ${cx + eyeSpread + 3.5} ${cy + 0.8}`} />
          </g>
        )}

        {expression === 'dizzy' && (
          <g stroke={isBlackCat ? p.eye : '#222222'} strokeWidth="1.7" strokeLinecap="round" fill="none">
            <g transform={`translate(${cx - eyeSpread} ${cy - 1})`}>
              <g>
                {!paused && <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1.0s" repeatCount="indefinite" />}
                <path d="M 0 0 m -0.4 0 a 1.15 1.15 0 1 0 2.3 0 a 2.5 2.5 0 1 0 -5 0 a 3.9 3.9 0 1 0 7.8 0" />
              </g>
            </g>
            <g transform={`translate(${cx + eyeSpread} ${cy - 1})`}>
              <g>
                {!paused && <animateTransform attributeName="transform" type="rotate" from="360" to="0" dur="1.0s" repeatCount="indefinite" />}
                <path d="M 0 0 m -0.4 0 a 1.15 1.15 0 1 0 2.3 0 a 2.5 2.5 0 1 0 -5 0 a 3.9 3.9 0 1 0 7.8 0" />
              </g>
            </g>
          </g>
        )}

        {(expression === 'normal' || expression === 'open') && (
          <g>
            {isBlackCat ? (
              <>
                {/* Oversized soulful #F5C842 yellow eyes with glossy kawaii catchlight! */}
                <ellipse cx={cx - eyeSpread} cy={cy - 1} rx="5.5" ry="6.6" fill={p.eye} />
                <ellipse cx={cx + eyeSpread} cy={cy - 1} rx="5.5" ry="6.6" fill={p.eye} />
                <g ref={trackPupils ? bindRig('leftPupil') : undefined}>
                  <ellipse cx={cx - eyeSpread} cy={cy - 1} rx="2.5" ry="4.3" fill={p.eyePupil} />
                  <circle cx={cx - eyeSpread - 1.3} cy={cy - 3.3} r="1.25" fill="#FFFFFF" opacity={0.95} />
                  <circle cx={cx - eyeSpread + 1.1} cy={cy + 1.2} r="0.65" fill="#FFFFFF" opacity={0.65} />
                </g>
                <g ref={trackPupils ? bindRig('rightPupil') : undefined}>
                  <ellipse cx={cx + eyeSpread} cy={cy - 1} rx="2.5" ry="4.3" fill={p.eyePupil} />
                  <circle cx={cx + eyeSpread - 1.3} cy={cy - 3.3} r="1.25" fill="#FFFFFF" opacity={0.95} />
                  <circle cx={cx + eyeSpread + 1.1} cy={cy + 1.2} r="0.65" fill="#FFFFFF" opacity={0.65} />
                </g>
              </>
            ) : (
              <>
                <g ref={trackPupils ? bindRig('leftPupil') : undefined}>
                  <circle cx={cx - eyeSpread} cy={cy - 1.2} r={isPug ? 3.9 : 3.5} fill={p.eye} />
                  <circle cx={cx - eyeSpread - 1.2} cy={cy - 2.5} r="1.35" fill="#FFFFFF" opacity={0.96} />
                  <circle cx={cx - eyeSpread + 0.9} cy={cy + 0.4} r="0.6" fill="#FFFFFF" opacity={0.6} />
                </g>
                <g ref={trackPupils ? bindRig('rightPupil') : undefined}>
                  <circle cx={cx + eyeSpread} cy={cy - 1.2} r={isPug ? 3.9 : 3.5} fill={p.eye} />
                  <circle cx={cx + eyeSpread - 1.2} cy={cy - 2.5} r="1.35" fill="#FFFFFF" opacity={0.96} />
                  <circle cx={cx + eyeSpread + 0.9} cy={cy + 0.4} r="0.6" fill="#FFFFFF" opacity={0.6} />
                </g>
              </>
            )}

            {/* Smooth blinking eyelids */}
            {trackPupils && (
              <g
                ref={bindRig('eyelids')}
                data-pivot={`${cx} ${cy - 8}`}
                transform={`translate(${cx} ${cy - 8}) scale(1 0) translate(${-cx} ${-(cy - 8)})`}
              >
                <ellipse cx={cx - eyeSpread} cy={cy - 1} rx="5.6" ry="6.8" fill={p.body} />
                <ellipse cx={cx + eyeSpread} cy={cy - 1} rx="5.6" ry="6.8" fill={p.body} />
                <path d={`M ${cx - eyeSpread - 4} ${cy} Q ${cx - eyeSpread} ${cy + 2.4} ${cx - eyeSpread + 4} ${cy}`} stroke={isBlackCat ? p.eye : '#222222'} strokeWidth="1.6" fill="none" strokeLinecap="round" />
                <path d={`M ${cx + eyeSpread - 4} ${cy} Q ${cx + eyeSpread} ${cy + 2.4} ${cx + eyeSpread + 4} ${cy}`} stroke={isBlackCat ? p.eye : '#222222'} strokeWidth="1.6" fill="none" strokeLinecap="round" />
              </g>
            )}
          </g>
        )}

        {isOrangeCat && (
          <>
            <circle cx={cx - 10.5} cy={cy + 3.2} r="3.2" fill="#F7B2AC" opacity={0.55} />
            <circle cx={cx + 10.5} cy={cy + 3.2} r="3.2" fill="#F7B2AC" opacity={0.55} />
          </>
        )}
        {!isBlackCat && (
          <g>
            <ellipse cx={cx} cy={cy + 3.4} rx={isDogLike || isPug || isDachshund ? 3.2 : 2.3} ry={isDogLike || isPug || isDachshund ? 2.15 : 1.65} fill={p.nose} />
            <circle cx={cx - 0.8} cy={cy + 2.7} r="0.65" fill="#FFFFFF" opacity={0.55} />
          </g>
        )}

        {/* Delicate minimalist whiskers on cats */}
        {pet.species === 'cat' && (
          <g stroke={isBlackCat ? '#383838' : '#FFFFFF'} strokeWidth="1.05" strokeLinecap="round" opacity={isBlackCat ? 0.55 : 0.65}>
            <line x1={cx - 14.5} y1={cy + 1.8} x2={cx - 21.5} y2={cy + 0.6} />
            <line x1={cx - 14.2} y1={cy + 4.2} x2={cx - 21} y2={cy + 5.1} />
            <line x1={cx + 14.5} y1={cy + 1.8} x2={cx + 21.5} y2={cy + 0.6} />
            <line x1={cx + 14.2} y1={cy + 4.2} x2={cx + 21} y2={cy + 5.1} />
          </g>
        )}

        {expression === 'open' ? (
          <g>
            <ellipse cx={cx} cy={cy + 7.2} rx="3.9" ry="4.4" fill={p.mouth} />
            <ellipse cx={cx} cy={cy + 8.6} rx="2.4" ry="1.8" fill="#FFBAC3" opacity={0.8} />
          </g>
        ) : (
          !isBlackCat && (
            <path d={`M ${cx - 3.3} ${cy + 5.7} Q ${cx} ${cy + 8.6} ${cx + 3.3} ${cy + 5.7}`} stroke={isPug ? '#1A1310' : '#4B3730'} strokeWidth="1.25" strokeLinecap="round" fill="none" />
          )
        )}
      </g>
    )
  }

  const renderHead = (
    cx: number,
    cy: number,
    expression: 'normal' | 'happy' | 'sleep' | 'open' | 'dizzy' = 'normal',
    tilt = 0,
    trackPupils = false,
    eyeSpread = 7.4,
  ) => (
    <g ref={bindRig('neckHead')} data-pivot={`${cx} ${cy + 13}`}>
      <g transform={tilt ? `rotate(${tilt} ${cx} ${cy})` : undefined}>
        <g ref={bindRig('leftEar')} data-pivot={`${cx - 10} ${cy - 8}`}>
          {renderLeftEar(cx, cy)}
        </g>
        <g ref={bindRig('rightEar')} data-pivot={`${cx + 10} ${cy - 8}`}>
          {renderRightEar(cx, cy)}
        </g>
        {/* Baby-schema slightly plumper rounded kawaii head + subtle plush crown sheen */}
        <ellipse cx={cx} cy={cy} rx="20.6" ry="17.8" fill={p.body} />
        <ellipse cx={cx - 3.5} cy={cy - 10.5} rx="9.5" ry="4" fill={isBlackCat ? '#343434' : '#FFFFFF'} opacity={isBlackCat ? 0.36 : 0.16} />
        {renderFace(cx, cy, expression, trackPupils, eyeSpread)}
      </g>
    </g>
  )

  const renderCoatAccent = (cx: number, cy: number, rx: number, ry: number) => {
    if (isOrangeCat) {
      return (
        <g fill={p.accent} opacity={0.72}>
          <ellipse cx={cx - 4} cy={cy - ry * 0.3} rx="6" ry="2.2" />
          <ellipse cx={cx + 3} cy={cy + ry * 0.1} rx="5" ry="2" />
        </g>
      )
    }
    if (isHamster || isRabbit) return <ellipse cx={cx - 2} cy={cy + 3} rx={rx * 0.68} ry={ry * 0.68} fill={p.belly} />
    if (isDachshund) return <ellipse cx={cx - 8} cy={cy + 2} rx="6.5" ry="9" fill={p.belly} />
    if (isDogLike) return <ellipse cx={cx - 8} cy={cy + 1} rx="7.5" ry="10" fill={p.belly} opacity={0.85} />
    return null
  }

  /** Renders all crisp 2D poses inside `move` with full skeletal bone hierarchy! */
  const renderMovePose = () => {
    if (movePose === 'idle') {
      return (
        <g ref={bindRig('spine')} data-pivot="66 96">
          {renderCurvedTail('M 84 96 C 95 97 102 91 103 82', 84, 96, 103, 82, 'M 103 82 C 104 75 101 70 98 66', 98, 66)}
          <path d="M 48 104 C 46 80 54 67 66 67 C 78 67 86 80 86 104 C 86 108 48 108 48 104 Z" fill={p.body} />
          {renderCoatAccent(67, 89, 17, 15)}
          <ellipse cx="58" cy="105" rx="6.8" ry="4" fill={isDachshund ? p.accent : p.body} />
          <ellipse cx="75" cy="105" rx="6.8" ry="4" fill={isDachshund ? p.accent : p.body} />
          {renderHead(66, 55, 'normal', 0, true, 7.8)}
        </g>
      )
    }

    if (movePose === 'turn') {
      return (
        <g ref={bindRig('spine')} data-pivot="66 92">
          {renderCurvedTail('M 82 92 C 94 94 102 86 102 74', 82, 92, 102, 74, 'M 102 74 C 102 65 99 59 95 55', 95, 55)}
          <ellipse cx="66" cy="84" rx="22.5" ry="19" fill={p.body} />
          {renderCoatAccent(66, 86, 18, 15)}
          <path d="M 55 95 L 54 107" stroke={p.bodyDark} strokeWidth="9.2" strokeLinecap="round" />
          <path d="M 76 95 L 77 107" stroke={p.body} strokeWidth="9.2" strokeLinecap="round" />
          {renderHead(66, 55, 'normal', -4, true, 7.4)}
        </g>
      )
    }

    if (movePose === 'back') {
      const hindBob = proceduralRig ? 0 : f % 2 === 1 ? -2.8 : 0.6
      return (
        <g ref={bindRig('spine')} data-pivot="66 90" transform={`translate(0 ${hindBob})`}>
          <g ref={bindRig('backPawL')} data-pivot="55 88">
            <path d="M 55 88 L 53 108" stroke={p.bodyDark} strokeWidth="9.6" strokeLinecap="round" />
            {isDachshund && <circle cx="53" cy="108" r="3.8" fill={p.accent} />}
          </g>
          <g ref={bindRig('backPawR')} data-pivot="77 88">
            <path d="M 77 88 L 79 108" stroke={p.bodyDark} strokeWidth="9.6" strokeLinecap="round" />
            {isDachshund && <circle cx="79" cy="108" r="3.8" fill={p.accent} />}
          </g>

          <ellipse cx="66" cy="84" rx={isHamster ? 25 : 22.5} ry="18.5" fill={p.body} />
          {isOrangeCat && (
            <g fill={p.accent} opacity={0.85}>
              <rect x="57" y="72" width="18" height="3.4" rx="1.7" />
              <rect x="54" y="79" width="24" height="3.6" rx="1.8" />
              <rect x="58" y="86" width="16" height="3.2" rx="1.6" />
            </g>
          )}
          {isHamster && <rect x="63" y="66" width="6" height="28" rx="3" fill={p.bodyDark} opacity={0.7} />}
          {isBlackCat && <ellipse cx="66" cy="79" rx="11" ry="8" fill="#1E1E1E" opacity={0.5} />}

          <g ref={bindRig('neckHead')} data-pivot="66 68">
            <g ref={bindRig('leftEar')} data-pivot="56 48">{renderLeftEar(66, 55)}</g>
            <g ref={bindRig('rightEar')} data-pivot="76 48">{renderRightEar(66, 55)}</g>
            <ellipse cx="66" cy="55" rx="20.2" ry="17.2" fill={p.body} />
            {isOrangeCat && (
              <g fill={p.accent} opacity={0.75}>
                <rect x="64.5" y="41" width="3" height="8" rx="1.5" />
                <rect x="59" y="43" width="2.4" height="6" rx="1.2" transform="rotate(-12 59 43)" />
                <rect x="70.6" y="43" width="2.4" height="6" rx="1.2" transform="rotate(12 70.6 43)" />
              </g>
            )}
          </g>

          {isRabbit ? (
            <g ref={bindRig('tail')} data-pivot="66 90">
              <circle cx="66" cy="90" r="9.5" fill={p.belly} />
            </g>
          ) : isHamster ? (
            <g ref={bindRig('tail')} data-pivot="66 92">
              <circle cx="66" cy="92" r="5" fill={p.belly} />
            </g>
          ) : (
            <g ref={bindRig('tail')} data-pivot="66 92">
              <path d={isPug ? 'M 66 92 C 56 88 57 74 68 74 C 76 74 75 86 67 86' : 'M 66 92 C 66 80 68 72 68 64'} fill="none" stroke={p.bodyDark} strokeWidth="7.8" strokeLinecap="round" />
              {!isPug && (
                <g ref={bindRig('tailTip')} data-pivot="68 64">
                  <path d="M 68 64 C 69 56 68 50 66 46" fill="none" stroke={p.bodyDark} strokeWidth="6.4" strokeLinecap="round" />
                  <circle cx="66" cy="46" r="2.7" fill={isOrangeCat ? p.belly : p.bodyDark} />
                </g>
              )}
            </g>
          )}
        </g>
      )
    }

    if (movePose === 'backDiag') {
      const diagBob = proceduralRig ? 0 : f % 2 === 1 ? -3.2 : 0.6
      return (
        <g ref={bindRig('spine')} data-pivot="66 86" transform={`translate(0 ${diagBob})`}>
          {renderCurvedTail('M 84 86 C 95 86 104 80 107 72', 84, 86, 107, 72, 'M 107 72 C 110 64 111 58 110 54', 110, 54)}
          <g ref={bindRig('backPawR')} data-pivot="79 88">
            <path d="M 79 88 L 83 107" stroke={p.bodyDark} strokeWidth="9.4" strokeLinecap="round" />
          </g>
          <g ref={bindRig('backPawL')} data-pivot="55 88">
            <path d="M 55 88 L 52 107" stroke={p.bodyDark} strokeWidth="9.4" strokeLinecap="round" />
          </g>
          <ellipse cx="67" cy="81" rx={isHamster ? 25 : 24} ry="17.5" transform="rotate(8 67 81)" fill={p.body} />
          {isOrangeCat && (
            <g fill={p.accent} opacity={0.82}>
              <rect x="61" y="69" width="16" height="3.2" rx="1.6" />
              <rect x="63" y="76" width="18" height="3.2" rx="1.6" />
            </g>
          )}
          <g ref={bindRig('frontPawL')} data-pivot="50 86">
            <path d="M 50 86 L 47 104" stroke={p.body} strokeWidth="9" strokeLinecap="round" />
          </g>
          <g ref={bindRig('neckHead')} data-pivot="58 68">
            <g ref={bindRig('leftEar')} data-pivot="49 49">{renderLeftEar(58, 55)}</g>
            <g ref={bindRig('rightEar')} data-pivot="69 49">{renderRightEar(58, 55)}</g>
            <ellipse cx="58" cy="55" rx="19.6" ry="16.8" fill={p.body} />
            {isBlackCat ? (
              <ellipse cx="44" cy="54" rx="2.8" ry="4.7" fill={p.eye} opacity={0.94} />
            ) : (
              <circle cx="44.5" cy="54" r="2.4" fill={p.eye} opacity={0.94} />
            )}
          </g>
        </g>
      )
    }

    if (movePose === 'leap') {
      return (
        <g ref={bindRig('spine')} data-pivot="68 78">
          {renderCurvedTail('M 92 78 C 102 80 109 79 113 76', 92, 78, 113, 76, 'M 113 76 C 118 73 121 70 122 66', 122, 66)}
          <g ref={bindRig('backPawR')} data-pivot="85 80">
            <path d="M 85 80 L 107 98" stroke={p.bodyDark} strokeWidth="9.2" strokeLinecap="round" />
          </g>
          <g ref={bindRig('backPawL')} data-pivot="76 84">
            <path d="M 76 84 L 94 104" stroke={p.body} strokeWidth="9" strokeLinecap="round" />
          </g>
          <ellipse cx="69" cy="76" rx="27" ry="15" transform="rotate(14 69 76)" fill={p.body} />
          {renderCoatAccent(70, 77, 22, 12)}
          <g ref={bindRig('frontPawL')} data-pivot="48 69">
            <path d="M 48 69 L 28 53" stroke={p.body} strokeWidth="9.4" strokeLinecap="round" />
          </g>
          <g ref={bindRig('frontPawR')} data-pivot="54 74">
            <path d="M 54 74 L 33 63" stroke={p.bodyDark} strokeWidth="9" strokeLinecap="round" />
          </g>
          {renderHead(51, 50, 'normal', -12, true, 7)}
        </g>
      )
    }

    const isTrot = movePose === 'trot'
    return (
      <g ref={bindRig('spine')} data-pivot="68 82" transform={proceduralRig ? undefined : `translate(0 ${bodyBob})`}>
        {renderCurvedTail(
          isTrot ? 'M 90 80 C 98 76 104 68 104 59' : 'M 90 83 C 99 81 103 73 102 64',
          90,
          isTrot ? 80 : 83,
          isTrot ? 104 : 102,
          isTrot ? 59 : 64,
          isTrot ? 'M 104 59 C 104 51 100 45 96 42' : 'M 102 64 C 101 55 97 50 93 46',
          isTrot ? 96 : 93,
          isTrot ? 42 : 46,
        )}
        <g ref={bindRig('backPawR')} data-pivot="80 86">
          <path d="M 80 86 L 83 106" stroke={p.bodyDark} strokeWidth="9.4" strokeLinecap="round" transform={proceduralRig ? undefined : `rotate(${stepLegB} 80 86)`} />
        </g>
        <g ref={bindRig('backPawL')} data-pivot="55 86">
          <path d="M 55 86 L 52 106" stroke={p.bodyDark} strokeWidth="9.4" strokeLinecap="round" transform={proceduralRig ? undefined : `rotate(${stepLegA} 55 86)`} />
        </g>
        <ellipse cx="68" cy="79" rx={isTrot ? 27.5 : 26} ry={isTrot ? 16.8 : 17.5} fill={p.body} />
        {renderCoatAccent(68, 79, 24, 15)}
        <g ref={bindRig('frontPawR')} data-pivot="74 88">
          <path d="M 74 88 L 76 108" stroke={p.body} strokeWidth="9.6" strokeLinecap="round" transform={proceduralRig ? undefined : `rotate(${stepLegA} 74 88)`} />
          {isDachshund && <circle cx="76" cy="108" r="4" fill={p.accent} transform={proceduralRig ? undefined : `rotate(${stepLegA} 74 88)`} />}
        </g>
        <g ref={bindRig('frontPawL')} data-pivot="50 86">
          <path d="M 50 86 L 49 107" stroke={p.body} strokeWidth="9.6" strokeLinecap="round" transform={proceduralRig ? undefined : `rotate(${stepLegB} 50 86)`} />
          {isDachshund && <circle cx="49" cy="107" r="4" fill={p.accent} transform={proceduralRig ? undefined : `rotate(${stepLegB} 50 86)`} />}
        </g>
        {renderHead(57, isTrot ? 53 : 54, 'normal', isTrot ? -5 : -2, true, 7.4)}
      </g>
    )
  }

  const renderPose = () => {
    switch (state) {
      case 'move':
        return renderMovePose()

      case 'left_click':
        return (
          <g ref={bindRig('spine')} data-pivot="66 96">
            {renderCurvedTail('M 84 96 C 95 97 102 91 103 82', 84, 96, 103, 82, 'M 103 82 C 103 76 100 72 97 68', 97, 68)}
            <ellipse cx="66" cy="87" rx="22" ry="19" fill={p.body} />
            {renderCoatAccent(66, 89, 18, 15)}
            <path d="M 75 91 L 78 106" stroke={p.bodyDark} strokeWidth="9.2" strokeLinecap="round" />
            <ellipse cx="78" cy="107.5" rx="6.2" ry="4" fill={isDachshund ? p.accent : p.bodyDark} />
            <g ref={bindRig('frontPawL')} data-pivot="55 84">
              <path d="M 55 84 L 46 105" stroke={p.body} strokeWidth="9.6" strokeLinecap="round" />
              <ellipse cx="45" cy="107" rx="6.4" ry="4.2" fill={isDachshund ? p.accent : p.body} />
              <circle cx="45" cy="107.2" r="2.2" fill={isBlackCat ? '#333333' : '#F4B6BE'} opacity={0.7} />
            </g>
            {renderHead(64, 55, 'normal', -4, true)}
          </g>
        )

      case 'right_click':
        return (
          <g ref={bindRig('spine')} data-pivot="66 96">
            {renderCurvedTail('M 48 96 C 37 97 30 91 29 82', 48, 96, 29, 82, 'M 29 82 C 29 76 32 72 35 68', 35, 68)}
            <ellipse cx="66" cy="87" rx="22" ry="19" fill={p.body} />
            {renderCoatAccent(66, 89, 18, 15)}
            <path d="M 57 91 L 54 106" stroke={p.bodyDark} strokeWidth="9.2" strokeLinecap="round" />
            <ellipse cx="54" cy="107.5" rx="6.2" ry="4" fill={isDachshund ? p.accent : p.bodyDark} />
            <g ref={bindRig('frontPawR')} data-pivot="77 84">
              <path d="M 77 84 L 86 105" stroke={p.body} strokeWidth="9.6" strokeLinecap="round" />
              <ellipse cx="87" cy="107" rx="6.4" ry="4.2" fill={isDachshund ? p.accent : p.body} />
              <circle cx="87" cy="107.2" r="2.2" fill={isBlackCat ? '#333333' : '#F4B6BE'} opacity={0.7} />
            </g>
            {renderHead(68, 55, 'normal', 4, true)}
          </g>
        )

      case 'middle_click':
        return (
          <g ref={bindRig('spine')} data-pivot="67 90">
            {renderCurvedTail('M 82 94 C 92 96 98 90 99 83', 82, 94, 99, 83, 'M 99 83 C 99 77 95 72 91 69', 91, 69)}
            <ellipse cx="67" cy="82" rx="20.5" ry="19.5" fill={p.body} />
            {renderCoatAccent(67, 82, 17, 17)}
            <g ref={bindRig('frontPawL')} data-pivot="50 74">
              <path d="M 50 74 L 33 58" stroke={p.body} strokeWidth="9.8" strokeLinecap="round" />
              <circle cx="32.5" cy="57.5" r="2.5" fill={isBlackCat ? '#333333' : '#F4B6BE'} opacity={0.75} />
            </g>
            <g ref={bindRig('frontPawR')} data-pivot="82 74">
              <path d="M 82 74 L 97 58" stroke={p.body} strokeWidth="9.8" strokeLinecap="round" />
              <circle cx="97.5" cy="57.5" r="2.5" fill={isBlackCat ? '#333333' : '#F4B6BE'} opacity={0.75} />
            </g>
            <ellipse cx="59" cy="100" rx="6.2" ry="7.6" fill={p.bodyDark} />
            <ellipse cx="75" cy="100" rx="6.2" ry="7.6" fill={p.bodyDark} />
            {renderHead(66, 51, 'happy', 0, false)}
          </g>
        )

      case 'drag_yarn':
        return (
          <g ref={bindRig('spine')} data-pivot="72 86">
            {renderCurvedTail('M 91 71 C 96 60 102 52 104 45', 91, 71, 104, 45, 'M 104 45 C 106 39 105 34 102 31', 102, 31)}
            <path d="M 42 94 C 49 78 70 67 88 70 C 98 72 98 86 89 94 C 74 99 56 99 42 94 Z" fill={p.body} />
            {renderCoatAccent(74, 82, 18, 11)}
            <g ref={bindRig('backPawR')} data-pivot="88 86">
              <path d="M 88 86 L 98 106" stroke={p.bodyDark} strokeWidth="9.2" strokeLinecap="round" />
            </g>
            <g ref={bindRig('backPawL')} data-pivot="80 88">
              <path d="M 80 88 L 87 107" stroke={p.body} strokeWidth="8.8" strokeLinecap="round" />
            </g>
            <g ref={bindRig('frontPawL')} data-pivot="52 90">
              <path d="M 52 90 L 28 95" stroke={p.body} strokeWidth="9.8" strokeLinecap="round" />
            </g>
            <g ref={bindRig('frontPawR')} data-pivot="58 93">
              <path d="M 58 93 L 34 105" stroke={p.bodyDark} strokeWidth="9.2" strokeLinecap="round" />
            </g>
            {renderHead(50, 67, 'normal', -10, true)}
          </g>
        )

      case 'load':
        return (
          <g ref={bindRig('spine')} data-pivot="66 96">
            {renderCurvedTail('M 82 102 C 92 104 99 103 102 100', 82, 102, 102, 100, 'M 102 100 C 105 98 106 96 105 94', 105, 94)}
            <path d="M 46 104 C 45 79 54 66 66 66 C 79 66 87 80 87 104 C 87 108 46 108 46 104 Z" fill={p.body} />
            {renderCoatAccent(66, 89, 17, 15)}
            <ellipse cx="58" cy="104" rx="7" ry="4" fill={isDachshund ? p.accent : p.body} />
            <ellipse cx="74" cy="104" rx="7" ry="4" fill={isDachshund ? p.accent : p.body} />
            {renderHead(66, 54, 'normal', 0, true)}
            <g transform="translate(66 44)">
              <g>
                {!paused && <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1.05s" repeatCount="indefinite" />}
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => (
                  <circle
                    key={deg}
                    cx={Math.cos((deg * Math.PI) / 180) * 5.2}
                    cy={Math.sin((deg * Math.PI) / 180) * 5.2}
                    r={idx === 0 ? 1.5 : 1.1}
                    fill={isBlackCat ? '#FFFFFF' : '#111111'}
                    opacity={0.22 + (idx / 7) * 0.78}
                  />
                ))}
              </g>
            </g>
          </g>
        )

      case 'scroll': {
        const earSym = (side: -1 | 1) => {
          if (pet.species === 'cat') {
            return <path d="M -6.5 72 L 0 53 L 6.5 72 Z" fill={p.earOuter} />
          }
          if (isRabbit) {
            return <ellipse cx="0" cy="56" rx="4.5" ry="13.5" transform={`rotate(${side * 7} 0 66)`} fill={p.earOuter} />
          }
          if (isHamster) {
            return <circle cx="0" cy="65" r="5.6" fill={p.earOuter} />
          }
          if (isDachshund) {
            return <path d={`M ${side * -2} 66 C ${side * 10} 70 ${side * 10} 87 ${side * 4} 88 C 0 88 ${side * -2} 79 ${side * -2} 70 Z`} fill={p.earOuter} />
          }
          if (isPug) {
            return <path d={`M ${side * -2} 64 L ${side * 12} 70 L ${side * 5} 79 Z`} fill={p.earOuter} />
          }
          return <ellipse cx={side * 2} cy="77" rx="6" ry="11.5" transform={`rotate(${side * -14} ${side * 2} 71)`} fill={p.earOuter} />
        }

        return (
          <g ref={bindRig('scrollBall')}>
            {/* Cozy tucked loaf tail behind haunches — wraps out along the rear curve on side views! */}
            <g ref={bindRig('scrollTail')} transform="translate(66 0)" opacity={0}>
              {isRabbit ? (
                <circle cx="11" cy="96" r="8" fill={p.belly} />
              ) : isHamster ? (
                <circle cx="9" cy="98" r="4.8" fill={p.belly} />
              ) : isPug ? (
                <path d="M 0 96 C 10 92 14 81 6 79 C 1 79 1 88 5 89" fill="none" stroke={p.bodyDark} strokeWidth="6.4" strokeLinecap="round" />
              ) : (
                <path d="M 0 101 C 13 100 20 89 16 74" fill="none" stroke={p.bodyDark} strokeWidth="7.2" strokeLinecap="round" />
              )}
            </g>

            {/* Compact, plump flat-bottomed sitting CAT LOAF body (widens lengthwise on side profile!) */}
            <g ref={bindRig('scrollBody')} transform="translate(66 0)">
              <path
                d="M -25 104 C -27 83 -17 72 0 72 C 17 72 27 83 25 104 C 24.5 108 -24.5 108 -25 104 Z"
                fill={p.body}
              />
            </g>

            {/* Ears anchored deeply inside the crouched loaf head — orbit seamlessly front → side → back */}
            <g ref={bindRig('scrollEarL')} transform="translate(53 0)">
              {earSym(-1)}
            </g>
            <g ref={bindRig('scrollEarR')} transform="translate(79 0)">
              {earSym(1)}
            </g>

            {/* Round head tucked LOW & snug directly into the loaf shoulders (no tall neck!) */}
            <g ref={bindRig('scrollHead')} transform="translate(66 0)">
              <ellipse cx="0" cy="77" rx="20.5" ry="17.2" fill={p.body} />
              <ellipse cx="-3" cy="66.5" rx="9" ry="3.5" fill={isBlackCat ? '#343434' : '#FFFFFF'} opacity={isBlackCat ? 0.34 : 0.16} />
            </g>

            {/* Back loaf coat markings + curled tail across the rump (back half of turntable spin) */}
            <g ref={bindRig('scrollBackBand')} transform="translate(66 0)" opacity={0}>
              {isBlackCat && (
                <>
                  <ellipse cx="0" cy="89" rx="12.5" ry="8" fill="#1F1F1F" opacity={0.58} />
                  <path d="M 0 101 C 3 92 4 82 1 73" fill="none" stroke="#242424" strokeWidth="7.2" strokeLinecap="round" />
                </>
              )}
              {isOrangeCat && (
                <g fill={p.accent} opacity={0.86}>
                  <rect x="-11" y="81" width="22" height="3.2" rx="1.6" />
                  <rect x="-14" y="88" width="28" height="3.4" rx="1.7" />
                  <rect x="-10" y="95" width="20" height="3.1" rx="1.55" />
                  <rect x="-1.5" y="63" width="3" height="7" rx="1.5" />
                  <rect x="-6.8" y="64.5" width="2.3" height="5.5" rx="1.15" transform="rotate(-12 -6.8 64.5)" />
                  <rect x="4.5" y="64.5" width="2.3" height="5.5" rx="1.15" transform="rotate(12 4.5 64.5)" />
                </g>
              )}
              {isHamster && <rect x="-3" y="79" width="6" height="22" rx="3" fill={p.bodyDark} opacity={0.72} />}
              {isRabbit && <circle cx="0" cy="96" r="9" fill={p.belly} />}
              {!isRabbit && !isHamster && !isBlackCat && (
                <path
                  d={isPug ? 'M 0 98 C -8 93 -7 82 3 82 C 10 82 9 91 1 91' : 'M 0 101 C 3 92 4 82 1 73'}
                  fill="none"
                  stroke={p.bodyDark}
                  strokeWidth="7.2"
                  strokeLinecap="round"
                />
              )}
            </g>

            {/* Front crouched loaf face & barely-peeking tucked paws */}
            <g ref={bindRig('scrollFace')} transform="translate(66 0)" opacity={1}>
              {(isDogLike || isDachshund) && <ellipse cx="0" cy="96" rx="11.5" ry="9" fill={p.belly} opacity={0.88} />}
              {(isHamster || isRabbit) && <ellipse cx="0" cy="96" rx="13.5" ry="9.5" fill={p.belly} opacity={0.94} />}
              {isOrangeCat && <ellipse cx="0" cy="96.5" rx="10.5" ry="8" fill={p.belly} opacity={0.86} />}

              {/* Snug tucked-under loaf paws peeking softly at the base */}
              <ellipse cx="-8.5" cy="105.5" rx="5.6" ry="2.8" fill={isDachshund ? p.accent : p.body} />
              <ellipse cx="8.5" cy="105.5" rx="5.6" ry="2.8" fill={isDachshund ? p.accent : p.body} />

              {/* Markings */}
              {isOrangeCat && (
                <g fill={p.accent} opacity={0.85}>
                  <rect x="-1.4" y="63.5" width="2.8" height="5.5" rx="1.4" />
                  <rect x="-6.6" y="65" width="2.3" height="4.8" rx="1.15" transform="rotate(-12 -6.6 65)" />
                  <rect x="4.3" y="65" width="2.3" height="4.8" rx="1.15" transform="rotate(12 4.3 65)" />
                </g>
              )}
              {isPug && <ellipse cx="0" cy="81.8" rx="9.2" ry="6.6" fill={p.accent} />}
              {isDachshund && (
                <g fill={p.accent}>
                  <ellipse cx="-7.2" cy="69.5" rx="2.5" ry="1.35" />
                  <ellipse cx="7.2" cy="69.5" rx="2.5" ry="1.35" />
                </g>
              )}
              {(isHamster || isRabbit || isOrangeCat) && (
                <g fill={isOrangeCat ? '#F7B2AC' : p.cheek} opacity={isOrangeCat ? 0.52 : 0.78}>
                  <circle cx="-10.6" cy="80.8" r={isHamster ? 3.8 : 2.9} />
                  <circle cx="10.6" cy="80.8" r={isHamster ? 3.8 : 2.9} />
                </g>
              )}
              {pet.species === 'cat' && (
                <g stroke={isBlackCat ? '#383838' : '#FFFFFF'} strokeWidth="1.0" strokeLinecap="round" opacity={isBlackCat ? 0.52 : 0.62}>
                  <line x1="-14.2" y1="79" x2="-20.5" y2="77.8" />
                  <line x1="-13.8" y1="81.4" x2="-20" y2="82.2" />
                  <line x1="14.2" y1="79" x2="20.5" y2="77.8" />
                  <line x1="13.8" y1="81.4" x2="20" y2="82.2" />
                </g>
              )}

              {/* Iconic wide blank-staring OIIA loaf eyes — or gentle spiral dizzy eyes after spin! */}
              {scrollDizzy ? (
                <g stroke={isBlackCat ? p.eye : '#222222'} strokeWidth="1.7" strokeLinecap="round" fill="none">
                  <g transform="translate(-7.6 76.5)">
                    <g>
                      {!paused && <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1.0s" repeatCount="indefinite" />}
                      <path d="M 0 0 m -0.4 0 a 1.15 1.15 0 1 0 2.3 0 a 2.5 2.5 0 1 0 -5 0 a 3.9 3.9 0 1 0 7.8 0" />
                    </g>
                  </g>
                  <g transform="translate(7.6 76.5)">
                    <g>
                      {!paused && <animateTransform attributeName="transform" type="rotate" from="360" to="0" dur="1.0s" repeatCount="indefinite" />}
                      <path d="M 0 0 m -0.4 0 a 1.15 1.15 0 1 0 2.3 0 a 2.5 2.5 0 1 0 -5 0 a 3.9 3.9 0 1 0 7.8 0" />
                    </g>
                  </g>
                </g>
              ) : isBlackCat ? (
                <>
                  <ellipse cx="-7.6" cy="76.5" rx="5.5" ry="5.9" fill={p.eye} />
                  <ellipse cx="7.6" cy="76.5" rx="5.5" ry="5.9" fill={p.eye} />
                  <circle cx="-7.6" cy="76.5" r="2.8" fill={p.eyePupil} />
                  <circle cx="7.6" cy="76.5" r="2.8" fill={p.eyePupil} />
                  <circle cx="-9" cy="74.5" r="1.2" fill="#FFFFFF" opacity={0.95} />
                  <circle cx="-6.4" cy="78.2" r="0.6" fill="#FFFFFF" opacity={0.65} />
                  <circle cx="6.2" cy="74.5" r="1.2" fill="#FFFFFF" opacity={0.95} />
                  <circle cx="8.8" cy="78.2" r="0.6" fill="#FFFFFF" opacity={0.65} />
                </>
              ) : (
                <>
                  <circle cx="-7.6" cy="76.5" r="3.8" fill={p.eye} />
                  <circle cx="7.6" cy="76.5" r="3.8" fill={p.eye} />
                  <circle cx="-8.8" cy="75.1" r="1.3" fill="#FFFFFF" opacity={0.96} />
                  <circle cx="-6.7" cy="77.7" r="0.58" fill="#FFFFFF" opacity={0.62} />
                  <circle cx="6.4" cy="75.1" r="1.3" fill="#FFFFFF" opacity={0.96} />
                  <circle cx="8.5" cy="77.7" r="0.58" fill="#FFFFFF" opacity={0.62} />
                  <ellipse cx="0" cy="81.5" rx={isDogLike || isPug || isDachshund ? 3 : 2.1} ry={isDogLike || isPug || isDachshund ? 2 : 1.5} fill={p.nose} />
                  <path d="M -3.1 84.5 L 3.1 84.5" stroke={isPug ? '#1A1310' : '#4B3730'} strokeWidth="1.2" strokeLinecap="round" fill="none" />
                </>
              )}
            </g>
          </g>
        )
      }

      case 'volume':
        return (
          <g ref={bindRig('spine')} data-pivot="67 96">
            {renderCurvedTail('M 84 96 C 95 96 102 91 103 84', 84, 96, 103, 84, 'M 103 84 C 103 79 101 76 98 73', 98, 73)}
            <ellipse cx="67" cy="86" rx="21.5" ry="19.5" fill={p.body} />
            {renderCoatAccent(67, 86, 18, 16)}
            <path d="M 55 95 L 54 107" stroke={p.bodyDark} strokeWidth="9" strokeLinecap="round" />
            <path d="M 73 95 L 75 107" stroke={p.body} strokeWidth="9.5" strokeLinecap="round" />
            {renderHead(61, 57, 'open', -10, false)}
          </g>
        )

      case 'shake_gently':
        return (
          <g ref={bindRig('spine')} data-pivot="67 95">
            {renderCurvedTail('M 82 95 C 91 96 97 88 97 80', 82, 95, 97, 80, 'M 97 80 C 97 74 94 70 90 67', 90, 67)}
            <ellipse cx="67" cy="84" rx="20.5" ry="19.5" fill={p.body} />
            {renderCoatAccent(67, 84, 17, 15)}
            <path d="M 58 95 L 57 107" stroke={p.bodyDark} strokeWidth="8.8" strokeLinecap="round" />
            <path d="M 76 95 L 77 107" stroke={p.body} strokeWidth="8.8" strokeLinecap="round" />
            {renderHead(66, 54, 'happy', 0, false)}
          </g>
        )

      case 'shake_hard':
        return (
          <g ref={bindRig('spine')} data-pivot="70 88">
            {renderCurvedTail('M 90 95 C 100 96 106 94 109 91', 90, 95, 109, 91, 'M 109 91 C 112 89 111 86 107 85', 107, 85)}
            <g ref={bindRig('frontPawL')} data-pivot="56 80">
              <path d="M 56 80 L 50 56" stroke={p.body} strokeWidth="8.8" strokeLinecap="round" />
              <circle cx="49.5" cy="55.5" r="2.2" fill={isBlackCat ? '#333333' : '#F4B6BE'} opacity={0.75} />
            </g>
            <g ref={bindRig('frontPawR')} data-pivot="66 78">
              <path d="M 66 78 L 65 55" stroke={p.bodyDark} strokeWidth="8.8" strokeLinecap="round" />
            </g>
            <g ref={bindRig('backPawL')} data-pivot="77 80">
              <path d="M 77 80 L 82 58" stroke={p.body} strokeWidth="8.8" strokeLinecap="round" />
              <circle cx="82.5" cy="57.5" r="2.2" fill={isBlackCat ? '#333333' : '#F4B6BE'} opacity={0.75} />
            </g>
            <g ref={bindRig('backPawR')} data-pivot="85 83">
              <path d="M 85 83 L 94 64" stroke={p.bodyDark} strokeWidth="8.2" strokeLinecap="round" />
            </g>
            <ellipse cx="70" cy="88" rx="25" ry="14" fill={p.body} />
            <ellipse cx="70" cy="83" rx="17" ry="8" fill={p.belly} opacity={isBlackCat ? 0.35 : 0.9} />
            <g transform="translate(40 86) rotate(-135)">
              {renderHead(0, 0, 'dizzy', 0, false)}
            </g>
          </g>
        )

      case 'rest':
        return (
          <g>
            <ellipse cx="67" cy="91" rx="30" ry="17" fill={p.body} />
            {renderCoatAccent(68, 92, 23, 12)}
            {!isRabbit && !isHamster && (
              <g ref={bindRig('tail')} data-pivot="92 92">
                <path d="M 92 92 C 98 106 72 109 50 103" fill="none" stroke={p.bodyDark} strokeWidth="7.2" strokeLinecap="round" />
              </g>
            )}
            {isRabbit && <circle cx="95" cy="92" r="7.5" fill={p.belly} />}
            {renderHead(54, 83, 'sleep', -6, false)}
          </g>
        )
    }
  }

  const renderFourPointStar = (cx: number, cy: number, s: number, fill: string, cls: string) => (
    <g className={paused ? undefined : cls}>
      <path
        d={`M ${cx} ${cy - s} Q ${cx + s * 0.16} ${cy - s * 0.16} ${cx + s} ${cy} Q ${cx + s * 0.16} ${cy + s * 0.16} ${cx} ${cy + s} Q ${cx - s * 0.16} ${cy + s * 0.16} ${cx - s} ${cy} Q ${cx - s * 0.16} ${cy - s * 0.16} ${cx} ${cy - s} Z`}
        fill={fill}
      />
    </g>
  )

  return (
    <div
      key={animKey}
      className={`relative inline-flex items-center justify-center select-none pointer-events-none ${className}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 132 132" className="w-full h-full overflow-visible" aria-hidden="true">
        {/* Soft yellow oval cushion under Rest state */}
        {state === 'rest' && showRestCushion && (
          <ellipse cx="66" cy="101" rx="46" ry="15" fill="#F4C430" opacity="0.28" />
        )}

        {/* Soft blurred elliptical shadow for thumbnails/modal cards */}
        {!hideGroundShadow && state !== 'rest' && (
          <ellipse
            cx="67"
            cy={state === 'middle_click' ? 114 : 110}
            rx={state === 'shake_hard' ? 35 : state === 'drag_yarn' ? 31 : state === 'middle_click' ? 20 : 26}
            ry="5"
            fill="rgba(17, 17, 17, 0.12)"
          />
        )}

        {/* Minimalist flat 2D cartoon silhouette (zero harsh outlines!) */}
        <g className={miniAnimClass} style={pauseStyle}>
          <g transform={facingLeft && state !== 'scroll' && state !== 'left_click' && state !== 'right_click' ? 'translate(132 0) scale(-1 1)' : undefined}>
            {renderPose()}
          </g>
        </g>

        {/* Subtle yellow horizontal OIIA orbital speed swoosh FX around the crouched loaf */}
        {state === 'scroll' && !scrollDizzy && (
          <g ref={bindRig('scrollSwoosh')} fill="none" strokeLinecap="round" opacity={paused ? 0 : 0.78}>
            <path d="M 22 94 C 20 104 42 108 66 108 C 90 108 112 104 110 94" stroke="#F4C430" strokeWidth="2.8" />
            <path d="M 30 82 C 42 76 90 76 102 82" stroke="#111111" strokeWidth="1.5" opacity="0.2" strokeDasharray="10 8" />
            <path d="M 16 100 L 26 100" stroke="#F4C430" strokeWidth="2" opacity="0.72" />
            <path d="M 106 98 L 117 98" stroke="#F4C430" strokeWidth="2" opacity="0.72" />
          </g>
        )}

        {/* Gentle upright stars orbiting above the loaf after scrolling finishes */}
        {state === 'scroll' && scrollDizzy && (
          <g>
            {renderFourPointStar(46, 48, 6.2, '#F4C430', 'anim-star-1')}
            {renderFourPointStar(66, 38, 5.4, '#F5C842', 'anim-star-2')}
            {renderFourPointStar(86, 49, 5.2, '#F4C430', 'anim-star-3')}
          </g>
        )}

        {(state === 'left_click' || state === 'right_click') && (
          <ellipse
            cx={state === 'left_click' ? 45 : 87}
            cy="110"
            rx="11"
            ry="3.6"
            fill="none"
            stroke={accentColor}
            strokeWidth="1.8"
            opacity={paused ? 0.5 : 0.85}
            className={paused ? undefined : 'anim-tap-ripple'}
          />
        )}

        {state === 'middle_click' && !paused && (
          <g>
            {renderFourPointStar(28, 50, 6.5, '#F4C430', 'anim-sparkle-1')}
            {renderFourPointStar(104, 48, 6, '#F4C430', 'anim-sparkle-2')}
          </g>
        )}

        {state === 'drag_yarn' && !paused && (
          <g stroke="#F4C430" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.8">
            <path d="M 18 90 Q 22 80 30 78" className="anim-sparkle-1" />
            <path d="M 108 66 Q 113 72 110 82" className="anim-sparkle-2" />
          </g>
        )}

        {state === 'shake_gently' && (
          <g stroke="#9E9E9E" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.85">
            <path d="M 28 60 Q 23 68 28 76" />
            <path d="M 22 63 Q 18 68 22 73" />
            <path d="M 105 60 Q 110 68 105 76" />
            <path d="M 111 63 Q 115 68 111 73" />
          </g>
        )}

        {state === 'shake_hard' && (
          <g>
            {renderFourPointStar(44, 41, 8.8, '#F4C430', 'anim-star-1')}
            {renderFourPointStar(66, 26, 7.6, '#F5C842', 'anim-star-2')}
            {renderFourPointStar(87, 42, 7.2, '#F4C430', 'anim-star-3')}
          </g>
        )}

        {state === 'rest' && (
          <g fill="#555555" fontWeight="700" fontFamily="Fredoka, sans-serif">
            <text x="80" y="70" fontSize="13.5" className={paused ? undefined : 'anim-zzz-1'} opacity={paused ? 0.65 : undefined}>z</text>
            <text x="90" y="57" fontSize="16.5" className={paused ? undefined : 'anim-zzz-2'} opacity={paused ? 0.8 : undefined}>Z</text>
            <text x="100" y="45" fontSize="12" className={paused ? undefined : 'anim-zzz-3'} opacity={paused ? 0.55 : undefined}>z</text>
          </g>
        )}

        {state === 'volume' && (
          <g className={paused ? undefined : 'anim-bubble'}>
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
              letterSpacing="0.02em"
              fill="#F5C842"
              fontFamily="Fredoka, sans-serif"
            >
              {pet.soundText}
            </text>
            {!paused && (
              <g fill="none" stroke="#F4C430" strokeWidth="1.9" strokeLinecap="round">
                <path d="M 12 14 Q 7 22 12 30" className="anim-sound-wave" />
                <path d="M 114 14 Q 119 22 114 30" className="anim-sound-wave" />
              </g>
            )}
          </g>
        )}
      </svg>
    </div>
  )
}
