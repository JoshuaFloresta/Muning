import type { MutableRefObject, PointerEvent as ReactPointerEvent } from 'react'
import type { PetConfig } from '../types/pet'

interface YarnStringOverlayProps {
  stringRef: MutableRefObject<SVGPathElement | null>
  outlineRef: MutableRefObject<SVGPathElement | null>
}

/**
 * Full-viewport dynamic cubic Bezier yarn string anchored firmly into the yarn ball rim.
 */
export function YarnStringOverlay({ stringRef, outlineRef }: YarnStringOverlayProps) {
  return (
    <svg
      className="pointer-events-none fixed inset-0 z-10 h-full w-full overflow-visible"
      aria-hidden="true"
    >
      <path
        ref={outlineRef}
        d=""
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="8.5"
        strokeLinecap="round"
        style={{ filter: 'drop-shadow(0 3px 6px rgba(48,34,18,0.09))' }}
      />
      <path
        ref={stringRef}
        d=""
        fill="none"
        stroke="#E96D50"
        strokeWidth="3.3"
        strokeLinecap="round"
      />
    </svg>
  )
}

interface YarnBallPropProps {
  wheelRef: MutableRefObject<SVGGElement | null>
  dragging: boolean
  onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => void
}

/**
 * Die-cut coral-terracotta yarn ball prop with GPU-driven rolling rotation.
 */
export function YarnBallProp({ wheelRef, dragging, onPointerDown }: YarnBallPropProps) {
  return (
    <div
      role="button"
      tabIndex={0}
      data-pet-prop="true"
      aria-label="Draggable yarn ball — drag to play with your pet"
      title="Drag me!"
      onPointerDown={onPointerDown}
      onContextMenu={(e) => e.preventDefault()}
      className={`select-none touch-none rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A59] focus-visible:ring-offset-4 ${
        dragging ? 'cursor-none scale-105' : 'cursor-none hover:scale-105'
      } transition-transform duration-150`}
      style={{ width: 64, height: 64 }}
    >
      <svg
        viewBox="0 0 64 64"
        className="w-full h-full overflow-visible"
        style={{
          filter: dragging
            ? 'drop-shadow(0 14px 20px rgba(48,34,18,0.16)) drop-shadow(0 4px 6px rgba(48,34,18,0.08))'
            : 'drop-shadow(0 7px 14px rgba(48,34,18,0.11)) drop-shadow(0 2px 4px rgba(48,34,18,0.06))',
        }}
      >
        <circle cx="32" cy="32" r="26.5" fill="#FFFFFF" />
        <g ref={wheelRef} data-pivot="32 32">
          <circle cx="32" cy="32" r="22.5" fill="#F07A5B" />
          <circle cx="25" cy="24" r="13.5" fill="#FFA185" opacity="0.48" />
          <path
            d="M 12 40 A 22.5 22.5 0 0 0 52 39 A 26 16 0 0 1 12 40 Z"
            fill="#C75237"
            opacity="0.34"
          />
          <g stroke="#A63F29" strokeWidth="1.35" fill="none" strokeLinecap="round" opacity="0.65">
            <path d="M 13 21 C 22 29, 40 33, 53 25" />
            <path d="M 10 30 C 22 38, 40 40, 54 32" />
            <path d="M 15 40 C 25 45, 38 46, 50 41" />
            <path d="M 18 14 C 30 18, 43 28, 48 45" />
            <path d="M 27 10 C 36 16, 44 28, 44 49" />
            <path d="M 37 11 C 27 21, 19 34, 22 52" />
            <path d="M 24 13 C 15 23, 13 35, 18 47" />
          </g>
          <g stroke="#FFD4C4" strokeWidth="1.15" fill="none" strokeLinecap="round" opacity="0.72">
            <path d="M 14 24 C 23 31, 39 34, 51 27" />
            <path d="M 20 16 C 31 20, 42 29, 46 42" />
            <path d="M 35 13 C 27 21, 21 32, 22 45" />
          </g>
        </g>
      </svg>
    </div>
  )
}

interface FileIconPropProps {
  filename: string
  dragging: boolean
  onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => void
  onDoubleClick: () => void
}

/**
 * Taped cream sticky-note card (`pawsy-note.txt`) replacing the stark OS file icon.
 * Suppresses native context menu on right-click!
 */
