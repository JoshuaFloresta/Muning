const { app, BrowserWindow, Tray, Menu, screen, nativeImage, ipcMain } = require('electron');

let win, tray, timer, hook;
const state = { color: 'orange', size: 1, sound: false, paused: false };
const SIZE = 160;

function send(channel, data) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, data);
}

function createWindow() {
  win = new BrowserWindow({
    width: SIZE, height: SIZE, frame: false, transparent: true, resizable: false,
    focusable: false, skipTaskbar: true, hasShadow: false, alwaysOnTop: true,
    webPreferences: { nodeIntegration: true, contextIsolation: false, backgroundThrottling: false }
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(true); // clicks pass through to apps underneath
  win.loadFile('index.html');
  win.webContents.on('did-finish-load', () => send('settings', state));
}

// The cat walks toward a spot just below and right of the pointer.
let pos = null;
function tick() {
  if (state.paused) return;
  const c = screen.getCursorScreenPoint();
  const target = { x: c.x + 30, y: c.y + 20 };
  if (!pos) pos = { ...target };
  const dx = target.x - pos.x, dy = target.y - pos.y;
  const dist = Math.hypot(dx, dy);
  const step = Math.min(dist, Math.max(3, dist * 0.08));
  if (dist > 2) { pos.x += dx / dist * step; pos.y += dy / dist * step; }
  win.setBounds({ x: Math.round(pos.x - SIZE / 2), y: Math.round(pos.y - SIZE / 2), width: SIZE, height: SIZE });
  send('move', { moving: dist > 4, dx });
}

function trayIcon() {
  const n = 16, buf = Buffer.alloc(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const head = Math.hypot(x - 7.5, y - 9) < 6;
    const ears = y >= 1 && y < 6 && (Math.abs(x - 3.5) < y / 2 || Math.abs(x - 11.5) < y / 2);
    if (head || ears) buf.set([40, 140, 240, 255], (y * n + x) * 4); // BGRA
  }
  return nativeImage.createFromBitmap(buf, { width: n, height: n });
}

function buildMenu() {
  const set = (key, value) => { state[key] = value; send('settings', state); };
  const radio = (key, label, value) => ({ label, type: 'radio', checked: state[key] === value, click: () => set(key, value) });
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Colour', submenu: ['orange', 'black', 'gray', 'white'].map(c => radio('color', c, c)) },
    { label: 'Size', submenu: [radio('size', 'Small', 0.7), radio('size', 'Medium', 1), radio('size', 'Large', 1.3)] },
    { label: 'Sounds', type: 'checkbox', checked: state.sound, click: i => set('sound', i.checked) },
    { label: 'Pause', type: 'checkbox', checked: state.paused, click: i => set('paused', i.checked) },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() }
  ]));
}

app.whenReady().then(() => {
  createWindow();
  tray = new Tray(trayIcon());
  tray.setToolTip('Muning');
  buildMenu();
  timer = setInterval(tick, 16);
  try { // global click detection; the cat still works without it
    hook = require('uiohook-napi').uIOhook;
    hook.on('mousedown', () => send('click'));
    hook.start();
  } catch (e) { console.warn('Click detection unavailable:', e.message); }
});

app.on('will-quit', () => { clearInterval(timer); if (hook) hook.stop(); });
