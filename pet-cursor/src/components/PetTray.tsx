import { PET_PRESETS } from '../config/pets'
import type { PetConfig, PetId } from '../types/pet'
import { PetAvatar } from './sprites/PetAvatar'

interface PetTrayProps {
  activePet: PetConfig
  onSelectPet: (petId: PetId) => void
}

/**
 * Floating vertical companion switcher docked on the left edge (desktop),
 * gracefully switching to a compact horizontal pill on small viewports.
 * Distinct spatial architecture from the original Cat Cursor top-right bar.
 */
export function PetTray({ activePet, onSelectPet }: PetTrayProps) {
  return (
    <>
      {/* Desktop Left Vertical Frosted Tray */}
      <nav
        aria-label="Choose pet companion"
        className="glass-pill fixed left-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center gap-1.5 rounded-full p-2 md:flex"
      >
        {PET_PRESETS.map((pet) => {
          const isActive = pet.id === activePet.id
          return (
            <button
              key={pet.id}
              type="button"
              onClick={() => onSelectPet(pet.id)}
              aria-label={`Switch companion to ${pet.name}`}
              aria-pressed={isActive}
              className={`group relative flex h-10.5 w-10.5 cursor-pointer items-center justify-center rounded-full transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C430] ${
                isActive
                  ? 'anim-switch-pop bg-[#F4C430]/18 ring-[2.5px] ring-[#F4C430] shadow-[0_3px_10px_rgba(244,196,48,0.26)]'
                  : 'hover:bg-[#111111]/[0.05] hover:scale-105'
              }`}
            >
              <PetAvatar pet={pet} size={31} />
              {/* Slide-out pet name tooltip */}
              <span className="pointer-events-none absolute left-[calc(100%+12px)] whitespace-nowrap rounded-full bg-[#231E1A] px-2.5 py-1 text-[11.5px] font-semibold text-[#FAF6F0] opacity-0 shadow-md transition-all duration-150 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0">
                {pet.name}
              </span>
            </button>
          )
        })}
      </nav>

      {/* Mobile / Narrow Horizontal Pill */}
      <nav
        aria-label="Choose pet companion"
        className="glass-pill dock-scroll fixed left-1/2 top-[72px] z-30 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-full p-1.5 md:hidden"
      >
        {PET_PRESETS.map((pet) => {
          const isActive = pet.id === activePet.id
          return (
            <button
              key={pet.id}
              type="button"
              onClick={() => onSelectPet(pet.id)}
              aria-label={`Switch companion to ${pet.name}`}
              aria-pressed={isActive}
              className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-all duration-150 ${
                isActive
                  ? 'bg-[#F4C430]/20 ring-2 ring-[#F4C430]'
                  : 'hover:bg-[#111111]/[0.05]'
              }`}
            >
              <PetAvatar pet={pet} size={27} />
            </button>
          )
        })}
      </nav>
    </>
  )
}
