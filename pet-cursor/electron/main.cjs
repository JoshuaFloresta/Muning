const path = require('node:path')
const fs = require('node:fs')
const { app, BrowserWindow, Menu, Tray, globalShortcut, ipcMain, nativeImage, screen, shell } = require('electron')

let mainWindow = null
let overlayWindow = null
let tray = null
let cursorTimer = null
let isQuitting = false
let overlayEnabled = false
let activePetId = 'black-cat'

const APP_ID = 'com.pawsy.deskpet'
const DEV_URL = process.env.PAWSY_DEV_URL || ''

const PET_MENU_ITEMS = [
  ['black-cat', 'Black Cat'],
  ['orange-cat', 'Orange Cat'],
  ['brown-dog', 'Brown Dog'],
  ['pug', 'Pug'],
  ['dachshund', 'Dachshund'],
  ['golden-retriever', 'Golden Retriever'],
  ['hamster', 'Hamster'],
  ['rabbit', 'Rabbit'],
]

function getIconPath() {
  const ico = path.join(__dirname, 'icon.ico')
  const png = path.join(__dirname, 'icon.png')
  if (process.platform === 'win32' && fs.existsSync(ico)) return ico
  if (fs.existsSync(png)) return png
  return undefined
}

function getPreloadPath() {
  return path.join(__dirname, 'preload.cjs')
}

function loadAppContent(win, extraQuery = {}) {
  if (DEV_URL) {
    const u = new URL(DEV_URL)
    for (const [k, v] of Object.entries(extraQuery)) u.searchParams.set(k, v)
    win.loadURL(u.toString())
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'), { query: extraQuery })
  }
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1240,
    height: 800,
    minWidth: 880,
    minHeight: 580,
    show: false,
    title: 'Pawsy — Desk Pet',
    backgroundColor: '#F9F9F9',
    autoHideMenuBar: true,
    icon: getIconPath(),
    webPreferences: {
      preload: getPreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  mainWindow.setMenuBarVisibility(false)
  loadAppContent(mainWindow)

  mainWindow.once('ready-to-show', () => {
    if (!overlayEnabled) {
      mainWindow?.show()
      mainWindow?.focus()
    }
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url).catch(() => {})
    }
    return { action: 'deny' }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

function stopCursorPolling() {
  if (cursorTimer !== null) {
    clearInterval(cursorTimer)
    cursorTimer = null
  }
}

function startCursorPolling() {
  stopCursorPolling()
  let lastX = -9999
  let lastY = -9999
  let lastSentAt = 0
  cursorTimer = setInterval(() => {
    if (!overlayWindow || overlayWindow.isDestroyed() || !overlayEnabled) {
      stopCursorPolling()
      return
    }
    const now = Date.now()
    const pt = screen.getCursorScreenPoint()
    const bounds = overlayWindow.getBounds()
    const rx = Math.round(pt.x - bounds.x)
    const ry = Math.round(pt.y - bounds.y)
    if (rx !== lastX || ry !== lastY || now - lastSentAt > 160) {
      lastX = rx
      lastY = ry
      lastSentAt = now
      overlayWindow.webContents.send('pawsy:cursor', { x: rx, y: ry })
    }
  }, 16)
}

function createOverlayWindow() {
  const { bounds } = screen.getPrimaryDisplay()
  overlayWindow = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    transparent: true,
    frame: false,
    hasShadow: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    focusable: false,
    alwaysOnTop: true,
    backgroundColor: '#00000000',
    icon: getIconPath(),
    webPreferences: {
      preload: getPreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  overlayWindow.setAlwaysOnTop(true, 'screen-saver')
  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
  overlayWindow.setIgnoreMouseEvents(true, { forward: true })

  loadAppContent(overlayWindow, { overlay: '1', pet: activePetId })

  overlayWindow.once('ready-to-show', () => {
    if (overlayEnabled && overlayWindow && !overlayWindow.isDestroyed()) {
      overlayWindow.showInactive()
      overlayWindow.setIgnoreMouseEvents(true, { forward: true })
      startCursorPolling()
    }
  })

  overlayWindow.on('closed', () => {
    stopCursorPolling()
    overlayWindow = null
  })
}

function setOverlayMode(nextEnabled) {
  overlayEnabled = Boolean(nextEnabled)

  if (overlayEnabled) {
    if (!overlayWindow || overlayWindow.isDestroyed()) {
      createOverlayWindow()
    } else {
      const { bounds } = screen.getPrimaryDisplay()
      overlayWindow.setBounds(bounds)
      overlayWindow.setAlwaysOnTop(true, 'screen-saver')
      overlayWindow.setIgnoreMouseEvents(true, { forward: true })
      overlayWindow.showInactive()
      overlayWindow.webContents.send('pawsy:pet-changed', activePetId)
      startCursorPolling()
    }
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.hide()
      mainWindow.webContents.send('pawsy:overlay-changed', true)
    }
  } else {
    stopCursorPolling()
    if (overlayWindow && !overlayWindow.isDestroyed()) {
      overlayWindow.hide()
    }
    if (!mainWindow || mainWindow.isDestroyed()) {
      createMainWindow()
    } else {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.show()
      mainWindow.focus()
      mainWindow.webContents.send('pawsy:overlay-changed', false)
    }
  }

  rebuildTrayMenu()
  return overlayEnabled
}

function syncPetEverywhere(petId) {
  activePetId = petId
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('pawsy:pet-changed', petId)
  }
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.webContents.send('pawsy:pet-changed', petId)
  }
  rebuildTrayMenu()
}

