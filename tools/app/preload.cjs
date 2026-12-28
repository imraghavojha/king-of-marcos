const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktop', {
  quit: () => ipcRenderer.send('quit'),
  /** Says whether the game fills the screen. With an answer in hand it changes that, and the app remembers it. */
  fullscreen: on => ipcRenderer.invoke('fullscreen', on),
});

// A desktop key event can reach the page while Chromium is still holding the mouse.
// Releasing it triggers the game's existing pause handler, including its co-op rules.
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.pointerLockElement) {
    event.preventDefault();
    document.exitPointerLock();
  }
}, true);
