import { Check, Code2, Copy, Pause, Play, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { PET_STATES } from '../config/states'
import type { PetConfig, PetState } from '../types/pet'
import { PetSprite } from './PetSprite'
import { PetAvatar } from './sprites/PetAvatar'

interface SpriteSheetModalProps {
  open: boolean
  pet: PetConfig
  onClose: () => void
  onTestState: (state: PetState) => void
}

/**
 * Upgraded warm Pawsy "Animation Atlas" modal displaying all 11 live animated
 * states, FSM priorities, and copyable JSON config for external sprite sheets.
 */
export function SpriteSheetModal({ open, pet, onClose, onTestState }: SpriteSheetModalProps) {
  const [paused, setPaused] = useState(false)
  const [showJson, setShowJson] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  if (!open) return null

  const sheetTemplate = {
    petId: pet.id,
    src: `/sprites/${pet.id}.webp`,
    frameWidth: 128,
    frameHeight: 128,
    columns: 12,
    rows: 4,
    states: Object.fromEntries(PET_STATES.map((s) => [s.id, s.sheetCoords])),
  }

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(sheetTemplate, null, 2))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard fallback ignored
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#231E1A]/30 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="atlas-title"
      onClick={onClose}
    >
      <div
        className="anim-modal-in flex max-h-[88vh] w-full max-w-[940px] flex-col overflow-hidden rounded-[28px] bg-[#FAF6F0] shadow-[0_24px_70px_rgba(35,30,26,0.2)] ring-1 ring-[#231E1A]/8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#231E1A]/[0.07] bg-white/90 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FFF1E6] ring-2 ring-[#FF7A59]">
              <PetAvatar pet={pet} size={31} />
            </div>
            <div>
              <h2 id="atlas-title" className="font-display text-[18px] font-bold tracking-[-0.015em] text-[#231E1A]">
                {pet.name} — Animation Atlas
              </h2>
              <p className="text-[12.5px] text-[#756A5E]">
                11 priority FSM states · Click any tile to play it on the desk mat
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaused((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#F2ECE3] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#3C332B] transition-colors hover:bg-[#E7DED1]"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {paused ? 'Play' : 'Pause'}
            </button>
            <button
              type="button"
              onClick={() => setShowJson((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
                showJson ? 'bg-[#231E1A] text-[#FAF6F0]' : 'bg-[#F2ECE3] text-[#3C332B] hover:bg-[#E7DED1]'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              Adapter JSON
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close atlas modal"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#756A5E] transition-colors hover:bg-[#231E1A]/[0.07] hover:text-[#231E1A]"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-6">
          {showJson ? (
            <div className="rounded-2xl bg-[#231E1A] p-5 text-[12.5px] text-[#F5EFE6]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-white">Drop-in Sprite Sheet Adapter</p>
                  <p className="text-[11.5px] text-[#C5B9AB]">
                    Add as <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#F5B73B]">spriteSheet</code> in{' '}
                    <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#F5B73B]">src/config/pets.ts</code>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#FF7A59] px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#F36947]"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy JSON'}
                </button>
              </div>
              <pre className="overflow-x-auto rounded-xl bg-black/30 p-4 leading-relaxed">
                <code>{JSON.stringify(sheetTemplate, null, 2)}</code>
              </pre>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4">
              {PET_STATES.map((stateCfg) => (
                <button
                  key={stateCfg.id}
                  type="button"
                  onClick={() => {
                    onTestState(stateCfg.id)
                    onClose()
                  }}
                  className="group flex cursor-pointer flex-col items-center rounded-2xl bg-white p-3.5 text-center shadow-[0_2px_8px_rgba(48,34,18,0.05)] ring-1 ring-[#231E1A]/[0.05] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_10px_22px_rgba(48,34,18,0.09)] hover:ring-[#FF7A59]/50"
                >
                  <div className="desk-mat-bg mb-2.5 flex h-[96px] w-full items-center justify-center rounded-xl ring-1 ring-[#231E1A]/[0.04]">
                    <PetSprite pet={pet} state={stateCfg.id} size={86} paused={paused} />
                  </div>
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className="flex items-center gap-1.5 text-[13px] font-bold text-[#231E1A]">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: stateCfg.dotColor }}
                      />
                      {stateCfg.label}
                    </span>
                    <span className="rounded-full bg-[#F3ECE2] px-2 py-0.5 text-[10px] font-bold text-[#6E6256]">
                      P{stateCfg.priority}
                    </span>
                  </div>
                  <span className="mt-1 line-clamp-2 w-full text-left text-[11px] leading-snug text-[#7C7064]">
                    {stateCfg.triggerHint} · {stateCfg.sheetCoords.frames}f @ {stateCfg.sheetCoords.fps}fps
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
