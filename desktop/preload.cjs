const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('muwebDesktop', { toggleFull: () => ipcRenderer.invoke('muweb:fullscreen'), quit: () => ipcRenderer.invoke('muweb:quit') });
