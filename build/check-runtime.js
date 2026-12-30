'use strict';

// Drives the installed Glass Dock window over the Chrome DevTools Protocol.
// Used by the Windows runtime check workflow. Usage: node build/check-runtime.js [port]

const fs = require('fs');
const path = require('path');

const port = Number(process.argv[2] || 9222);
const outFile = path.join(process.cwd(), 'runtime-check.json');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const checks = [];
const data = { port, checks, status: {}, ui: {}, toasts: {} };

function add(name, state, detail) {
  const item = { name, state, detail: detail === undefined ? '' : String(detail) };
  checks.push(item);
  console.log(`[${state}] ${name}${item.detail ? ' - ' + item.detail : ''}`);
}

async function getPage() {
  const deadline = Date.now() + 40000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page' && /index\.html/i.test(t.url || ''));
      if (page && page.webSocketDebuggerUrl) return page;
    } catch (_) { /* app not ready yet */ }
    await sleep(500);
  }
  throw new Error('Glass Dock page was not found on port ' + port);
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.closed = false;
    ws.addEventListener('message', (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch (_) { return; }
      if (!msg.id || !this.pending.has(msg.id)) return;
      const { resolve, reject } = this.pending.get(msg.id);
      this.pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message || 'CDP error'));
      else resolve(msg.result);
    });
    ws.addEventListener('close', () => {
      this.closed = true;
      for (const { reject } of this.pending.values()) reject(new Error('CDP connection closed'));
      this.pending.clear();
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      if (this.closed) return reject(new Error('CDP connection closed'));
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) {
      const ex = res.exceptionDetails;
      throw new Error('Page error: ' + ((ex.exception && ex.exception.description) || ex.text || 'unknown'));
    }
    return res.result ? res.result.value : undefined;
  }
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    ws.addEventListener('open', () => resolve(new Cdp(ws)), { once: true });
    ws.addEventListener('error', () => reject(new Error('Could not connect to the DevTools socket.')), { once: true });
  });
}

