'use strict';

const fs = require('fs');
const { execFile, execFileSync } = require('child_process');
const path = require('path');

// In a packaged app the scripts are unpacked outside app.asar, because
// PowerShell cannot read files from inside the asar archive.
const unpackedScripts = path.join(process.resourcesPath || '', 'app.asar.unpacked', 'desktop', 'scripts');
const SCRIPTS = (process.resourcesPath && fs.existsSync(unpackedScripts))
  ? unpackedScripts
  : path.join(__dirname, 'scripts');
const isWin = process.platform === 'win32';
const PS = 'powershell.exe';

function runPs(script, args = [], timeout = 20000) {
  return new Promise((resolve, reject) => {
    if (!isWin) return reject(new Error('This control is only available on Windows.'));
    const file = path.join(SCRIPTS, script);
    const full = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', file, ...args.map(String)];
    execFile(PS, full, { windowsHide: true, timeout, maxBuffer: 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        let msg = String(stderr || err.message || '').trim().split(/\r?\n/).filter(Boolean).slice(-2).join(' ');
        if (/access.*denied|acc[eè]s.*refus|refus/i.test(msg)) {
          msg = 'Administrator rights are needed. Right-click Glass Dock and choose "Run as administrator".';
        }
        return reject(new Error(msg || 'Windows command failed.'));
      }
      resolve(String(stdout || '').trim());
    });
  });
}

function parseJson(text) {
  const lines = String(text || '').trim().split(/\r?\n/).filter(Boolean);
  if (!lines.length) throw new Error('No result from Windows.');
  return JSON.parse(lines[lines.length - 1]);
}

async function status() {
  const out = {
    wifi: { available: false, on: false, ssid: '', name: '' },
    bluetooth: { available: false, on: false },
    volume: { volume: 60, muted: false },
    brightness: { available: false, value: 70 },
  };
  if (!isWin) return out;

  const jobs = [
    runPs('wifi.ps1', ['get']).then(parseJson).then((r) => {
      out.wifi = { available: !!r.available, on: !!r.on, ssid: r.ssid || '', name: r.name || '' };
    }),
    runPs('bluetooth.ps1', ['get']).then(parseJson).then((r) => {
      out.bluetooth = { available: !!r.available, on: !!r.on };
    }),
    runPs('volume.ps1', ['get']).then(parseJson).then((r) => {
      out.volume = { volume: Number(r.volume), muted: !!r.muted };
    }),
    runPs('brightness.ps1', ['get']).then(parseJson).then((r) => {
      out.brightness = { available: true, value: Number(r.value) };
    }),
  ];
  await Promise.allSettled(jobs);
  return out;
}

async function setWifi(enable) {
  const r = parseJson(await runPs('wifi.ps1', ['set', enable ? 1 : 0], 30000));
  return { ok: true, available: !!r.available, on: !!r.on, ssid: r.ssid || '', name: r.name || '' };
}

async function setBluetooth(enable) {
  const r = parseJson(await runPs('bluetooth.ps1', ['set', enable ? 1 : 0], 30000));
  return { ok: true, available: !!r.available, on: !!r.on };
}

async function setVolume(value) {
  const r = parseJson(await runPs('volume.ps1', ['set', Math.round(value)]));
  return { ok: true, volume: Number(r.volume), muted: !!r.muted };
}

async function setMute(muted) {
  const r = parseJson(await runPs('volume.ps1', ['mute', muted ? 1 : 0]));
  return { ok: true, volume: Number(r.volume), muted: !!r.muted };
}

async function setBrightness(value) {
  const r = parseJson(await runPs('brightness.ps1', ['set', Math.round(value)]));
  return { ok: true, value: Number(r.value) };
}

function power(action) {
  return new Promise((resolve) => {
    if (!isWin) return resolve({ ok: false, error: 'Power actions need the Windows desktop app.' });
    const commands = {
      lock: ['rundll32.exe', ['user32.dll,LockWorkStation']],
      sleep: ['rundll32.exe', ['powrprof.dll,SetSuspendState', '0,1,0']],
      restart: ['shutdown.exe', ['/r', '/t', '0']],
      shutdown: ['shutdown.exe', ['/s', '/t', '0']],
    };
    const cmd = commands[action];
    if (!cmd) return resolve({ ok: false, error: 'Unknown power action.' });
    execFile(cmd[0], cmd[1], { windowsHide: true, timeout: 15000 }, (err) => {
      if (err) return resolve({ ok: false, error: 'Windows refused the power action.' });
      resolve({ ok: true });
    });
  });
}

function setTaskbar(visible) {
  return runPs('taskbar.ps1', ['show', visible ? 1 : 0], 10000);
}

function setTaskbarSync(visible) {
  if (!isWin) return;
  try {
    execFileSync(PS, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(SCRIPTS, 'taskbar.ps1'), 'show', visible ? '1' : '0'], { windowsHide: true, timeout: 8000 });
  } catch (_) { /* best effort */ }
}

module.exports = {
  status,
  setWifi,
  setBluetooth,
  setVolume,
  setMute,
  setBrightness,
  power,
  setTaskbar,
  setTaskbarSync,
};
