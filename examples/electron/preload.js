// Electron preload — safely bridge the formatter into the renderer.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('jsonApi', {
  format: (text) => ipcRenderer.invoke('json:format', text),
});