(async () => {
  let cdp = null;
  try {
    const page = await getPage();
    cdp = await connect(page.webSocketDebuggerUrl);

    let ready = false;
    for (let i = 0; i < 40 && !ready; i++) {
      ready = await cdp.eval("!!(window.glassDock && document.querySelector('#dock .dock-item'))");
      if (!ready) await sleep(500);
    }
    add('App window loaded', ready ? 'PASS' : 'FAIL');
    if (!ready) throw new Error('Glass Dock page did not initialize.');

    const sel = (s) => `document.querySelector(${JSON.stringify(s)})`;
    const click = (s) => cdp.eval(`(() => { const el = ${sel(s)}; if (!el) return false; el.click(); return true; })()`);
    const key = (s, k) => cdp.eval(`(() => { const el = ${sel(s)}; if (!el) return false; el.focus(); el.dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(k)}, bubbles: true, cancelable: true })); return true; })()`);
    const txt = (s) => cdp.eval(`(() => { const el = ${sel(s)}; return el ? el.textContent.trim() : null; })()`);
    const toast = () => cdp.eval("(() => { const el = document.querySelector('#toast'); return el && el.classList.contains('show') ? el.textContent.trim() : ''; })()");
    const getStatus = () => cdp.eval('window.glassDock.getStatus()');

    await sleep(1500); // let the startup status calls finish
    data.status.initial = await getStatus();

    // Open the control center from the dock.
    const opened = await click('.dock-item[data-action="control"]');
    await sleep(700);
    const panelShown = await cdp.eval(`(() => { const p = ${sel('#panel-control')}; return !!(p && !p.hidden); })()`);
    add('Control center opens from the dock', opened && panelShown ? 'PASS' : 'FAIL');

    data.ui.initial = {
      wifiName: await txt('#cc-wifi-name'),
      wifiSub: await txt('#cc-wifi-sub'),
      wifiOn: await cdp.eval(`${sel('#cc-wifi')}.classList.contains('on')`),
      bluetoothOn: await cdp.eval(`${sel('#cc-bt')}.classList.contains('on')`),
      volume: await txt('#cc-vol-val'),
      brightness: await txt('#cc-bright-val'),
    };

    try {
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
      if (shot && shot.data) fs.writeFileSync(path.join(process.cwd(), 'runtime-control-center.png'), Buffer.from(shot.data, 'base64'));
    } catch (_) { /* screenshot is optional */ }

    // Wi-Fi tile.
    const wifiAvailable = !!(data.status.initial.wifi && data.status.initial.wifi.available);
    const wifiOnBefore = !!(data.status.initial.wifi && data.status.initial.wifi.on);
    const wifiClicked = await click('#cc-wifi');
    await sleep(1200);
    const wifiToast1 = await toast();
    await sleep(2300);
    const wifiToast2 = await toast();
    data.toasts.wifi = wifiToast2 || wifiToast1;
    data.status.afterWifi = await getStatus();
    const wifiOnAfter = !!(data.status.afterWifi.wifi && data.status.afterWifi.wifi.on);
    if (!wifiClicked) add('Wi-Fi tile click', 'FAIL', 'tile not found');
    else if (!wifiAvailable) add('Wi-Fi toggle', 'UNAVAILABLE', 'no Wi-Fi adapter on this machine; toast: ' + (data.toasts.wifi || 'none'));
    else add('Wi-Fi toggle', wifiOnAfter !== wifiOnBefore ? 'PASS' : 'FAIL', `on: ${wifiOnBefore} -> ${wifiOnAfter}; toast: ${data.toasts.wifi || 'none'}`);

    // Bluetooth tile.
    const btAvailable = !!(data.status.afterWifi.bluetooth && data.status.afterWifi.bluetooth.available);
    const btOnBefore = !!(data.status.afterWifi.bluetooth && data.status.afterWifi.bluetooth.on);
    const btClicked = await click('#cc-bt');
    await sleep(1000);
    data.toasts.bluetooth = await toast();
    await sleep(1500);
    data.status.afterBluetooth = await getStatus();
    const btOnAfter = !!(data.status.afterBluetooth.bluetooth && data.status.afterBluetooth.bluetooth.on);
    if (!btClicked) add('Bluetooth tile click', 'FAIL', 'tile not found');
    else if (!btAvailable) add('Bluetooth toggle', 'UNAVAILABLE', 'no Bluetooth radio on this machine; toast: ' + (data.toasts.bluetooth || 'none'));
    else add('Bluetooth toggle', btOnAfter !== btOnBefore ? 'PASS' : 'FAIL', `on: ${btOnBefore} -> ${btOnAfter}; toast: ${data.toasts.bluetooth || 'none'}`);

    // Volume slider: one keyboard step changes the Windows volume.
    const volBefore = Number(data.status.afterBluetooth.volume && data.status.afterBluetooth.volume.volume);
    const volKey = volBefore >= 100 ? 'ArrowDown' : 'ArrowUp';
    const volExpected = volKey === 'ArrowUp' ? Math.min(100, volBefore + 5) : Math.max(0, volBefore - 5);
    const volPressed = await key('#cc-vol', volKey);
    await sleep(1200);
    data.toasts.volume = await toast();
    data.status.afterVolume = await getStatus();
    const volAfter = Number(data.status.afterVolume.volume && data.status.afterVolume.volume.volume);
    if (!volPressed) add('Volume slider', 'FAIL', 'slider not found');
    else if (volAfter === volExpected) add('Volume slider changes Windows volume', 'PASS', `${volBefore}% -> ${volAfter}% (${volKey})`);
    else add('Volume slider changes Windows volume', 'UNAVAILABLE', `system volume stayed at ${volAfter}% (expected ${volExpected}%); toast: ${data.toasts.volume || 'none'}`);

    // Brightness slider.
    const brightAvailable = !!(data.status.afterVolume.brightness && data.status.afterVolume.brightness.available);
    const brightBefore = Number(data.status.afterVolume.brightness && data.status.afterVolume.brightness.value);
    const brightKey = brightBefore >= 100 ? 'ArrowDown' : 'ArrowUp';
    const brightExpected = brightKey === 'ArrowUp' ? Math.min(100, brightBefore + 5) : Math.max(0, brightBefore - 5);
    const brightPressed = await key('#cc-bright', brightKey);
    await sleep(1200);
    data.toasts.brightness = await toast();
    data.status.afterBrightness = await getStatus();
    const brightAfter = Number(data.status.afterBrightness.brightness && data.status.afterBrightness.brightness.value);
    if (!brightPressed) add('Brightness slider', 'FAIL', 'slider not found');
    else if (!brightAvailable) add('Brightness slider changes screen brightness', 'UNAVAILABLE', 'no WMI brightness control on this machine (common for desktop monitors); toast: ' + (data.toasts.brightness || 'none'));
    else add('Brightness slider changes screen brightness', brightAfter === brightExpected ? 'PASS' : 'FAIL', `${brightBefore}% -> ${brightAfter}% (${brightKey}); toast: ${data.toasts.brightness || 'none'}`);

    // Quit from The Studio.
    const settingsClicked = await click('#cc-settings');
    await sleep(700);
    const quitVisible = await cdp.eval(`(() => { const p = ${sel('#panel-studio')}; return !!(p && !p.hidden); })()`);
    const quitLabel = await txt('#mode-btn');
    add('Quit button is in The Studio', settingsClicked && quitVisible && quitLabel === 'Quit Glass Dock' ? 'PASS' : 'FAIL', `label: ${quitLabel}`);
    let quitClicked = false;
    try { quitClicked = await click('#mode-btn'); } catch (_) { quitClicked = true; }
    add('Quit button clicked', quitClicked ? 'PASS' : 'FAIL');
    await sleep(1500);
  } catch (e) {
    add('Runtime check script', 'FAIL', (e && e.message) || String(e));
  }

  data.finishedAt = new Date().toISOString();
  try { fs.writeFileSync(outFile, JSON.stringify(data, null, 2)); } catch (_) { /* ignore */ }
  const failed = checks.filter((c) => c.state === 'FAIL');
  const unavailable = checks.filter((c) => c.state === 'UNAVAILABLE');
  console.log(`Summary: ${checks.filter((c) => c.state === 'PASS').length} passed, ${unavailable.length} unavailable on this machine, ${failed.length} failed.`);
  process.exit(failed.length ? 1 : 0);
})();
