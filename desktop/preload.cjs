// The one thing the game may ask of its window: full screen, and to be closed.
const { contextBridge, ipcRenderer } = require('electron');
let full = ipcRenderer.sendSync('full?'); ipcRenderer.on('full', (_e, on) => { full = on; });
contextBridge.exposeInMainWorld('hlwApp', { full: on => ipcRenderer.send('full', !!on), isFull: () => full, quit: () => ipcRenderer.send('quit') });