export function FileIconProp({
  filename,
  dragging,
  onPointerDown,
  onDoubleClick,
}: FileIconPropProps) {
  return (
    <div
      role="button"
      tabIndex={0}
      data-pet-prop="true"
      aria-label={`Draggable note ${filename}. Double-click or press Enter to edit.`}
      title="Drag me · Double-click to read or edit note"
      onPointerDown={onPointerDown}
      onDoubleClick={onDoubleClick}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onDoubleClick()
        }
      }}
      className={`group relative flex flex-col items-center select-none touch-none rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A59] ${
        dragging ? 'cursor-none scale-105 rotate-0' : 'cursor-none -rotate-3 hover:rotate-0 hover:scale-105'
      } transition-transform duration-150`}
      style={{ width: 86 }}
    >
      {/* Cute pastel sage tape strip */}
      <span className="z-10 -mb-2 h-3.5 w-10 rounded-sm bg-[#CBE5DC]/85 shadow-[0_1px_2px_rgba(48,34,18,0.08)]" />
      <div
        className="flex w-full flex-col gap-1.5 rounded-xl bg-[#FFF6D9] px-3 pb-3 pt-3.5 ring-1 ring-[#E9D49B]"
        style={{
          boxShadow: dragging
            ? '0 14px 24px rgba(48,34,18,0.14), 0 4px 8px rgba(48,34,18,0.07)'
            : '0 8px 18px rgba(48,34,18,0.09), 0 2px 4px rgba(48,34,18,0.05)',
        }}
      >
        <div className="h-1.5 w-9 rounded-full bg-[#DFC57E]/75" />
        <div className="h-1.5 w-full rounded-full bg-[#E8D59C]/70" />
        <div className="h-1.5 w-12 rounded-full bg-[#E8D59C]/70" />
        <span className="mt-1 truncate text-[10px] font-bold tracking-[0.01em] text-[#7D6530]">
          {filename.replace('.txt', '')}
        </span>
      </div>
    </div>
  )
}

interface TreatPropProps {
  kind: PetConfig['treatEmoji']
  x: number
  y: number
}

/**
 * Cute die-cut sticker treat dropped by the "Toss treat" button (`T` key).
 */
export function TreatProp({ kind, x, y }: TreatPropProps) {
  return (
    <div
      className="anim-treat-drop pointer-events-none fixed left-0 top-0 z-10"
      style={{ left: x, top: y }}
      aria-hidden="true"
    >
      <svg
        width="44"
        height="44"
        viewBox="0 0 44 44"
        className="overflow-visible"
        style={{ filter: 'drop-shadow(0 6px 10px rgba(48,34,18,0.14))' }}
      >
        {kind === 'fish' && (
          <g>
            <path
              d="M 10 22 C 13 13, 25 12, 31 22 C 25 32, 13 31, 10 22 Z M 30 22 L 38 15 L 36 22 L 38 29 Z"
              fill="#72C1D4"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinejoin="round"
              paintOrder="stroke fill"
            />
            <circle cx="16.5" cy="20.5" r="1.8" fill="#1F3E48" />
          </g>
        )}
        {kind === 'bone' && (
          <g>
            <path
              d="M 12 18 A 4 4 0 1 1 14 26 H 30 A 4 4 0 1 1 32 18 H 12 Z"
              fill="#F3E5C8"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinejoin="round"
              paintOrder="stroke fill"
            />
            <circle cx="12" cy="18" r="3.6" fill="#F3E5C8" />
            <circle cx="12" cy="26" r="3.6" fill="#F3E5C8" />
            <circle cx="32" cy="18" r="3.6" fill="#F3E5C8" />
            <circle cx="32" cy="26" r="3.6" fill="#F3E5C8" />
          </g>
        )}
        {kind === 'seed' && (
          <g>
            <ellipse
              cx="22"
              cy="22"
              rx="10"
              ry="13"
              transform="rotate(-25 22 22)"
              fill="#6C6258"
              stroke="#FFFFFF"
              strokeWidth="4"
              paintOrder="stroke fill"
            />
            <path d="M 18 14 C 21 20, 23 26, 26 30" stroke="#EFE8DC" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </g>
        )}
        {kind === 'carrot' && (
          <g>
            <path d="M 27 12 C 30 8, 35 11, 31 15 M 29 14 C 34 14, 34 19, 29 17" stroke="#64B07A" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <path
              d="M 12 32 C 14 20, 21 12, 28 16 C 32 23, 24 30, 12 32 Z"
              fill="#F5863C"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinejoin="round"
              paintOrder="stroke fill"
            />
          </g>
        )}
      </svg>
    </div>
  )
}
