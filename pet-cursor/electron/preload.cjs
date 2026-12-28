const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('pawsyDesktop', {
  isElectron: true,
  setOverlayMode: (enabled) => ipcRenderer.invoke('pawsy:set-overlay', Boolean(enabled)),
  getOverlayMode: () => ipcRenderer.invoke('pawsy:get-overlay'),
  syncPet: (petId) => ipcRenderer.send('pawsy:sync-pet', petId),
  onOverlayChanged: (callback) => {
    const listener = (_event, enabled) => callback(Boolean(enabled))
    ipcRenderer.on('pawsy:overlay-changed', listener)
    return () => ipcRenderer.removeListener('pawsy:overlay-changed', listener)
  },
  onCursorPoint: (callback) => {
    const listener = (_event, pt) => callback(pt)
    ipcRenderer.on('pawsy:cursor', listener)
    return () => ipcRenderer.removeListener('pawsy:cursor', listener)
  },
  onPetChanged: (callback) => {
    const listener = (_event, petId) => callback(petId)
    ipcRenderer.on('pawsy:pet-changed', listener)
    return () => ipcRenderer.removeListener('pawsy:pet-changed', listener)
  },
})