function toggleAlwaysOnTop() {
  if (!mainWindow || mainWindow.isDestroyed()) return
  mainWindow.setAlwaysOnTop(!mainWindow.isAlwaysOnTop())
  rebuildTrayMenu()
}

function showMainWindow() {
  if (overlayEnabled) {
    setOverlayMode(false)
    return
  }
  if (!mainWindow || mainWindow.isDestroyed()) {
    createMainWindow()
    return
  }
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
}

function rebuildTrayMenu() {
  if (!tray) return
  const onTop = Boolean(mainWindow && !mainWindow.isDestroyed() && mainWindow.isAlwaysOnTop())
  const menu = Menu.buildFromTemplate([
    {
      label: overlayEnabled ? 'Return to Playground Window' : 'Open Pawsy Playground',
      click: () => showMainWindow(),
    },
    {
      label: 'Desktop Cursor Mode (Overlay)',
      type: 'checkbox',
      checked: overlayEnabled,
      accelerator: 'CommandOrControl+Shift+D',
      click: () => setOverlayMode(!overlayEnabled),
    },
    {
      label: 'Always on Top (Window)',
      type: 'checkbox',
      checked: onTop,
      enabled: !overlayEnabled,
      accelerator: 'CommandOrControl+Shift+T',
      click: () => toggleAlwaysOnTop(),
    },
    { type: 'separator' },
    {
      label: 'Switch Pet',
      submenu: PET_MENU_ITEMS.map(([id, name]) => ({
        label: name,
        type: 'radio',
        checked: activePetId === id,
        click: () => syncPetEverywhere(id),
      })),
    },
    { type: 'separator' },
    {
      label: 'Quit Pawsy',
      click: () => {
        isQuitting = true
        stopCursorPolling()
        app.quit()
      },
    },
  ])
  tray.setContextMenu(menu)
}

function createTray() {
  const iconPath = path.join(__dirname, 'icon.png')
  if (!fs.existsSync(iconPath)) return
  const img = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 })
  tray = new Tray(img)
  tray.setToolTip('Pawsy — Desk Pet (Ctrl+Shift+D for Desktop Cursor Mode)')
  tray.on('click', () => showMainWindow())
  tray.on('double-click', () => setOverlayMode(!overlayEnabled))
  rebuildTrayMenu()
}

// Single-instance lock so launching twice focuses existing instance
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => showMainWindow())

  ipcMain.handle('pawsy:set-overlay', (_event, enabled) => setOverlayMode(Boolean(enabled)))
  ipcMain.handle('pawsy:get-overlay', () => overlayEnabled)
  ipcMain.on('pawsy:sync-pet', (_event, petId) => {
    if (typeof petId === 'string' && PET_MENU_ITEMS.some(([id]) => id === petId)) {
      activePetId = petId
      if (overlayWindow && !overlayWindow.isDestroyed()) {
        overlayWindow.webContents.send('pawsy:pet-changed', petId)
      }
      rebuildTrayMenu()
    }
  })

  app.whenReady().then(() => {
    if (process.platform === 'win32') {
      app.setAppUserModelId(APP_ID)
    }

    createMainWindow()
    createTray()

    screen.on('display-metrics-changed', () => {
      if (overlayWindow && !overlayWindow.isDestroyed()) {
        overlayWindow.setBounds(screen.getPrimaryDisplay().bounds)
      }
    })

    globalShortcut.register('CommandOrControl+Shift+T', () => {
      if (!overlayEnabled && mainWindow?.isFocused()) toggleAlwaysOnTop()
    })
    globalShortcut.register('CommandOrControl+Shift+D', () => {
      setOverlayMode(!overlayEnabled)
    })

    app.on('activate', () => {
      if (!mainWindow && !overlayWindow) {
        createMainWindow()
      } else {
        showMainWindow()
      }
    })
  })

  app.on('will-quit', () => {
    stopCursorPolling()
    globalShortcut.unregisterAll()
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin' || isQuitting) {
      app.quit()
    }
  })
}
