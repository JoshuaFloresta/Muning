# Muning

A small cat that follows your mouse pointer. It walks, swats on click, rolls, naps and meows.

## Run it
1. Install Node.js (LTS).
2. In this folder: `npm install`
3. `npm start`

Use the tray (menu bar) icon to change colour and size, turn on sounds, pause or quit.

## Make an installer
`npm run dist` builds for the system you are on (Windows .exe, Mac .dmg, Linux AppImage). Output goes to `dist/`.

## Notes
- The cat walks beside your normal pointer. It does not replace it.
- Mac: allow Accessibility access so it can detect clicks.
- Linux: use an X11 session. Wayland does not let apps read the pointer position reliably.
