import type { PetConfig } from '../../types/pet'

interface PetAvatarProps {
  pet: PetConfig
  size?: number
  className?: string
}

/**
 * Circular head-portrait avatar used in the top-right Pet Switcher
 * and the top-left brand icon.
 */
export function PetAvatar({ pet, size = 34, className = '' }: PetAvatarProps) {
  const p = pet.palette

  const renderEars = () => {
    switch (pet.species) {
      case 'cat':
        return (
          <g>
            <path d="M 10 22 L 9 6 L 23 14 Z" fill={p.earOuter} stroke={p.earOuter} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M 12.5 18 L 12 10 L 19 14.5 Z" fill={p.earInner} />
            <path d="M 38 22 L 39 6 L 25 14 Z" fill={p.earOuter} stroke={p.earOuter} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M 35.5 18 L 36 10 L 29 14.5 Z" fill={p.earInner} />
          </g>
        )
      case 'rabbit':
        return (
          <g>
            <ellipse cx="18" cy="12" rx="4.5" ry="11" transform="rotate(-11 18 12)" fill={p.earOuter} />
            <ellipse cx="18" cy="12.5" rx="2.2" ry="7.2" transform="rotate(-11 18 12.5)" fill={p.earInner} />
            <ellipse cx="30" cy="12" rx="4.5" ry="11" transform="rotate(9 30 12)" fill={p.earOuter} />
            <ellipse cx="30" cy="12.5" rx="2.2" ry="7.2" transform="rotate(9 30 12.5)" fill={p.earInner} />
          </g>
        )
      case 'hamster':
        return (
          <g>
            <circle cx="12" cy="15" r="6" fill={p.earOuter} />
            <circle cx="12" cy="15" r="3.4" fill={p.earInner} />
            <circle cx="36" cy="15" r="6" fill={p.earOuter} />
            <circle cx="36" cy="15" r="3.4" fill={p.earInner} />
          </g>
        )
      case 'dachshund':
        return (
          <g>
            <path d="M 14 16 C 3 18 2 37 10 38 C 14 38 15 28 16 20 Z" fill={p.earOuter} />
            <path d="M 34 16 C 45 18 46 37 38 38 C 34 38 33 28 32 20 Z" fill={p.earOuter} />
          </g>
        )
      case 'pug':
        return (
          <g>
            <path d="M 17 13 L 4 17 L 9 28 Z" fill={p.earOuter} stroke={p.earOuter} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M 31 13 L 44 17 L 39 28 Z" fill={p.earOuter} stroke={p.earOuter} strokeWidth="2.4" strokeLinejoin="round" />
          </g>
        )
      case 'dog':
      case 'retriever':
        return (
          <g>
            <ellipse cx="10" cy="26" rx="6.2" ry="11.5" transform="rotate(20 10 26)" fill={p.earOuter} />
            <ellipse cx="38" cy="26" rx="6.2" ry="11.5" transform="rotate(-20 38 26)" fill={p.earOuter} />
          </g>
        )
    }
  }

  const isBlackCat = pet.id === 'black-cat'
  const isOrangeCat = pet.id === 'orange-cat'
  const isPug = pet.species === 'pug'
  const isDachshund = pet.species === 'dachshund'
  const isHamster = pet.species === 'hamster'
  const isRabbit = pet.species === 'rabbit'
  const isDog = pet.species === 'dog' || pet.species === 'retriever'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={`block shrink-0 ${className}`}
      aria-hidden="true"
    >
      {renderEars()}
      <ellipse cx="24" cy="27" rx={isHamster ? 17.5 : 15.5} ry={isHamster ? 14.5 : 13.5} fill={p.body} />

      {isOrangeCat && (
        <g fill={p.accent} opacity={0.85}>
          <rect x="22.8" y="14.5" width="2.4" height="5" rx="1.2" />
          <rect x="18" y="16" width="2.1" height="4.2" rx="1" transform="rotate(-14 18 16)" />
          <rect x="28" y="16" width="2.1" height="4.2" rx="1" transform="rotate(14 28 16)" />
        </g>
      )}

      {isDachshund && (
        <g fill={p.accent}>
          <ellipse cx="18" cy="20.5" rx="2.4" ry="1.3" />
          <ellipse cx="30" cy="20.5" rx="2.4" ry="1.3" />
        </g>
      )}

      {isPug && (
        <>
          <path d="M 18 19 Q 24 17 30 19" stroke={p.bodyDark} strokeWidth="1.2" fill="none" strokeLinecap="round" />
          <ellipse cx="24" cy="31.5" rx="8.8" ry="6.2" fill={p.accent} />
        </>
      )}

      {(isDog || isDachshund) && <ellipse cx="24" cy="32" rx="6.8" ry="4.8" fill={p.belly} />}
      {isOrangeCat && (
        <>
          <ellipse cx="24" cy="32" rx="6.2" ry="4" fill={p.belly} opacity={0.9} />
          <circle cx="15.8" cy="30.2" r="2.5" fill={p.cheek} opacity={0.62} />
          <circle cx="32.2" cy="30.2" r="2.5" fill={p.cheek} opacity={0.62} />
        </>
      )}
      {isHamster && (
        <>
          <ellipse cx="24" cy="32.5" rx="11.5" ry="7" fill={p.belly} />
          <circle cx="15" cy="30" r="3.6" fill={p.cheek} opacity={0.8} />
          <circle cx="33" cy="30" r="3.6" fill={p.cheek} opacity={0.8} />
        </>
      )}
      {isRabbit && (
        <>
          <circle cx="16.5" cy="30.5" r="2.6" fill={p.cheek} opacity={0.75} />
          <circle cx="31.5" cy="30.5" r="2.6" fill={p.cheek} opacity={0.75} />
        </>
      )}

      {isBlackCat ? (
        <>
          <ellipse cx="18.2" cy="26" rx="3.7" ry="4.9" fill={p.eye} />
          <ellipse cx="29.8" cy="26" rx="3.7" ry="4.9" fill={p.eye} />
          <ellipse cx="18.4" cy="26" rx="1.7" ry="3.1" fill={p.eyePupil} />
          <ellipse cx="30" cy="26" rx="1.7" ry="3.1" fill={p.eyePupil} />
          <circle cx="17.1" cy="23.9" r="1.05" fill="#FFFFFF" opacity={0.95} />
          <circle cx="19.4" cy="27.3" r="0.55" fill="#FFFFFF" opacity={0.75} />
          <circle cx="28.7" cy="23.9" r="1.05" fill="#FFFFFF" opacity={0.95} />
          <circle cx="31" cy="27.3" r="0.55" fill="#FFFFFF" opacity={0.75} />
        </>
      ) : (
        <>
          <circle cx="18.2" cy="25.5" r={isPug ? 3.1 : 2.75} fill={p.eye} />
          <circle cx="29.8" cy="25.5" r={isPug ? 3.1 : 2.75} fill={p.eye} />
          <circle cx="17.2" cy="24.4" r="1.05" fill="#FFFFFF" opacity={0.95} />
          <circle cx="19.1" cy="26.5" r="0.5" fill="#FFFFFF" opacity={0.72} />
          <circle cx="28.8" cy="24.4" r="1.05" fill="#FFFFFF" opacity={0.95} />
          <circle cx="30.7" cy="26.5" r="0.5" fill="#FFFFFF" opacity={0.72} />
          <ellipse cx="24" cy="30" rx={isDog || isPug || isDachshund ? 2.8 : 2} ry={isDog || isPug || isDachshund ? 2 : 1.5} fill={p.nose} />
          <path d="M 21 32.5 Q 24 35 27 32.5" stroke={isPug ? '#1A1310' : '#4B3730'} strokeWidth="1.2" strokeLinecap="round" fill="none" />
        </>
      )}
    </svg>
  )
}
