import { Monitor, MousePointerClick, X } from 'lucide-react'
import { useState } from 'react'
import type { PetConfig } from '../types/pet'
import { PetAvatar } from './sprites/PetAvatar'

interface CursorPromptModalProps {
  open: boolean
  pet: PetConfig
  isElectron: boolean
  onEnableCursor: (dontAskAgain: boolean) => void
  onKeepDefault: (dontAskAgain: boolean) => void
  onClose: () => void
}

/**
 * First-launch & on-demand prompt asking whether to use Pawsy as a cursor companion:
 * - Desktop app (Electron): enables transparent click-through always-on-top desktop overlay.
 * - Web browser: enables/disables Pawsy's glowing custom laser cursor inside the playground.
 */
export function CursorPromptModal({
  open,
  pet,
  isElectron,
  onEnableCursor,
  onKeepDefault,
  onClose,
}: CursorPromptModalProps) {
  const [dontAsk, setDontAsk] = useState(false)

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/35 p-4 backdrop-blur-[4px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cursor-prompt-title"
      onClick={onClose}
    >
      <div
        className="anim-modal-in relative w-full max-w-[440px] rounded-[28px] bg-[#F9F9F9] p-6 shadow-[0_28px_70px_rgba(17,17,17,0.2)] ring-1 ring-[#111111]/10"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close prompt"
          className="absolute right-4 top-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#756A5E] transition-colors hover:bg-[#111111]/[0.07] hover:text-[#111111]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-4 flex items-center gap-3.5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#F4C430]/25 ring-2 ring-[#F4C430]">
            <PetAvatar pet={pet} size={42} />
          </div>
          <div>
            <h2
              id="cursor-prompt-title"
              className="font-display text-[20px] font-bold leading-tight text-[#111111]"
            >
              {isElectron ? 'Use Pawsy on your desktop?' : 'Use Pawsy’s cursor?'}
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#756A5E]">
              {isElectron
                ? 'Let your pet chase your real cursor across all apps'
                : 'Enable the custom glowing laser dot inside Pawsy'}
            </p>
          </div>
        </div>

        <p className="rounded-2xl bg-white p-3.5 text-[13px] leading-relaxed text-[#4E443B] ring-1 ring-[#111111]/[0.06]">
          {isElectron ? (
            <>
              <strong>Desktop Cursor Mode</strong> turns Pawsy into a transparent, click-through
              overlay that follows your real mouse across Windows while letting every click pass
              right through to your apps. Press <kbd className="rounded bg-[#111111]/[0.07] px-1.5 py-0.5 font-mono text-[11px] font-bold">Ctrl+Shift+D</kbd> or right-click the system tray icon anytime to switch back.
            </>
          ) : (
            <>
              Choose <strong>Use Pawsy cursor</strong> to chase the glowing laser dot inside this
              playground. To have Pawsy roam across your whole Windows desktop over other apps,
              open the installed desktop app and enable <strong>Desktop Cursor Mode</strong>.
            </>
          )}
        </p>

        <label className="mt-4 flex cursor-pointer items-center gap-2 text-[12.5px] text-[#665B50] select-none">
          <input
            type="checkbox"
            checked={dontAsk}
            onChange={(e) => setDontAsk(e.target.checked)}
            className="h-4 w-4 cursor-pointer rounded accent-[#F4C430]"
          />
          <span>Don&apos;t ask again on startup</span>
        </label>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => onEnableCursor(dontAsk)}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#F4C430] px-4 py-2.5 text-[13.5px] font-bold text-[#111111] shadow-[0_4px_14px_rgba(244,196,48,0.35)] transition-all hover:bg-[#E7B622] active:scale-[0.98]"
          >
            {isElectron ? <Monitor className="h-4 w-4" /> : <MousePointerClick className="h-4 w-4" />}
            {isElectron ? 'Use on desktop' : 'Use Pawsy cursor'}
          </button>
          <button
            type="button"
            onClick={() => onKeepDefault(dontAsk)}
            className="inline-flex cursor-pointer items-center justify-center rounded-full bg-white px-4 py-2.5 text-[13px] font-semibold text-[#4E443B] ring-1 ring-[#111111]/10 transition-colors hover:bg-[#111111]/[0.05] hover:text-[#111111]"
          >
            {isElectron ? 'Stay in window' : 'Keep system arrow'}
          </button>
        </div>
      </div>
    </div>
  )
}
