'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('glassDock', {
  isNative: true,
  platform: process.platform,
  getStatus: () => ipcRenderer.invoke('native:status'),
  setWifi: (on) => ipcRenderer.invoke('native:wifi', !!on),
  setBluetooth: (on) => ipcRenderer.invoke('native:bt', !!on),
  setVolume: (v) => ipcRenderer.invoke('native:volume', Number(v)),
  setMuted: (m) => ipcRenderer.invoke('native:mute', !!m),
  setBrightness: (v) => ipcRenderer.invoke('native:brightness', Number(v)),
  power: (action) => ipcRenderer.invoke('native:power', String(action)),
  capture: () => ipcRenderer.invoke('native:capture'),
  autostart: (enable) => ipcRenderer.invoke('native:autostart', enable === undefined ? null : !!enable),
  quit: () => ipcRenderer.send('native:quit'),
  setInteractive: (on) => ipcRenderer.send('native:interactive', !!on),
  onQuickSearch: (cb) => ipcRenderer.on('native:quick-search', () => cb()),
});
