import { useEffect, useRef } from 'react'
import type { CursorTheme } from '../types/pet'

interface CustomCursorProps {
  disabled: boolean
  mode: 'default' | 'prop' | 'grabbing'
  theme: CursorTheme
}

/**
 * Crisp GPU-composited cursor dot / glowing laser pointer that stays detached
 * ahead of the chasing pet (zero React re-renders per frame).
 */
export function CustomCursor({ disabled, mode, theme }: CustomCursorProps) {
  const outerRef = useRef<HTMLDivElement | null>(null)
  const glowRef = useRef<HTMLDivElement | null>(null)
  const ringRef = useRef<HTMLDivElement | null>(null)
  const dotRef = useRef<HTMLDivElement | null>(null)
  const modeRef = useRef(mode)
  const disabledRef = useRef(disabled)
  const themeRef = useRef(theme)

  useEffect(() => {
    modeRef.current = mode
  }, [mode])
  useEffect(() => {
    disabledRef.current = disabled
  }, [disabled])
  useEffect(() => {
    themeRef.current = theme
  }, [theme])

  useEffect(() => {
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

    const animate = (now: number) => {
      const th = themeRef.current
      const isLaser = Boolean(th.isLaser)
      rx += (x - rx) * 0.28
      ry += (y - ry) * 0.28

      if (outerRef.current) {
        outerRef.current.style.opacity = visible && !disabledRef.current ? '1' : '0'
      }

      if (dotRef.current) {
        const dotScale = pressing ? 1.35 : modeRef.current === 'grabbing' ? 0.65 : isLaser ? 1.05 : 1
        dotRef.current.style.transform = `translate3d(${(x - 5).toFixed(1)}px, ${(y - 5).toFixed(1)}px, 0) scale(${dotScale})`
        dotRef.current.style.backgroundColor = isLaser ? '#FFFFFF' : th.color
        dotRef.current.style.boxShadow = isLaser
          ? `0 0 0 2.5px ${th.color}, 0 0 12px 3px ${th.glow}, 0 0 24px 6px ${th.glow}`
          : `0 0 0 2px #FFFFFF, 0 2px 6px rgba(17,17,17,0.22)`
      }

      if (glowRef.current) {
        const pulse = isLaser ? 1 + Math.sin(now * 0.018) * 0.14 : 1
        glowRef.current.style.opacity = isLaser ? (pressing ? '0.95' : '0.68') : '0'
        glowRef.current.style.transform = `translate3d(${(x - 18).toFixed(1)}px, ${(y - 18).toFixed(1)}px, 0) scale(${pulse.toFixed(3)})`
        glowRef.current.style.background = `radial-gradient(circle, ${th.glow} 0%, transparent 72%)`
      }

      if (ringRef.current) {
        const isProp = modeRef.current === 'prop'
        const isGrab = modeRef.current === 'grabbing'
        const baseScale = isGrab ? 1.18 : isProp ? 1.38 : pressing ? 0.72 : isLaser ? 0.88 : 1
        const breathe = isProp ? Math.sin(now * 0.006) * 0.05 : 0
        ringRef.current.style.transform = `translate3d(${(rx - 15).toFixed(1)}px, ${(ry - 15).toFixed(1)}px, 0) scale(${(baseScale + breathe).toFixed(3)})`
        ringRef.current.style.borderColor =
          isGrab || isProp || pressing || isLaser ? th.color : 'rgba(17, 17, 17, 0.24)'
        ringRef.current.style.opacity = isLaser && !isProp && !isGrab && !pressing ? '0.45' : '1'
        ringRef.current.style.backgroundColor = isGrab ? th.glow : isProp ? th.glow.replace(/0\.\d+\)/, '0.12)') : 'transparent'
      }

      rafId = requestAnimationFrame(animate)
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
    rafId = requestAnimationFrame(animate)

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
      {/* Ambient glowing halo (active in laser pointer mode) */}
      <div
        ref={glowRef}
        className="fixed left-0 top-0 h-[36px] w-[36px] rounded-full will-change-transform"
        style={{ opacity: 0 }}
      />
      {/* Trailing magnetic ring */}
      <div
        ref={ringRef}
        className="fixed left-0 top-0 h-[30px] w-[30px] rounded-full border-[1.75px] will-change-transform transition-[border-color,background-color] duration-150"
      />
      {/* Instant 1:1 glowing cursor/laser dot */}
      <div
        ref={dotRef}
        className="fixed left-0 top-0 h-[10px] w-[10px] rounded-full will-change-transform"
      />
    </div>
  )
}
