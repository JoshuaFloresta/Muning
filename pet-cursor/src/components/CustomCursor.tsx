import { useEffect, useRef } from 'react'

interface CustomCursorProps {
  /** Hide when any modal dialog is open */
  disabled: boolean
  /** Current hovered/active interaction mode */
  mode: 'default' | 'prop' | 'grabbing'
}

/**
 * Ultra-responsive GPU-composited custom desk-mat cursor (zero React re-renders per frame).
 * Automatically hides over interactive UI buttons/inputs/modals so native UX stays crisp.
 */
export function CustomCursor({ disabled, mode }: CustomCursorProps) {
  const outerRef = useRef<HTMLDivElement | null>(null)
  const ringRef = useRef<HTMLDivElement | null>(null)
  const dotRef = useRef<HTMLDivElement | null>(null)
  const modeRef = useRef(mode)
  const disabledRef = useRef(disabled)

  useEffect(() => {
    modeRef.current = mode
  }, [mode])
  useEffect(() => {
    disabledRef.current = disabled
  }, [disabled])

  useEffect(() => {
    // Only enable on devices with a real mouse/fine pointer
    if (typeof window === 'undefined' || !window.matchMedia('(pointer: fine)').matches) {
      return
    }

    let visible = false
    let pressing = false
    let x = -100
    let y = -100
    let rx = -100
    let ry = -100
    let rafId = 0

    const updateVisual = (now: number) => {
      rx += (x - rx) * 0.28
      ry += (y - ry) * 0.28

      if (outerRef.current) {
        outerRef.current.style.opacity = visible && !disabledRef.current ? '1' : '0'
      }
      if (dotRef.current) {
        const s = pressing ? 0.65 : modeRef.current === 'grabbing' ? 0.55 : 1
        dotRef.current.style.transform = `translate3d(${(x - 4).toFixed(1)}px, ${(y - 4).toFixed(1)}px, 0) scale(${s})`
      }
      if (ringRef.current) {
        const isProp = modeRef.current === 'prop'
        const isGrab = modeRef.current === 'grabbing'
        const baseScale = isGrab ? 1.18 : isProp ? 1.38 : pressing ? 0.78 : 1
        const breathe = isProp ? Math.sin(now * 0.006) * 0.05 : 0
        ringRef.current.style.transform = `translate3d(${(rx - 15).toFixed(1)}px, ${(ry - 15).toFixed(1)}px, 0) scale(${(baseScale + breathe).toFixed(3)})`
        ringRef.current.style.borderColor =
          isGrab || isProp ? 'rgba(255, 122, 89, 0.9)' : pressing ? 'rgba(255, 122, 89, 0.85)' : 'rgba(35, 30, 26, 0.28)'
        ringRef.current.style.backgroundColor =
          isGrab ? 'rgba(255, 122, 89, 0.14)' : isProp ? 'rgba(255, 122, 89, 0.08)' : 'transparent'
      }

      rafId = requestAnimationFrame(updateVisual)
    }

    const onMove = (e: PointerEvent) => {
      x = e.clientX
      y = e.clientY
      const el = e.target as HTMLElement | null
      const overChrome = Boolean(
        el?.closest('header, footer, nav, button, input, textarea, [role="dialog"]'),
      )
      const overProp = Boolean(el?.closest('[data-pet-prop="true"]'))
      visible = !overChrome || overProp
    }

    const onDown = () => {
      pressing = true
    }
    const onUp = () => {
      pressing = false
    }
    const onLeave = () => {
      visible = false
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    rafId = requestAnimationFrame(updateVisual)

    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      document.removeEventListener('pointerleave', onLeave)
      cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <div
      ref={outerRef}
      className="pointer-events-none fixed inset-0 z-[60] transition-opacity duration-150"
      style={{ opacity: 0 }}
      aria-hidden="true"
    >
      {/* Trailing soft halo ring */}
      <div
        ref={ringRef}
        className="fixed left-0 top-0 h-[30px] w-[30px] rounded-full border-[1.75px] will-change-transform transition-[border-color,background-color] duration-150"
      />
      {/* Instant 1:1 center pointer dot */}
      <div
        ref={dotRef}
        className="fixed left-0 top-0 h-[8px] w-[8px] rounded-full bg-[#FF7A59] ring-[1.5px] ring-white shadow-[0_1px_4px_rgba(35,30,26,0.28)] will-change-transform"
      />
    </div>
  )
}
