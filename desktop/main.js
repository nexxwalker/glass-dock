'use strict';

const { app, BrowserWindow, ipcMain, screen, desktopCapturer, globalShortcut } = require('electron');
const path = require('path');
const fs = require('fs');
const win = require('./windows');

const isWin = process.platform === 'win32';
let mainWindow = null;
let taskbarHidden = false;

function createWindow() {
  const bounds = screen.getPrimaryDisplay().bounds;
  mainWindow = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    frame: false,
    fullscreen: !isWin,
    transparent: isWin,
    backgroundColor: isWin ? '#00000000' : '#111111',
    hasShadow: false,
    skipTaskbar: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    autoHideMenuBar: true,
    title: 'Glass Dock',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
    },
  });
  mainWindow.setMenuBarVisibility(false);
  mainWindow.setSkipTaskbar(true);
  if (isWin) {
    // On Windows the window is a transparent full-screen overlay above the taskbar.
    // Mouse input passes through it, except over the dock and open panels.
    mainWindow.setAlwaysOnTop(true, 'screen-saver');
    mainWindow.setIgnoreMouseEvents(true, { forward: true });
    mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  }
  mainWindow.loadFile(path.join(__dirname, '..', 'index.html'));
  mainWindow.on('closed', () => { mainWindow = null; });
}

function hideTaskbar() {
  if (!isWin || taskbarHidden) return;
  taskbarHidden = true;
  win.setTaskbar(false).catch(() => { taskbarHidden = false; });
}

function restoreTaskbar() {
  if (!isWin) return;
  taskbarHidden = false;
  win.setTaskbarSync(true);
}

async function captureScreen() {
  const display = screen.getPrimaryDisplay();
  const scale = display.scaleFactor || 1;
  const sources = await desktopCapturer.getSources({
    types: ['screen'],
    thumbnailSize: { width: Math.round(display.size.width * scale), height: Math.round(display.size.height * scale) },
  });
  const source = sources.find((s) => s.display_id === String(display.id)) || sources[0];
  if (!source || source.thumbnail.isEmpty()) return { ok: false, error: 'Screen capture returned no image.' };
  const dir = path.join(app.getPath('pictures'), 'Glass Dock');
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19);
  const file = path.join(dir, `capture-${stamp}.png`);
  fs.writeFileSync(file, source.thumbnail.toPNG());
  return { ok: true, path: file };
}

async function safe(fn) {
  try {
    return await fn();
  } catch (e) {
    return { ok: false, error: (e && e.message) || 'Action failed.' };
  }
}

ipcMain.handle('native:status', () => win.status());
ipcMain.handle('native:wifi', (_e, enable) => safe(() => win.setWifi(!!enable)));
ipcMain.handle('native:bt', (_e, enable) => safe(() => win.setBluetooth(!!enable)));
ipcMain.handle('native:volume', (_e, v) => safe(() => win.setVolume(Number(v))));
ipcMain.handle('native:mute', (_e, m) => safe(() => win.setMute(!!m)));
ipcMain.handle('native:brightness', (_e, v) => safe(() => win.setBrightness(Number(v))));
ipcMain.handle('native:power', (_e, action) => safe(() => win.power(String(action))));
ipcMain.handle('native:capture', () => safe(captureScreen));
ipcMain.handle('native:autostart', (_e, enable) => {
  if (!isWin) return { ok: false, error: 'Start with Windows is only available on Windows.' };
  try {
    if (enable !== null && enable !== undefined) {
      app.setLoginItemSettings({ openAtLogin: !!enable, path: process.execPath, args: ['--autostart'] });
    }
    const enabled = !!app.getLoginItemSettings({ path: process.execPath, args: ['--autostart'] }).openAtLogin;
    return { ok: true, enabled };
  } catch (e) {
    return { ok: false, error: (e && e.message) || 'Could not change startup.' };
  }
});
ipcMain.on('native:quit', () => app.quit());
ipcMain.on('native:interactive', (_e, interactive) => {
  if (mainWindow && isWin) mainWindow.setIgnoreMouseEvents(!interactive, { forward: true });
});

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
  app.whenReady().then(() => {
    if (isWin) app.setAppUserModelId('app.glassdock.desktop');
    createWindow();
    if (isWin) {
      setTimeout(hideTaskbar, 900);
      globalShortcut.register('CommandOrControl+Shift+Q', () => app.quit());
      try {
        globalShortcut.register('Alt+Space', () => {
          if (!mainWindow) return;
          mainWindow.focus();
          mainWindow.webContents.send('native:quick-search');
        });
      } catch (_) { /* the page key handler still works when the window has focus */ }
    }
  });
}

app.on('before-quit', () => {
  globalShortcut.unregisterAll();
  restoreTaskbar();
});
app.on('window-all-closed', () => app.quit());
process.on('SIGINT', () => { restoreTaskbar(); process.exit(0); });
process.on('SIGTERM', () => { restoreTaskbar(); process.exit(0); });
