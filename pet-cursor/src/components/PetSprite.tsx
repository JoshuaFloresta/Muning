import { useId } from 'react'
import type { CSSProperties, MutableRefObject } from 'react'
import { STATE_MAP } from '../config/states'
import type { PetConfig, PetRigRefs, PetState } from '../types/pet'

interface PetSpriteProps {
  pet: PetConfig
  state: PetState
  size?: number
  facingLeft?: boolean
  showRestCushion?: boolean
  animKey?: number
  paused?: boolean
  rigRef?: MutableRefObject<PetRigRefs>
  proceduralRig?: boolean
  hideGroundShadow?: boolean
  className?: string
  outlineRadius?: number
}

/**
 * Bulletproof multi-part chibi sticker SVG renderer.
 * Every rigged `<g>` bone uses native SVG `transform` attributes with explicit
 * `data-pivot` viewBox coordinates (updated in usePetPhysics), guaranteeing zero
 * detached heads, zero drifting limbs, and identical rendering across all browsers.
 *
 * Also retains the clean PNG/WebP sprite sheet adapter using CSS `steps()`.
 */
export function PetSprite({
  pet,
  state,
  size = 148,
  facingLeft = false,
  showRestCushion = true,
  animKey,
  paused = false,
  rigRef,
  proceduralRig = false,
  hideGroundShadow = false,
  className = '',
  outlineRadius,
}: PetSpriteProps) {
  const reactId = useId().replace(/:/g, '')
  const filterId = `pawsy-sticker-${reactId}`
  const ballClipId = `pawsy-ball-clip-${reactId}`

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
  const radius = outlineRadius ?? (size >= 100 ? 3.8 : 2.6)
  const pauseStyle: CSSProperties | undefined = paused ? { animationPlayState: 'paused' } : undefined

  const bindRig = <K extends keyof PetRigRefs>(key: K) =>
    rigRef
      ? (el: SVGGElement | null) => {
          rigRef.current[key] = el
        }
      : undefined

  // Only animate miniature dock/modal tiles when active (not paused)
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
            <path
              d={`M ${cx - 16} ${cy - 4} L ${cx - 17} ${cy - 25} L ${cx - 2} ${cy - 12} Z`}
              fill={p.earOuter}
              stroke={p.earOuter}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d={`M ${cx - 13.5} ${cy - 8.5} L ${cx - 14} ${cy - 19.5} L ${cx - 5} ${cy - 11.5} Z`}
              fill={p.earInner}
            />
          </g>
        )
      case 'rabbit':
        return (
          <g>
            <ellipse
              cx={cx - 8}
              cy={cy - 25}
              rx="5.6"
              ry="16"
              transform={`rotate(-11 ${cx - 8} ${cy - 25})`}
              fill={p.earOuter}
            />
            <ellipse
              cx={cx - 8}
              cy={cy - 24}
              rx="2.6"
              ry="10.2"
              transform={`rotate(-11 ${cx - 8} ${cy - 24})`}
              fill={p.earInner}
            />
          </g>
        )
      case 'hamster':
        return (
          <g>
            <circle cx={cx - 13.5} cy={cy - 12.5} r="6.8" fill={p.earOuter} />
            <circle cx={cx - 13.5} cy={cy - 12.5} r="3.8" fill={p.earInner} />
          </g>
        )
      case 'dachshund':
        return (
          <path
            d={`M ${cx - 13} ${cy - 10} C ${cx - 25} ${cy - 7} ${cx - 26} ${cy + 14} ${cx - 18} ${cy + 17} C ${cx - 13} ${cy + 17} ${cx - 12} ${cy + 4} ${cx - 11} ${cy - 4} Z`}
            fill={p.earOuter}
          />
        )
      case 'pug':
        return (
          <path
            d={`M ${cx - 8} ${cy - 15} L ${cx - 23} ${cy - 9} L ${cx - 17} ${cy + 3} Z`}
            fill={p.earOuter}
            stroke={p.earOuter}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
        )
      case 'dog':
      case 'retriever':
        return (
          <ellipse
            cx={cx - 17}
            cy={cy}
            rx="6.8"
            ry="13"
            transform={`rotate(20 ${cx - 17} ${cy})`}
            fill={p.earOuter}
          />
        )
    }
  }

  const renderRightEar = (cx: number, cy: number) => {
    switch (pet.species) {
      case 'cat':
        return (
          <g>
            <path
              d={`M ${cx + 2} ${cy - 12} L ${cx + 17} ${cy - 25} L ${cx + 16} ${cy - 4} Z`}
              fill={p.earOuter}
              stroke={p.earOuter}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d={`M ${cx + 5} ${cy - 11.5} L ${cx + 14} ${cy - 19.5} L ${cx + 13.5} ${cy - 8.5} Z`}
              fill={p.earInner}
            />
          </g>
        )
      case 'rabbit':
        return (
          <g>
            <ellipse
              cx={cx + 8}
              cy={cy - 26}
              rx="5.6"
              ry="16"
              transform={`rotate(10 ${cx + 8} ${cy - 26})`}
              fill={p.earOuter}
            />
            <ellipse
              cx={cx + 8}
              cy={cy - 25}
              rx="2.6"
              ry="10.2"
              transform={`rotate(10 ${cx + 8} ${cy - 25})`}
              fill={p.earInner}
            />
          </g>
        )
      case 'hamster':
        return (
          <g>
            <circle cx={cx + 13.5} cy={cy - 12.5} r="6.8" fill={p.earOuter} />
            <circle cx={cx + 13.5} cy={cy - 12.5} r="3.8" fill={p.earInner} />
          </g>
        )
      case 'dachshund':
        return (
          <path
            d={`M ${cx + 13} ${cy - 10} C ${cx + 25} ${cy - 7} ${cx + 26} ${cy + 14} ${cx + 18} ${cy + 17} C ${cx + 13} ${cy + 17} ${cx + 12} ${cy + 4} ${cx + 11} ${cy - 4} Z`}
            fill={p.earOuter}
          />
        )
      case 'pug':
        return (
          <path
            d={`M ${cx + 8} ${cy - 15} L ${cx + 23} ${cy - 9} L ${cx + 17} ${cy + 3} Z`}
            fill={p.earOuter}
            stroke={p.earOuter}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
        )
      case 'dog':
      case 'retriever':
        return (
          <ellipse
            cx={cx + 17}
            cy={cy}
            rx="6.8"
            ry="13"
            transform={`rotate(-20 ${cx + 17} ${cy})`}
            fill={p.earOuter}
          />
        )
    }
  }

  const renderFace = (
    cx: number,
    cy: number,
    expression: 'normal' | 'happy' | 'sleep' | 'open' | 'dizzy' = 'normal',
    trackPupils = false,
  ) => {
    const isBlackCat = pet.id === 'black-cat'
    const isOrangeCat = pet.id === 'orange-cat'
    const isPug = pet.species === 'pug'
    const isDachshund = pet.species === 'dachshund'
    const isHamster = pet.species === 'hamster'
    const isRabbit = pet.species === 'rabbit'
    const isDogLike = pet.species === 'dog' || pet.species === 'retriever'

    return (
      <g>
        {/* Tabby forehead stripes */}
        {isOrangeCat && (
          <g fill={p.accent} opacity={0.85}>
            <rect x={cx - 1.4} y={cy - 13.5} width="2.8" height="6" rx="1.4" />
            <rect x={cx - 6.8} y={cy - 12} width="2.4" height="5" rx="1.2" transform={`rotate(-12 ${cx - 6.8} ${cy - 12})`} />
            <rect x={cx + 4.4} y={cy - 12} width="2.4" height="5" rx="1.2" transform={`rotate(12 ${cx + 4.4} ${cy - 12})`} />
          </g>
        )}

        {/* Dachshund tan eyebrows */}
        {isDachshund && (
          <g fill={p.accent}>
            <ellipse cx={cx - 7} cy={cy - 7.5} rx="2.6" ry="1.4" />
            <ellipse cx={cx + 7} cy={cy - 7.5} rx="2.6" ry="1.4" />
          </g>
        )}

        {/* Muzzle / cheek patches */}
        {isPug && (
          <>
            <path d={`M ${cx - 6} ${cy - 10} Q ${cx} ${cy - 12} ${cx + 6} ${cy - 10}`} stroke={p.bodyDark} strokeWidth="1.2" fill="none" strokeLinecap="round" />
            <ellipse cx={cx} cy={cy + 4.8} rx="9.5" ry="7.2" fill={p.accent} />
          </>
        )}
        {(isDogLike || isDachshund) && (
          <ellipse cx={cx} cy={cy + 5} rx="7.6" ry="5.5" fill={p.belly} />
        )}
        {isOrangeCat && (
          <ellipse cx={cx} cy={cy + 5.5} rx="7.2" ry="4.6" fill={p.belly} opacity={0.92} />
        )}
        {isHamster && (
          <>
            <ellipse cx={cx} cy={cy + 5.5} rx="12.8" ry="7.6" fill={p.belly} />
            <circle cx={cx - 10.8} cy={cy + 2.5} r="4.2" fill={p.cheek} opacity={0.82} />
            <circle cx={cx + 10.8} cy={cy + 2.5} r="4.2" fill={p.cheek} opacity={0.82} />
          </>
        )}
        {isRabbit && (
          <>
            <circle cx={cx - 9.2} cy={cy + 3.5} r="3.1" fill={p.cheek} opacity={0.78} />
            <circle cx={cx + 9.2} cy={cy + 3.5} r="3.1" fill={p.cheek} opacity={0.78} />
          </>
        )}

        {/* Delicate cute whiskers for cats, hamster, rabbit */}
        {(pet.species === 'cat' || isHamster || isRabbit) && (
          <g stroke={isBlackCat ? '#4E443C' : p.bodyDark} strokeWidth="1" strokeLinecap="round" opacity={0.45}>
            <path d={`M ${cx - 13} ${cy + 3.5} L ${cx - 21} ${cy + 2}`} />
            <path d={`M ${cx - 13} ${cy + 6} L ${cx - 20.5} ${cy + 7}`} />
            <path d={`M ${cx + 13} ${cy + 3.5} L ${cx + 21} ${cy + 2}`} />
            <path d={`M ${cx + 13} ${cy + 6} L ${cx + 20.5} ${cy + 7}`} />
          </g>
        )}

        {/* Eyes */}
        {expression === 'sleep' && (
          <g stroke={isBlackCat ? p.eye : '#26201C'} strokeWidth="2.2" strokeLinecap="round" fill="none">
            <path d={`M ${cx - 10.5} ${cy - 0.5} Q ${cx - 7} ${cy + 3} ${cx - 3.5} ${cy - 0.5}`} />
            <path d={`M ${cx + 3.5} ${cy - 0.5} Q ${cx + 7} ${cy + 3} ${cx + 10.5} ${cy - 0.5}`} />
          </g>
        )}

        {expression === 'happy' && (
          <g stroke={isBlackCat ? p.eye : '#26201C'} strokeWidth="2.3" strokeLinecap="round" fill="none">
            <path d={`M ${cx - 10.5} ${cy + 0.8} Q ${cx - 7} ${cy - 3.8} ${cx - 3.5} ${cy + 0.8}`} />
            <path d={`M ${cx + 3.5} ${cy + 0.8} Q ${cx + 7} ${cy - 3.8} ${cx + 10.5} ${cy + 0.8}`} />
          </g>
        )}

        {expression === 'dizzy' && (
          <g stroke={isBlackCat ? p.eye : '#26201C'} strokeWidth="1.65" strokeLinecap="round" fill="none">
            <g transform={`translate(${cx - 7} ${cy - 1})`}>
              <g>
                {!paused && (
                  <animateTransform
                    attributeName="transform"
                    type="rotate"
                    from="0"
                    to="360"
                    dur="1.05s"
                    repeatCount="indefinite"
                  />
                )}
                <path d="M 0 0 m -0.4 0 a 1.15 1.15 0 1 0 2.3 0 a 2.5 2.5 0 1 0 -5 0 a 3.9 3.9 0 1 0 7.8 0" />
              </g>
            </g>
            <g transform={`translate(${cx + 7} ${cy - 1})`}>
              <g>
                {!paused && (
                  <animateTransform
                    attributeName="transform"
                    type="rotate"
                    from="360"
                    to="0"
                    dur="1.05s"
                    repeatCount="indefinite"
                  />
                )}
                <path d="M 0 0 m -0.4 0 a 1.15 1.15 0 1 0 2.3 0 a 2.5 2.5 0 1 0 -5 0 a 3.9 3.9 0 1 0 7.8 0" />
              </g>
            </g>
          </g>
        )}

        {(expression === 'normal' || expression === 'open') && (
          <g>
            {isBlackCat ? (
              <>
                <ellipse cx={cx - 7} cy={cy - 1.5} rx="4.7" ry="5.9" fill={p.eye} />
                <ellipse cx={cx + 7} cy={cy - 1.5} rx="4.7" ry="5.9" fill={p.eye} />
                <g ref={trackPupils ? bindRig('leftPupil') : undefined}>
                  <ellipse cx={cx - 7} cy={cy - 1.5} rx="2.2" ry="3.8" fill={p.eyePupil} />
                  <circle cx={cx - 8} cy={cy - 3.3} r="1.05" fill="#FFFFFF" opacity={0.92} />
                </g>
                <g ref={trackPupils ? bindRig('rightPupil') : undefined}>
                  <ellipse cx={cx + 7} cy={cy - 1.5} rx="2.2" ry="3.8" fill={p.eyePupil} />
                  <circle cx={cx + 6} cy={cy - 3.3} r="1.05" fill="#FFFFFF" opacity={0.92} />
                </g>
              </>
            ) : (
              <>
                <g ref={trackPupils ? bindRig('leftPupil') : undefined}>
                  <circle cx={cx - 7} cy={cy - 1.5} r={isPug ? 3.6 : 3.1} fill={p.eye} />
                  <circle cx={cx - 8.1} cy={cy - 2.6} r="1.15" fill="#FFFFFF" opacity={0.95} />
                </g>
                <g ref={trackPupils ? bindRig('rightPupil') : undefined}>
                  <circle cx={cx + 7} cy={cy - 1.5} r={isPug ? 3.6 : 3.1} fill={p.eye} />
                  <circle cx={cx + 5.9} cy={cy - 2.6} r="1.15" fill="#FFFFFF" opacity={0.95} />
                </g>
              </>
            )}

            {/* Native SVG scaled eyelids for natural blinking */}
            {trackPupils && (
              <g
                ref={bindRig('eyelids')}
                data-pivot={`${cx} ${cy - 7}`}
                transform={`translate(${cx} ${cy - 7}) scale(1 0) translate(${-cx} ${-(cy - 7)})`}
              >
                <ellipse cx={cx - 7} cy={cy - 1.5} rx="5.3" ry="6.5" fill={p.body} />
                <ellipse cx={cx + 7} cy={cy - 1.5} rx="5.3" ry="6.5" fill={p.body} />
                <path
                  d={`M ${cx - 11} ${cy - 0.5} Q ${cx - 7} ${cy + 2.1} ${cx - 3} ${cy - 0.5}`}
                  stroke={isBlackCat ? p.eye : '#26201C'}
                  strokeWidth="1.6"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={`M ${cx + 3} ${cy - 0.5} Q ${cx + 7} ${cy + 2.1} ${cx + 11} ${cy - 0.5}`}
                  stroke={isBlackCat ? p.eye : '#26201C'}
                  strokeWidth="1.6"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            )}
          </g>
        )}

        {/* Nose */}
        {!isBlackCat && (
          <ellipse
            cx={cx}
            cy={cy + 3.2}
            rx={isDogLike || isPug || isDachshund ? 3.2 : 2.3}
            ry={isDogLike || isPug || isDachshund ? 2.2 : 1.7}
            fill={p.nose}
          />
        )}

        {/* Mouth */}
        {expression === 'open' ? (
          <g>
            <ellipse
              cx={cx}
              cy={cy + 7.2}
              rx="3.9"
              ry="4.2"
              fill={p.mouth}
              stroke={isBlackCat ? '#1F1B18' : '#402B2B'}
              strokeWidth="0.9"
            />
            <path
              d={`M ${cx - 2.6} ${cy + 5.7} Q ${cx} ${cy + 7.6} ${cx + 2.6} ${cy + 5.7}`}
              fill="#7A2E39"
              opacity={0.45}
            />
          </g>
        ) : (
          !isBlackCat && (
            <path
              d={`M ${cx - 3.4} ${cy + 5.6} Q ${cx} ${cy + 8.5} ${cx + 3.4} ${cy + 5.6}`}
              stroke={isPug ? '#1A1310' : '#4B3730'}
              strokeWidth="1.25"
              strokeLinecap="round"
              fill="none"
            />
          )
        )}
      </g>
    )
  }

  /** Cozy signature Pawsy collar + little golden charm bell! */
  const renderCollar = (x: number, y: number, w = 22) => {
    if (!p.collar) return null
    return (
      <g>
        <path
          d={`M ${x - w / 2} ${y} Q ${x} ${y + 5.5} ${x + w / 2} ${y}`}
          fill="none"
          stroke={p.collar}
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <circle cx={x} cy={y + 5.2} r="3.2" fill="#F5B73B" stroke="#FFFFFF" strokeWidth="1" />
      </g>
    )
  }

  const renderTail = (pathD: string, pivotX: number, pivotY: number, strokeWidth = 7.8) => {
    if (pet.species === 'rabbit') {
      return (
        <g ref={bindRig('tail')} data-pivot={`${pivotX} ${pivotY}`}>
          <circle cx={pivotX} cy={pivotY} r="9" fill={p.belly} />
        </g>
      )
    }
    if (pet.species === 'hamster') {
      return (
        <g ref={bindRig('tail')} data-pivot={`${pivotX} ${pivotY}`}>
          <circle cx={pivotX} cy={pivotY} r="5.2" fill={p.belly} />
        </g>
      )
    }
    return (
      <g ref={bindRig('tail')} data-pivot={`${pivotX} ${pivotY}`}>
        <path
          d={pathD}
          fill="none"
          stroke={p.bodyDark}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    )
  }

  const renderHead = (
    cx: number,
    cy: number,
    expression: 'normal' | 'happy' | 'sleep' | 'open' | 'dizzy' = 'normal',
    tilt = 0,
    trackPupils = false,
  ) => (
    <g transform={tilt ? `rotate(${tilt} ${cx} ${cy})` : undefined}>
      <g ref={bindRig('leftEar')} data-pivot={`${cx - 10} ${cy - 8}`}>
        {renderLeftEar(cx, cy)}
      </g>
      <g ref={bindRig('rightEar')} data-pivot={`${cx + 10} ${cy - 8}`}>
        {renderRightEar(cx, cy)}
      </g>
      <ellipse cx={cx} cy={cy} rx="19.5" ry="17" fill={p.body} />
      {renderFace(cx, cy, expression, trackPupils)}
    </g>
  )

  const renderCoatAccent = (cx: number, cy: number, rx: number, ry: number) => {
    if (pet.id === 'orange-cat') {
      return (
        <g fill={p.accent} opacity={0.72}>
          <ellipse cx={cx - 4} cy={cy - ry * 0.3} rx="6" ry="2.2" />
          <ellipse cx={cx + 3} cy={cy + ry * 0.1} rx="5" ry="2" />
        </g>
      )
    }
    if (pet.species === 'hamster' || pet.species === 'rabbit') {
      return <ellipse cx={cx - 2} cy={cy + 3} rx={rx * 0.68} ry={ry * 0.68} fill={p.belly} />
    }
    if (pet.species === 'dachshund') {
      return <ellipse cx={cx - 8} cy={cy + 2} rx="6.5" ry="9" fill={p.belly} />
    }
    if (pet.species === 'retriever' || pet.species === 'dog') {
      return <ellipse cx={cx - 8} cy={cy + 1} rx="7.5" ry="10" fill={p.belly} opacity={0.85} />
    }
    return null
  }

  /** Every single pose is anchored cleanly inside viewBox 0 0 132 132 with zero CSS pivot bugs! */
  const renderPose = () => {
    switch (state) {
      case 'move':
        return (
          <g>
            {renderTail('M 90 83 C 103 82 106 66 96 50', 90, 83)}
            <g ref={bindRig('backPawR')} data-pivot="80 86">
              <path d="M 80 86 L 83 106" stroke={p.bodyDark} strokeWidth="9.2" strokeLinecap="round" />
            </g>
            <g ref={bindRig('backPawL')} data-pivot="55 86">
              <path d="M 55 86 L 52 106" stroke={p.bodyDark} strokeWidth="9.2" strokeLinecap="round" />
            </g>
            <ellipse cx="68" cy="79" rx="26.5" ry="17.5" fill={p.body} />
            {renderCoatAccent(68, 79, 24, 15)}
            <g ref={bindRig('frontPawR')} data-pivot="74 88">
              <path d="M 74 88 L 76 108" stroke={p.body} strokeWidth="9.5" strokeLinecap="round" />
              {pet.species === 'dachshund' && <circle cx="76" cy="108" r="4" fill={p.accent} />}
            </g>
            <g ref={bindRig('frontPawL')} data-pivot="50 86">
              <path d="M 50 86 L 49 107" stroke={p.body} strokeWidth="9.5" strokeLinecap="round" />
              {pet.species === 'dachshund' && <circle cx="49" cy="107" r="4" fill={p.accent} />}
            </g>
            {renderCollar(57, 71, 20)}
            {renderHead(57, 55, 'normal', -2, true)}
          </g>
        )

      case 'left_click':
        return (
          <g>
            {/* Seated body facing forward-left, tapping the ground with front-left paw */}
            {renderTail('M 84 96 C 102 97 107 87 99 76', 84, 96)}
            <ellipse cx="66" cy="87" rx="22" ry="19" fill={p.body} />
            {renderCoatAccent(66, 89, 18, 15)}
            {/* Planted back/right paw resting solidly on the ground */}
            <path d="M 75 91 L 78 106" stroke={p.bodyDark} strokeWidth="9.2" strokeLinecap="round" />
            <ellipse cx="78" cy="107.5" rx="6.2" ry="4" fill={pet.species === 'dachshund' ? p.accent : p.bodyDark} />
            {/* Front-left tapping paw pivoting cleanly from shoulder (55, 84) straight down to ground */}
            <g ref={bindRig('frontPawL')} data-pivot="55 84">
              <path d="M 55 84 L 46 105" stroke={p.body} strokeWidth="9.6" strokeLinecap="round" />
              <ellipse cx="45" cy="107" rx="6.4" ry="4.2" fill={pet.species === 'dachshund' ? p.accent : p.body} />
            </g>
            {renderCollar(65, 72, 21)}
            {renderHead(64, 56, 'normal', -4, true)}
          </g>
        )

      case 'right_click':
        return (
          <g>
            {/* Seated body facing forward-right, tapping the ground with opposite front-right paw */}
            {renderTail('M 48 96 C 30 97 25 87 33 76', 48, 96)}
            <ellipse cx="66" cy="87" rx="22" ry="19" fill={p.body} />
            {renderCoatAccent(66, 89, 18, 15)}
            {/* Planted left paw resting solidly on the ground */}
            <path d="M 57 91 L 54 106" stroke={p.bodyDark} strokeWidth="9.2" strokeLinecap="round" />
            <ellipse cx="54" cy="107.5" rx="6.2" ry="4" fill={pet.species === 'dachshund' ? p.accent : p.bodyDark} />
            {/* Front-right tapping paw pivoting cleanly from shoulder (77, 84) straight down to ground */}
            <g ref={bindRig('frontPawR')} data-pivot="77 84">
              <path d="M 77 84 L 86 105" stroke={p.body} strokeWidth="9.6" strokeLinecap="round" />
              <ellipse cx="87" cy="107" rx="6.4" ry="4.2" fill={pet.species === 'dachshund' ? p.accent : p.body} />
            </g>
            {renderCollar(67, 72, 21)}
            {renderHead(68, 56, 'normal', 4, true)}
          </g>
        )

      case 'middle_click':
        return (
          <g>
            {renderTail('M 82 94 C 95 98 103 88 94 75', 82, 94)}
            <ellipse cx="67" cy="82" rx="20" ry="19.5" fill={p.body} />
            {renderCoatAccent(67, 82, 17, 17)}
            <g ref={bindRig('frontPawL')} data-pivot="50 74">
              <path d="M 50 74 L 33 58" stroke={p.body} strokeWidth="9.8" strokeLinecap="round" />
            </g>
            <g ref={bindRig('frontPawR')} data-pivot="82 74">
              <path d="M 82 74 L 97 58" stroke={p.body} strokeWidth="9.8" strokeLinecap="round" />
            </g>
            <ellipse cx="59" cy="100" rx="6.2" ry="7.6" fill={p.bodyDark} />
            <ellipse cx="75" cy="100" rx="6.2" ry="7.6" fill={p.bodyDark} />
            {renderCollar(66, 68, 20)}
            {renderHead(66, 52, 'happy', 0, false)}
          </g>
        )

      case 'drag_yarn':
        return (
          <g>
            {/* Dynamic playful lunge / batting crouch reaching right toward the yarn ball (matching video!) */}
            {renderTail('M 91 71 C 99 54 108 46 104 34', 91, 71, 7.6)}
            {/* Stretched low playful back */}
            <path
              d="M 42 94 C 49 78 70 67 88 70 C 98 72 98 86 89 94 C 74 99 56 99 42 94 Z"
              fill={p.body}
            />
            {renderCoatAccent(74, 82, 18, 11)}
            {/* Hind legs braced back */}
            <g ref={bindRig('backPawR')} data-pivot="88 86">
              <path d="M 88 86 L 98 106" stroke={p.bodyDark} strokeWidth="9.2" strokeLinecap="round" />
              <ellipse cx="99" cy="107" rx="5.5" ry="3.8" fill={pet.species === 'dachshund' ? p.accent : p.bodyDark} />
            </g>
            <g ref={bindRig('backPawL')} data-pivot="80 88">
              <path d="M 80 88 L 87 107" stroke={p.body} strokeWidth="8.8" strokeLinecap="round" />
            </g>
            {/* Reaching front batting paws stretched forward toward the ball */}
            <g ref={bindRig('frontPawL')} data-pivot="52 90">
              <path d="M 52 90 L 28 95" stroke={p.body} strokeWidth="9.8" strokeLinecap="round" />
              <circle cx="27" cy="95" r="4.8" fill={pet.species === 'dachshund' ? p.accent : p.body} />
            </g>
            <g ref={bindRig('frontPawR')} data-pivot="58 93">
              <path d="M 58 93 L 34 105" stroke={p.bodyDark} strokeWidth="9.2" strokeLinecap="round" />
              <circle cx="33" cy="105" r="4.6" fill={pet.species === 'dachshund' ? p.accent : p.bodyDark} />
            </g>
            {renderCollar(55, 78, 18)}
            {renderHead(50, 68, 'normal', -10, true)}
          </g>
        )

      case 'load':
        return (
          <g>
            {renderTail('M 82 102 C 98 104 107 100 104 97', 82, 102, 7)}
            <path
              d="M 46 104 C 45 79 54 66 66 66 C 79 66 87 80 87 104 C 87 108 46 108 46 104 Z"
              fill={p.body}
            />
            {renderCoatAccent(66, 89, 17, 15)}
            <ellipse cx="58" cy="104" rx="7" ry="4" fill={pet.species === 'dachshund' ? p.accent : p.body} />
            <ellipse cx="74" cy="104" rx="7" ry="4" fill={pet.species === 'dachshund' ? p.accent : p.body} />
            {renderCollar(66, 70, 21)}
            {renderHead(66, 55, 'normal', 0, true)}
            {/* Forehead spinner inside explicit centered group using native SVG rotation */}
            <g transform="translate(66 45)">
              <g>
                {!paused && (
                  <animateTransform
                    attributeName="transform"
                    type="rotate"
                    from="0"
                    to="360"
                    dur="1.1s"
                    repeatCount="indefinite"
                  />
                )}
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => (
                  <circle
                    key={deg}
                    cx={Math.cos((deg * Math.PI) / 180) * 5.2}
                    cy={Math.sin((deg * Math.PI) / 180) * 5.2}
                    r={idx === 0 ? 1.5 : 1.1}
                    fill={pet.id === 'black-cat' ? '#FFFFFF' : '#231E1A'}
                    opacity={0.22 + (idx / 7) * 0.78}
                  />
                ))}
              </g>
            </g>
          </g>
        )

      case 'scroll':
        return (
          <g ref={bindRig('scrollBall')} data-pivot="66 76">
            {/* Compact front-facing tucked spherical roly-poly ball:
                - X-axis scroll rotates the whole ball CW/CCW around (66, 76)
                - Y-axis scroll smoothly rolls the face & fur-back band vertically INSIDE clipPath (true 3D sphere illusion!) */}
            {/* Subtle tail peeking out slightly behind the lower edge */}
            {pet.species === 'rabbit' ? (
              <circle cx="88" cy="84" r="6.5" fill={p.belly} />
            ) : pet.species === 'hamster' ? (
              <circle cx="86" cy="85" r="4.2" fill={p.belly} />
            ) : (
              <path
                d="M 85 83 C 96 81 97 70 89 65"
                fill="none"
                stroke={p.bodyDark}
                strokeWidth="6.2"
                strokeLinecap="round"
              />
            )}

            {/* Symmetrical ears coupled smoothly to the Y-axis spherical tumble */}
            <g ref={bindRig('scrollEars')}>
            {pet.species === 'cat' && (
              <g>
                <path d="M 48 63 L 49 46 L 62 54 Z" fill={p.earOuter} stroke={p.earOuter} strokeWidth="2.5" strokeLinejoin="round" />
                <path d="M 51 59 L 51.5 51 L 59 55.5 Z" fill={p.earInner} />
                <path d="M 84 63 L 83 46 L 70 54 Z" fill={p.earOuter} stroke={p.earOuter} strokeWidth="2.5" strokeLinejoin="round" />
                <path d="M 81 59 L 80.5 51 L 73 55.5 Z" fill={p.earInner} />
              </g>
            )}
            {pet.species === 'rabbit' && (
              <g>
                <ellipse cx="56" cy="48" rx="5.2" ry="13.5" transform="rotate(-18 56 48)" fill={p.earOuter} />
                <ellipse cx="56" cy="49" rx="2.4" ry="8.5" transform="rotate(-18 56 49)" fill={p.earInner} />
                <ellipse cx="76" cy="48" rx="5.2" ry="13.5" transform="rotate(18 76 48)" fill={p.earOuter} />
                <ellipse cx="76" cy="49" rx="2.4" ry="8.5" transform="rotate(18 76 49)" fill={p.earInner} />
              </g>
            )}
            {pet.species === 'hamster' && (
              <g>
                <circle cx="51" cy="57" r="6.4" fill={p.earOuter} />
                <circle cx="51" cy="57" r="3.4" fill={p.earInner} />
                <circle cx="81" cy="57" r="6.4" fill={p.earOuter} />
                <circle cx="81" cy="57" r="3.4" fill={p.earInner} />
              </g>
            )}
            {pet.species === 'pug' && (
              <g>
                <path d="M 56 54 L 41 61 L 47 72 Z" fill={p.earOuter} stroke={p.earOuter} strokeWidth="2.2" strokeLinejoin="round" />
                <path d="M 76 54 L 91 61 L 85 72 Z" fill={p.earOuter} stroke={p.earOuter} strokeWidth="2.2" strokeLinejoin="round" />
              </g>
            )}
            {(pet.species === 'dog' || pet.species === 'retriever' || pet.species === 'dachshund') && (
              <g>
                <ellipse cx="44" cy="70" rx="6.2" ry={pet.species === 'dachshund' ? 14 : 11.5} transform="rotate(16 44 70)" fill={p.earOuter} />
                <ellipse cx="88" cy="70" rx="6.2" ry={pet.species === 'dachshund' ? 14 : 11.5} transform="rotate(-16 88 70)" fill={p.earOuter} />
              </g>
            )}
            </g>

            {/* Spherical ball base */}
            <circle cx="66" cy="76" r="24" fill={p.body} />

            {/* Clipped 3D-illusion Y-axis rolling face + fur-back stripes */}
            <g clipPath={`url(#${ballClipId})`}>
              {/* Soft back/fur stripe band that cycles past during vertical Y-axis somersaults */}
              <g ref={bindRig('scrollBackBand')} opacity="0">
                <path d="M 40 72 Q 66 64 92 72" fill="none" stroke={pet.id === 'black-cat' ? '#3E3731' : p.bodyDark} strokeWidth="4.2" strokeLinecap="round" opacity="0.6" />
                <path d="M 40 81 Q 66 88 92 81" fill="none" stroke={pet.id === 'black-cat' ? '#3E3731' : p.bodyDark} strokeWidth="3.2" strokeLinecap="round" opacity="0.45" />
                {pet.id === 'orange-cat' && (
                  <>
                    <path d="M 42 66 Q 66 59 90 66" fill="none" stroke={p.accent} strokeWidth="3.6" strokeLinecap="round" />
                    <path d="M 42 78 Q 66 72 90 78" fill="none" stroke={p.accent} strokeWidth="3.6" strokeLinecap="round" />
                  </>
                )}
              </g>

              {/* Front face + chest + paws that slide smoothly up/down around the sphere */}
              <g ref={bindRig('scrollFace')}>
                <ellipse
                  cx="66"
                  cy="86"
                  rx="15.5"
                  ry="9.5"
                  fill={p.belly}
                  opacity={pet.id === 'black-cat' ? 0.34 : 0.85}
                />

                {pet.id === 'orange-cat' && (
                  <g fill={p.accent} opacity={0.85}>
                    <rect x="64.6" y="54.5" width="2.8" height="6" rx="1.4" />
                    <rect x="59" y="56" width="2.4" height="5" rx="1.2" transform="rotate(-14 59 56)" />
                    <rect x="70.6" y="56" width="2.4" height="5" rx="1.2" transform="rotate(14 70.6 56)" />
                  </g>
                )}
                {pet.species === 'dachshund' && (
                  <g fill={p.accent}>
                    <ellipse cx="58.5" cy="64" rx="2.5" ry="1.35" />
                    <ellipse cx="73.5" cy="64" rx="2.5" ry="1.35" />
                  </g>
                )}
                {pet.species === 'pug' && (
                  <>
                    <path d="M 60 61 Q 66 59 72 61" stroke={p.bodyDark} strokeWidth="1.2" fill="none" strokeLinecap="round" />
                    <ellipse cx="66" cy="77.5" rx="9" ry="6.8" fill={p.accent} />
                  </>
                )}
                {pet.species === 'hamster' && (
                  <>
                    <circle cx="53.5" cy="75.5" r="4" fill={p.cheek} opacity={0.82} />
                    <circle cx="78.5" cy="75.5" r="4" fill={p.cheek} opacity={0.82} />
                  </>
                )}
                {pet.species === 'rabbit' && (
                  <>
                    <circle cx="54.5" cy="75.5" r="3" fill={p.cheek} opacity={0.78} />
                    <circle cx="77.5" cy="75.5" r="3" fill={p.cheek} opacity={0.78} />
                  </>
                )}

                {(pet.species === 'cat' || pet.species === 'hamster' || pet.species === 'rabbit') && (
                  <g stroke={pet.id === 'black-cat' ? '#4E443C' : p.bodyDark} strokeWidth="1" strokeLinecap="round" opacity={0.48}>
                    <path d="M 52 75 L 43.5 73.5" />
                    <path d="M 52 78 L 44 79" />
                    <path d="M 80 75 L 88.5 73.5" />
                    <path d="M 80 78 L 88 79" />
                  </g>
                )}

                {pet.id === 'black-cat' ? (
                  <>
                    <ellipse cx="58" cy="70.5" rx="4.7" ry="5.9" fill={p.eye} />
                    <ellipse cx="74" cy="70.5" rx="4.7" ry="5.9" fill={p.eye} />
                    <ellipse cx="58" cy="70.5" rx="2.1" ry="3.7" fill={p.eyePupil} />
                    <ellipse cx="74" cy="70.5" rx="2.1" ry="3.7" fill={p.eyePupil} />
                    <circle cx="56.8" cy="68.5" r="1.05" fill="#FFFFFF" opacity={0.92} />
                    <circle cx="72.8" cy="68.5" r="1.05" fill="#FFFFFF" opacity={0.92} />
                  </>
                ) : (
                  <>
                    <circle cx="58.5" cy="70.5" r={pet.species === 'pug' ? 3.5 : 3.1} fill={p.eye} />
                    <circle cx="73.5" cy="70.5" r={pet.species === 'pug' ? 3.5 : 3.1} fill={p.eye} />
                    <circle cx="57.4" cy="69.4" r="1.15" fill="#FFFFFF" opacity={0.95} />
                    <circle cx="72.4" cy="69.4" r="1.15" fill="#FFFFFF" opacity={0.95} />
                    <ellipse
                      cx="66"
                      cy="76"
                      rx={pet.species === 'dog' || pet.species === 'pug' || pet.species === 'retriever' || pet.species === 'dachshund' ? 3.1 : 2.3}
                      ry={pet.species === 'dog' || pet.species === 'pug' || pet.species === 'retriever' || pet.species === 'dachshund' ? 2.1 : 1.6}
                      fill={p.nose}
                    />
                    <path
                      d="M 62.6 78.6 Q 66 81.2 69.4 78.6"
                      stroke={pet.species === 'pug' ? '#1A1310' : '#4B3730'}
                      strokeWidth="1.25"
                      strokeLinecap="round"
                      fill="none"
                    />
                  </>
                )}

                <ellipse cx="56" cy="92.5" rx="6" ry="4.4" fill={pet.species === 'dachshund' ? p.accent : p.bodyDark} />
                <ellipse cx="76" cy="92.5" rx="6" ry="4.4" fill={pet.species === 'dachshund' ? p.accent : p.bodyDark} />
              </g>

              {/* Soft sphere shading rim for crisp 3D depth */}
              <circle cx="57" cy="65" r="16" fill="#FFFFFF" opacity={pet.id === 'black-cat' ? 0.08 : 0.14} />
              <circle cx="66" cy="76" r="24" fill="none" stroke="#000000" strokeOpacity={0.08} strokeWidth="3" />
            </g>
          </g>
        )

      case 'volume':
        return (
          <g>
            {renderTail('M 84 96 C 102 96 108 88 102 79', 84, 96, 7.2)}
            <ellipse cx="67" cy="86" rx="21.5" ry="19.5" fill={p.body} />
            {renderCoatAccent(67, 86, 18, 16)}
            <path d="M 55 95 L 54 107" stroke={p.bodyDark} strokeWidth="9" strokeLinecap="round" />
            <path d="M 73 95 L 75 107" stroke={p.body} strokeWidth="9.5" strokeLinecap="round" />
            {renderCollar(63, 72, 20)}
            {renderHead(61, 58, 'open', -10, false)}
          </g>
        )

      case 'shake_gently':
        return (
          <g>
            {renderTail('M 82 95 C 94 98 100 84 92 73', 82, 95, 7.2)}
            <ellipse cx="67" cy="84" rx="20.5" ry="19.5" fill={p.body} />
            {renderCoatAccent(67, 84, 17, 15)}
            <path d="M 58 95 L 57 107" stroke={p.bodyDark} strokeWidth="8.8" strokeLinecap="round" />
            <path d="M 76 95 L 77 107" stroke={p.body} strokeWidth="8.8" strokeLinecap="round" />
            {renderCollar(66, 70, 20)}
            {renderHead(66, 55, 'happy', 0, false)}
          </g>
        )

      case 'shake_hard':
        return (
          <g>
            {renderTail('M 90 95 C 106 96 112 91 106 87', 90, 95, 6.8)}
            <g ref={bindRig('frontPawL')} data-pivot="56 80">
              <path d="M 56 80 L 50 56" stroke={p.body} strokeWidth="8.8" strokeLinecap="round" />
            </g>
            <g ref={bindRig('frontPawR')} data-pivot="66 78">
              <path d="M 66 78 L 65 55" stroke={p.bodyDark} strokeWidth="8.8" strokeLinecap="round" />
            </g>
            <g ref={bindRig('backPawL')} data-pivot="77 80">
              <path d="M 77 80 L 82 58" stroke={p.body} strokeWidth="8.8" strokeLinecap="round" />
            </g>
            <g ref={bindRig('backPawR')} data-pivot="85 83">
              <path d="M 85 83 L 94 64" stroke={p.bodyDark} strokeWidth="8.2" strokeLinecap="round" />
            </g>
            <ellipse cx="70" cy="88" rx="25" ry="14" fill={p.body} />
            <ellipse cx="70" cy="83" rx="17" ry="8" fill={p.belly} opacity={pet.id === 'black-cat' ? 0.45 : 0.9} />
            {/* Properly anchored upside-down dizzy head */}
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
            {pet.species !== 'rabbit' && pet.species !== 'hamster' && (
              <g ref={bindRig('tail')} data-pivot="92 92">
                <path d="M 92 92 C 98 106 72 109 50 103" fill="none" stroke={p.bodyDark} strokeWidth="7.2" strokeLinecap="round" />
              </g>
            )}
            {pet.species === 'rabbit' && <circle cx="95" cy="92" r="7.5" fill={p.belly} />}
            {renderHead(54, 83, 'sleep', -6, false)}
          </g>
        )
    }
  }

  const renderFourPointStar = (cx: number, cy: number, s: number, fill: string, cls: string) => (
    <g className={paused ? undefined : cls} style={pauseStyle}>
      <path
        d={`M ${cx} ${cy - s} Q ${cx + s * 0.16} ${cy - s * 0.16} ${cx + s} ${cy} Q ${cx + s * 0.16} ${cy + s * 0.16} ${cx} ${cy + s} Q ${cx - s * 0.16} ${cy + s * 0.16} ${cx - s} ${cy} Q ${cx - s * 0.16} ${cy - s * 0.16} ${cx} ${cy - s} Z`}
        fill={fill}
        stroke="#FFFFFF"
        strokeWidth="1.2"
        strokeLinejoin="round"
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
        <defs>
          <filter
            id={filterId}
            x="-32%"
            y="-32%"
            width="164%"
            height="164%"
            colorInterpolationFilters="sRGB"
          >
            <feMorphology in="SourceAlpha" operator="dilate" radius={radius} result="dilated" />
            <feFlood floodColor="#FFFFFF" floodOpacity="1" result="white" />
            <feComposite in="white" in2="dilated" operator="in" result="outline" />
            <feMerge>
              <feMergeNode in="outline" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <clipPath id={ballClipId}>
            <circle cx="66" cy="76" r="24" />
          </clipPath>
        </defs>

        {/* Cozy sage-cream oval nap cushion (fresh Pawsy palette, distinct from original yellow oval) */}
        {state === 'rest' && showRestCushion && (
          <g>
            <ellipse cx="66" cy="100" rx="46" ry="16" fill="#DCEBE5" />
            <ellipse cx="66" cy="99" rx="42" ry="13.5" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity="0.7" />
          </g>
        )}

        {/* Internal ground shadow for thumbnail/modal cards */}
        {!hideGroundShadow && state !== 'rest' && (
          <ellipse
            cx="67"
            cy={state === 'middle_click' ? 114 : 110}
            rx={state === 'shake_hard' ? 36 : state === 'drag_yarn' ? 32 : state === 'middle_click' ? 22 : 27}
            ry="5.6"
            fill="rgba(48, 34, 18, 0.1)"
          />
        )}

        {/* Unified white die-cut sticker pet layer — flipped cleanly via native SVG transform */}
        <g
          className={miniAnimClass}
          style={pauseStyle}
        >
          <g
            filter={`url(#${filterId})`}
            className={proceduralRig ? 'sticker-hero-shadow' : 'sticker-mini-shadow'}
          >
            <g transform={facingLeft && state !== 'scroll' && state !== 'left_click' && state !== 'right_click' ? 'translate(132 0) scale(-1 1)' : undefined}>
              {renderPose()}
            </g>
          </g>
        </g>

        {/* Crisp speed-arc swoosh FX around spinning scroll ball */}
        {state === 'scroll' && (
          <g
            ref={bindRig('scrollSwoosh')}
            fill="none"
            strokeLinecap="round"
            opacity={paused ? 0 : 0.72}
          >
            <path d="M 32 76 A 34 34 0 0 1 56 43" stroke="#FF7A59" strokeWidth="2.4" />
            <path d="M 100 76 A 34 34 0 0 1 76 109" stroke="#F5B73B" strokeWidth="2.2" />
          </g>
        )}

        {/* Concentric sound-wave ring FX radiating around speech bubble on volume */}
        {state === 'volume' && !paused && (
          <g fill="none" stroke="#FF7A59" strokeWidth="1.8" strokeLinecap="round">
            <path d="M 14 14 Q 9 22 14 30" className="anim-sound-wave" />
            <path d="M 112 14 Q 117 22 112 30" className="anim-sound-wave" />
          </g>
        )}

        {/* Sparkle burst FX on middle-click joyful hop */}
        {state === 'middle_click' && !paused && (
          <g>
            <path d="M 28 44 L 30 49 L 35 51 L 30 53 L 28 58 L 26 53 L 21 51 L 26 49 Z" fill="#F5B73B" className="anim-sparkle-1" />
            <path d="M 104 42 L 106 46 L 110 48 L 106 50 L 104 54 L 102 50 L 98 48 L 102 46 Z" fill="#FF7A59" className="anim-sparkle-2" />
            <circle cx="40" cy="30" r="2.6" fill="#5BB5A2" className="anim-sparkle-2" />
            <circle cx="94" cy="30" r="2.2" fill="#F5B73B" className="anim-sparkle-1" />
          </g>
        )}

        {/* Playful motion swoosh lines when batting yarn */}
        {state === 'drag_yarn' && !paused && (
          <g stroke="#FF7A59" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.65">
            <path d="M 16 92 Q 20 82 28 80" className="anim-sparkle-1" />
            <path d="M 108 66 Q 114 72 111 82" stroke="#F5B73B" className="anim-sparkle-2" />
          </g>
        )}

        {/* Upright subtle ground tap ripple under tapping paw */}
        {(state === 'left_click' || state === 'right_click') && (
          <ellipse
            cx={state === 'left_click' ? 45 : 87}
            cy="110"
            rx="11"
            ry="3.6"
            fill="none"
            stroke="#FF7A59"
            strokeWidth="1.6"
            opacity={paused ? 0.45 : 0.7}
            className={paused ? undefined : 'anim-tap-ripple'}
          />
        )}

        {/* Upright non-mirrored state overlays */}
        {state === 'shake_gently' && (
          <g stroke="#C6B9AB" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.95">
            <path d="M 28 60 Q 23 68 28 76" />
            <path d="M 22 63 Q 18 68 22 73" />
            <path d="M 105 60 Q 110 68 105 76" />
            <path d="M 111 63 Q 115 68 111 73" />
            <circle cx="38" cy="39" r="2.6" fill="#FF7A59" stroke="none" opacity="0.75" />
            <circle cx="96" cy="43" r="2.2" fill="#F5B73B" stroke="none" opacity="0.8" />
          </g>
        )}

        {state === 'shake_hard' && (
          <g>
            {renderFourPointStar(44, 41, 8.8, '#F5B73B', 'anim-star-1')}
            {renderFourPointStar(66, 26, 7.6, '#FF7A59', 'anim-star-2')}
            {renderFourPointStar(87, 42, 7.2, '#F7CD5B', 'anim-star-3')}
          </g>
        )}

        {state === 'rest' && (
          <g fill="#5C5248" fontWeight="700" fontFamily="Fredoka, sans-serif">
            <text x="80" y="70" fontSize="13.5" className={paused ? undefined : 'anim-zzz-1'} opacity={paused ? 0.65 : undefined}>z</text>
            <text x="90" y="57" fontSize="16.5" className={paused ? undefined : 'anim-zzz-2'} opacity={paused ? 0.8 : undefined}>Z</text>
            <text x="100" y="45" fontSize="12" className={paused ? undefined : 'anim-zzz-3'} opacity={paused ? 0.55 : undefined}>z</text>
          </g>
        )}

        {state === 'volume' && (
          <g className={paused ? undefined : 'anim-bubble'}>
            <path
              d="M 30 9 H 96 C 103 9 108 14 108 21.5 C 108 29 103 34 96 34 H 67 L 60 42 L 56 34 H 30 C 23 34 18 29 18 21.5 C 18 14 23 9 30 9 Z"
              fill="#FFFFFF"
              stroke="#231E1A"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <text
              x="63"
              y="26.2"
              textAnchor="middle"
              fontSize={pet.soundText.length > 5 ? '11.2' : '13'}
              fontWeight="800"
              letterSpacing="0.02em"
              fill="#FF7A59"
              fontFamily="Fredoka, sans-serif"
            >
              {pet.soundText}
            </text>
          </g>
        )}
      </svg>
    </div>
  )
}
