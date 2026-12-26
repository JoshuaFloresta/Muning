import { StickyNote, X } from 'lucide-react'
import { useEffect } from 'react'
import type { PetConfig } from '../types/pet'

interface FilePreviewModalProps {
  open: boolean
  pet: PetConfig
  noteValue: string
  onNoteChange: (val: string) => void
  onClose: () => void
}

/**
 * Cozy editable sticky-note window opened by double-clicking the desk note card.
 */
export function FilePreviewModal({
  open,
  pet,
  noteValue,
  onNoteChange,
  onClose,
}: FilePreviewModalProps) {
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#231E1A]/22 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-modal-title"
      onClick={onClose}
    >
      <div
        className="anim-modal-in w-full max-w-[380px] overflow-hidden rounded-3xl bg-[#FFF6D9] shadow-[0_22px_58px_rgba(48,34,18,0.18)] ring-1 ring-[#E4CE8F]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E8D59C] bg-[#FBF0C9] px-5 py-3">
          <div className="flex items-center gap-2 text-[13px] font-bold text-[#6E5623]">
            <StickyNote className="h-4 w-4 text-[#C79B32]" />
            <span id="note-modal-title">{pet.name}’s desk note</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close note"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#7D6530] hover:bg-black/[0.07]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <textarea
          value={noteValue}
          onChange={(e) => onNoteChange(e.target.value)}
          rows={6}
          aria-label="Edit pet desk note"
          className="w-full resize-none bg-transparent px-5 py-4 font-mono text-[13px] leading-relaxed text-[#4A3B1E] focus:outline-none"
        />
      </div>
    </div>
  )
}
