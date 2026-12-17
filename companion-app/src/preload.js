const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('lumo', {
  chat: t => ipcRenderer.invoke('chat', t), state: () => ipcRenderer.invoke('state'),
  setPersonality: p => ipcRenderer.invoke('setPersonality', p), forget: () => ipcRenderer.invoke('forget'),
  launch: n => ipcRenderer.invoke('launch', n)
});
