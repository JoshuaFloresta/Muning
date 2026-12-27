import { Cookie, Keyboard, MousePointer2, Sparkles, X } from 'lucide-react'
import { useEffect } from 'react'
import type { PetConfig } from '../types/pet'
import { PetAvatar } from './sprites/PetAvatar'

interface GetAppModalProps {
  open: boolean
  pet: PetConfig
  onClose: () => void
}

export function GetAppModal({ open, pet, onClose }: GetAppModalProps) {
  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#231E1A]/30 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pawsy-guide-title"
      onClick={onClose}
    >
      <div
        className="anim-modal-in w-full max-w-[440px] overflow-hidden rounded-[28px] bg-[#F9F9F9] shadow-[0_24px_70px_rgba(17,17,17,0.16)] ring-1 ring-[#111111]/8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#111111]/[0.06] bg-white px-6 pt-5 pb-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F4C430]/20 ring-2 ring-[#F4C430]">
              <PetAvatar pet={pet} size={36} />
            </div>
            <div>
              <h2 id="pawsy-guide-title" className="font-display text-[20px] font-bold tracking-[-0.02em] text-[#231E1A]">
                Pawsy Desk Pet
              </h2>
              <p className="text-[12.5px] text-[#756A5E]">Cozy procedural sticker companion</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#756A5E] hover:bg-[#231E1A]/[0.07] hover:text-[#231E1A]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="space-y-3.5 px-6 py-5 text-[13px] text-[#52483F]">
          <div className="rounded-2xl bg-white p-4 space-y-2 ring-1 ring-[#231E1A]/[0.05]">
            <div className="flex items-center gap-2 font-bold text-[#231E1A]">
              <MousePointer2 className="h-3.5 w-3.5 text-[#FF7A59]" />
              Play interactions
            </div>
            <ul className="space-y-1.5 pl-4 list-disc text-[#6B5F53]">
              <li>Left, right & middle click anywhere on the desk mat</li>
              <li>Scroll the wheel for a proportional bouncy loaf</li>
              <li>Wiggle gently to purr & spawn hearts; shake fast to get dizzy</li>
              <li>Drag the coral yarn ball or double-click the sticky note to edit</li>
            </ul>
          </div>

          <div className="rounded-2xl bg-white p-4 space-y-2 ring-1 ring-[#231E1A]/[0.05]">
            <div className="flex items-center gap-2 font-bold text-[#231E1A]">
              <Keyboard className="h-3.5 w-3.5 text-[#5BB5A2]" />
              Shortcuts
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[12px] text-[#6B5F53]">
              <span className="flex items-center gap-1.5"><kbd className="rounded bg-[#F2ECE3] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#231E1A]">T</kbd> <Cookie className="h-3 w-3 text-[#FF7A59]" /> Toss treat</span>
              <span><kbd className="rounded bg-[#F2ECE3] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#231E1A]">V</kbd> Voice bubble</span>
              <span><kbd className="rounded bg-[#F2ECE3] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#231E1A]">M</kbd> Mute / SFX</span>
              <span><kbd className="rounded bg-[#F2ECE3] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#231E1A]">L</kbd> Load · <kbd className="rounded bg-[#F2ECE3] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#231E1A]">R</kbd> Nap</span>
            </div>
          </div>

          <p className="text-[12px] text-[#807366] leading-relaxed px-1">
            Tip: Your existing companion <strong className="text-[#231E1A]">Muning</strong> Electron desktop app stays intact right beside this web studio.
          </p>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#F4C430] px-5 py-2.5 text-[13.5px] font-bold text-[#111111] shadow-[0_3px_10px_rgba(244,196,48,0.28)] transition-colors hover:bg-[#E7B622]"
            >
              <Sparkles className="h-4 w-4" />
              Back to mat
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
