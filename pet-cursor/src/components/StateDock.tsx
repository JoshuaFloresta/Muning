import { useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { PET_STATES } from '../config/states'
import type { PetConfig, PetState } from '../types/pet'
import { PetSprite } from './PetSprite'

interface StateDockProps {
  activePet: PetConfig
  activeState: PetState
  onSelectState: (state: PetState) => void
  onHoverState?: (state: PetState | null) => void
}

/**
 * Floating frosted bottom command capsule with a smoothly sliding active selector pill.
 * Inactive tiles remain completely still so only the executed/selected action animates!
 */
export function StateDock({
  activePet,
  activeState,
  onSelectState,
  onHoverState,
}: StateDockProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [pill, setPill] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 76,
    ready: false,
  })

  useLayoutEffect(() => {
    const activeIndex = PET_STATES.findIndex((s) => s.id === activeState)
    const btn = itemRefs.current[activeIndex]
    const container = containerRef.current
    if (!btn || !container) return

    const update = () => {
      setPill({
        left: btn.offsetLeft,
        width: btn.offsetWidth,
        ready: true,
      })
    }
    update()

    // Ensure the active tab scrolls nicely into view on narrow screens
    const targetScrollLeft = btn.offsetLeft - container.clientWidth / 2 + btn.offsetWidth / 2
    if (container.scrollWidth > container.clientWidth + 4) {
      container.scrollTo({ left: Math.max(0, targetScrollLeft), behavior: 'smooth' })
    }

    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [activeState])

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const nextIndex =
        e.key === 'ArrowRight'
          ? (index + 1) % PET_STATES.length
          : (index - 1 + PET_STATES.length) % PET_STATES.length
      itemRefs.current[nextIndex]?.focus()
    }
  }

  return (
    <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-4 select-none sm:px-6 sm:pb-5">
      <div
        ref={containerRef}
        role="toolbar"
        aria-label="Pet animation states"
        className="glass-pill dock-scroll pointer-events-auto relative flex max-w-full items-center gap-1 overflow-x-auto rounded-[28px] p-1.5 sm:gap-1.5 sm:p-2"
      >
        {/* Sliding active selector pill */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1.5 bottom-1.5 left-0 rounded-[20px] bg-[#FFF0E6] ring-1 ring-[#FF7A59]/35 shadow-[0_3px_12px_rgba(255,122,89,0.18)] sm:top-2 sm:bottom-2"
          style={{
            width: pill.width,
            transform: `translate3d(${pill.left}px, 0, 0)`,
            opacity: pill.ready ? 1 : 0,
            transition: pill.ready
              ? 'transform 300ms cubic-bezier(0.34, 1.32, 0.5, 1), width 240ms ease, opacity 180ms ease'
              : 'none',
          }}
        />

        {PET_STATES.map((stateCfg, index) => {
          const isActive = activeState === stateCfg.id
          return (
            <button
              key={stateCfg.id}
              ref={(el) => {
                itemRefs.current[index] = el
              }}
              type="button"
              onClick={() => onSelectState(stateCfg.id)}
              onMouseEnter={() => onHoverState?.(stateCfg.id)}
              onMouseLeave={() => onHoverState?.(null)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              aria-label={`${stateCfg.label}: ${stateCfg.description}`}
              aria-pressed={isActive}
              title={`${stateCfg.label} — ${stateCfg.triggerHint}`}
              className={`group relative z-10 flex w-[68px] shrink-0 cursor-pointer flex-col items-center gap-0.5 rounded-[20px] px-1 py-1.5 transition-transform duration-150 sm:w-[76px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A59] ${
                isActive ? '-translate-y-0.5' : 'hover:-translate-y-0.5'
              }`}
            >
              <div className="flex h-[50px] w-[54px] items-center justify-center sm:h-[56px] sm:w-[58px]">
                <PetSprite
                  pet={activePet}
                  state={stateCfg.id}
                  size={54}
                  outlineRadius={2.2}
                  showRestCushion={stateCfg.id === 'rest'}
                  paused={!isActive}
                />
              </div>
              <span
                className={`flex items-center gap-1 whitespace-nowrap text-[11px] leading-none tracking-[-0.01em] transition-colors ${
                  isActive
                    ? 'font-bold text-[#231E1A]'
                    : 'font-medium text-[#756A5E] group-hover:text-[#231E1A]'
                }`}
              >
                {isActive && (
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: stateCfg.dotColor }}
                  />
                )}
                {stateCfg.shortLabel}
              </span>
            </button>
          )
        })}
      </div>
    </footer>
  )
}
