const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('blocoAPI', {
  togglePin: () => ipcRenderer.invoke('toggle-pin'),
  onPinChanged: (callback) => ipcRenderer.on('pin-changed', (_event, isPinned) => callback(isPinned)),
});
