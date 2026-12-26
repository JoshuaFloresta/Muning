# Pawsy — Cozy Interactive Desk Pet

A high-frame-rate interactive desktop-mat pet companion built with **React**, **TypeScript**, **Vite**, and **Tailwind CSS v4**, featuring a procedural multi-part SVG rig, critically damped spring physics, custom cursor, pooled particles, and synthesized Web Audio sound effects.

## Run locally

```bash
cd pet-cursor
npm install
npm run dev
```

Build & lint:

```bash
npm run build
npm run lint
```

## Key Features

- **8 Companions** (left-edge vertical frosted tray): Black Cat, Orange Cat, Brown Dog, Pug, Dachshund, Golden Retriever, Hamster, and Rabbit.
- **11 Priority FSM States** (bottom capsule with smoothly sliding selector pill; only the active state animates): `Move`, `Tap L` (ground tap), `Tap R` (ground tap), `Hop`, `Yarn` (playful lunge & batting around coral yarn ball), `Load`, `Scroll` (dual-axis spherical ball tumble + X-axis wheel roll), `Voice`, `Purr`, `Dizzy`, and `Nap`.
- **Interactive Props**: Coral knitted yarn ball with rolling rotation & short wavy string, editable taped sticky desk note (`pawsy-note.txt`), and species-specific **Treat** toy (`T` key).
- **Custom Tactile Cursor & Action FX**: Zero-re-render coral dot + halo cursor (expands over draggable props), pooled fading paw-print trail, dust puffs, floor tap ripples, sparkle bursts, sound-wave arcs, scroll speed swooshes, and orbiting dizzy stars.
- **Web Audio API Synthesizer**: Species-appropriate meow, bark, pug arf, hamster squeak, rabbit thump, purr, and dizzy wobble honoring global mute (`M` key).
- **Animation Atlas & Sprite Sheet Adapter**: Open **Atlas** to inspect all 11 live poses, adjust play/pause, or copy the JSON template to drop in external PNG/WebP sprite sheets via CSS `steps()`.

## Module Layout

- `src/types/pet.ts` — Typed `PetState` FSM union, priorities, `PetConfig`, `SpriteSheetConfig`, and `PetRigRefs`.
- `src/config/states.ts` & `src/config/pets.ts` — State registry and 8 pet presets.
- `src/hooks/usePetPhysics.ts` — `requestAnimationFrame` spring-damper physics, native SVG rigging, shake ring buffer, spherical scroll tumble, paw-print & dust particle pools.
- `src/components/PetSprite.tsx` — Multi-part rigged die-cut sticker SVG renderer + PNG/WebP sprite sheet adapter.
- `src/components/CustomCursor.tsx` — GPU-composited desk-mat cursor.
- `src/components/PlaygroundProps.tsx` — Yarn ball, short Bezier string, taped sticky note, and treat stickers.
- `src/components/TopBar.tsx`, `src/components/PetTray.tsx`, `src/components/StateDock.tsx`, `src/components/SpriteSheetModal.tsx`, `src/components/GetAppModal.tsx`, `src/components/FilePreviewModal.tsx`.
- `src/utils/sound.ts` — Zero-asset Web Audio API synthesizer.
