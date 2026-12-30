(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (id, cls = 'ic') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;

  const screenEl = $('#screen');
  const dock = $('#dock');
  const dockWrap = $('#dock-wrap');
  const native = window.glassDock && window.glassDock.isNative ? window.glassDock : null;
  const nativeOverlay = !!(native && native.platform === 'win32');
  const pendingNative = {};
  if (nativeOverlay) document.documentElement.classList.add('native-overlay');

  /* ---------- App icons ---------- */
  function appIcon(id) {
    switch (id) {
      case 'start': {
        const dots = [[14, 13], [24, 13], [34, 13], [14, 24], [24, 24], [34, 24], [14, 35], [24, 35], [34, 35]]
          .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.1" fill="#fff"/>`).join('');
        return `<svg class="app-svg" viewBox="0 0 48 48"><defs><linearGradient id="gs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5f6b7d"/><stop offset="1" stop-color="#2b323d"/></linearGradient></defs><rect x="2" y="2" width="44" height="44" rx="13" fill="url(#gs)"/>${dots}</svg>`;
      }
      case 'opera':
        return `<svg class="app-svg" viewBox="0 0 48 48"><ellipse cx="24" cy="24" rx="11.5" ry="18" fill="none" stroke="#e5192e" stroke-width="8"/><ellipse cx="24" cy="24" rx="11.5" ry="18" fill="none" stroke="#ff6b76" stroke-width="2.2" stroke-dasharray="44 90" stroke-linecap="round" transform="rotate(-28 24 24)" opacity=".75"/></svg>`;
      case 'discord':
        return `<svg class="app-svg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" fill="#5865f2"/><path d="M14.5 18.2c3.2-1.6 6.2-2.3 9.5-2.3s6.3.7 9.5 2.3c2.5 4.3 3.2 8.6 2.6 13-1.7 1.5-3.6 2.6-5.8 3.2l-1.2-2.4c-1.7.6-3.4.9-5.1.9s-3.4-.3-5.1-.9l-1.2 2.4c-2.2-.6-4.1-1.7-5.8-3.2-.6-4.4.1-8.7 2.6-13z" fill="#fff"/><circle cx="19.2" cy="25.4" r="2.4" fill="#5865f2"/><circle cx="28.8" cy="25.4" r="2.4" fill="#5865f2"/></svg>`;
      case 'spotify':
        return `<svg class="app-svg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" fill="#1ed760"/><g fill="none" stroke="#0c1f14" stroke-linecap="round"><path d="M14 18.6c6.6-2 13.8-1.4 19.8 1.8" stroke-width="3.4"/><path d="M15.4 25c5.4-1.5 11.2-1 16 1.5" stroke-width="2.9"/><path d="M16.8 30.6c4.2-1.1 8.6-.8 12.3 1.1" stroke-width="2.5"/></g></svg>`;
      case 'explorer':
        return `<svg class="app-svg" viewBox="0 0 48 48"><path d="M6 15a5 5 0 0 1 5-5h9l4 5h13a5 5 0 0 1 5 5v16a5 5 0 0 1-5 5H11a5 5 0 0 1-5-5z" fill="#f6b51f"/><path d="M6 20h36v16a5 5 0 0 1-5 5H11a5 5 0 0 1-5-5z" fill="#ffd34d"/><rect x="11" y="31" width="26" height="8" rx="3" fill="#2b7de9"/><rect x="15" y="33" width="12" height="1.8" rx=".9" fill="#7fb2f5"/></svg>`;
      case 'games':
        return `<svg class="app-svg" viewBox="0 0 48 48"><rect x="4" y="4" width="40" height="40" rx="13" fill="#e8ebf0"/><rect x="10" y="10" width="12" height="12" rx="4" fill="#2b2f36"/><rect x="26" y="10" width="12" height="12" rx="4" fill="#3fa650"/><rect x="10" y="26" width="12" height="12" rx="4" fill="#15171b"/><rect x="26" y="26" width="12" height="12" rx="4" fill="#2f7fe8"/><circle cx="16" cy="16" r="2.6" fill="#fff"/><path d="M30 16h4M32 14v4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><circle cx="16" cy="32" r="2.4" fill="#fff"/><path d="M30 32l4 0M30 32l2-2.4M30 32l2 2.4" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      case 'office':
        return `<svg class="app-svg" viewBox="0 0 48 48"><rect x="4" y="4" width="40" height="40" rx="13" fill="#e9ecf1"/><rect x="10" y="10" width="12" height="12" rx="4" fill="#e8552f"/><rect x="26" y="10" width="12" height="12" rx="4" fill="#2f9e57"/><rect x="10" y="26" width="12" height="12" rx="4" fill="#2f7fe8"/><rect x="26" y="26" width="12" height="12" rx="4" fill="#f59e0b"/><circle cx="16" cy="16" r="2.6" fill="#fff"/><path d="M30 16h4M32 14v4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><path d="M14 32h4M16 30v4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><circle cx="32" cy="32" r="2.4" fill="#fff"/></svg>`;
      case 'blender':
        return `<svg class="app-svg" viewBox="0 0 48 48"><circle cx="26" cy="26" r="13" fill="#f5792a"/><circle cx="26" cy="26" r="5.4" fill="#fff"/><circle cx="26" cy="26" r="2.8" fill="#2f6fde"/><path d="M13 9c1.8 4 5.8 7.8 10.2 9l2.8-4.2c-4.3-1.8-5.8-4.6-6.3-7.2z" fill="#f5792a"/></svg>`;
      case 'obs':
        return `<svg class="app-svg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" fill="#15171c"/><g fill="#fff"><path d="M24 24V11a13 13 0 0 1 11.3 19.4z"/><path d="M24 24V11a13 13 0 0 1 11.3 19.4z" transform="rotate(120 24 24)"/><path d="M24 24V11a13 13 0 0 1 11.3 19.4z" transform="rotate(240 24 24)"/></g><circle cx="24" cy="24" r="4.6" fill="#15171c"/></svg>`;
      case 'photos':
        return `<svg class="app-svg" viewBox="0 0 48 48"><rect x="4" y="4" width="40" height="40" rx="12" fill="#1889f0"/><circle cx="32.5" cy="15.5" r="4" fill="#fff"/><path d="M9 37l10.5-13 6.5 7.5 4.5-5L39 37c0 3-2.5 3.5-5 3.5H14c-3 0-5-1-5-3.5z" fill="#d6ecff"/><path d="M9 38l10.5-11.5L26 34l4.5-4.5L39 38c0 2-2.5 2.5-5 2.5H14c-3 0-5-.8-5-2.5z" fill="#7cc4ff" opacity=".8"/></svg>`;
      default:
        return '';
    }
  }

  const APPS = [
    { id: 'games', name: 'Games', kind: 'folder' },
    { id: 'office', name: 'Office', kind: 'folder' },
    { id: 'blender', name: 'Blender' },
    { id: 'discord', name: 'Discord' },
    { id: 'explorer', name: 'File Explorer' },
    { id: 'obs', name: 'OBS Studio' },
    { id: 'opera', name: 'Opera' },
    { id: 'photos', name: 'Photos' },
    { id: 'spotify', name: 'Spotify' },
  ];
  const appById = (id) => APPS.find((a) => a.id === id);
  const appName = (id) => (appById(id) ? appById(id).name : id);

  const WALLPAPERS = [
    { id: 'dunes', name: 'Dunes', club: false },
    { id: 'dunes-dark', name: 'Dunes Night', club: false },
    { id: 'ember', name: 'Ember', club: true },
    { id: 'frost', name: 'Frost', club: true },
    { id: 'neon', name: 'Neon', club: true },
  ];

  const TRACKS = [
    { title: 'Paper Lanterns', artist: 'The Night Ferry', art: 'linear-gradient(160deg,#ff6ad5,#8a5cff 55%,#4f46e5)', dur: 214 },
    { title: 'Glass Waves', artist: 'Nocturne Club', art: 'linear-gradient(160deg,#5eead4,#0ea5e9 60%,#1d4ed8)', dur: 187 },
    { title: 'Liquid Light', artist: 'Aurore', art: 'linear-gradient(160deg,#fdba74,#fb7185 55%,#9333ea)', dur: 243 },
  ];

  /* ---------- State ---------- */
  const state = {
    wifi: true,
    bluetooth: true,
    brightness: 70,
    volume: 60,
    muted: false,
    playing: true,
    track: 0,
    progress: 78,
    wallpaper: 'dunes',
    glassAlpha: 0.62,
    dockScale: 1,
    dockApps: ['opera', 'discord', 'spotify', 'explorer'],
    running: new Set(['spotify']),
    openPanel: null,
    wifiAvailable: true,
    btAvailable: true,
    wifiName: '',
    ssid: '',
    nativeBrightness: false,
    locked: false,
    sleeping: false,
    autostart: false,
  };
  const agenda = [
    { label: 'Open presents', time: '9:00 AM' },
    { label: 'Christmas dinner', time: '6:30 PM' },
  ];
  let calView = { y: new Date().getFullYear(), m: new Date().getMonth() };

  /* ---------- Real audio (Web Audio) ---------- */
  const audio = { ctx: null, master: null, timer: null, step: 0, nextTime: 0 };
  const TRACK_PATTERNS = [
    { bpm: 82, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 64]] },
    { bpm: 94, chords: [[62, 66, 69, 73], [59, 62, 66, 69], [55, 59, 62, 66], [57, 61, 64, 66]] },
    { bpm: 76, chords: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 66]] },
  ];
  const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const outputGain = () => (state.muted || state.sleeping ? 0 : (state.volume / 100) * 0.55);

  function playNote(midi, time, dur, peak) {
    const ctx = audio.ctx;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    const sub = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = midiToFreq(midi);
    osc2.type = 'triangle';
    osc2.frequency.value = midiToFreq(midi) * 1.003;
    sub.gain.value = 0.35;
    osc.connect(gain);
    osc2.connect(sub);
    sub.connect(gain);
    gain.connect(audio.master);
    const end = time + dur;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(peak, time + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, Math.max(end, time + 0.12));
    osc.start(time);
    osc2.start(time);
    osc.stop(end + 0.05);
    osc2.stop(end + 0.05);
  }

  function scheduleAudio() {
    const ctx = audio.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const pat = TRACK_PATTERNS[state.track] || TRACK_PATTERNS[0];
    const stepDur = 60 / pat.bpm / 2;
    while (audio.nextTime < ctx.currentTime + 0.3) {
      const bar = Math.floor(audio.step / 8) % pat.chords.length;
      const chord = pat.chords[bar];
      const idx = audio.step % 8;
      if (idx === 0 || idx === 4) playNote(chord[0] - 12, audio.nextTime, stepDur * 1.8, 0.07);
      playNote(chord[1 + ((idx + bar) % (chord.length - 1))], audio.nextTime, stepDur * 1.7, idx % 2 === 0 ? 0.05 : 0.035);
      if (idx === 0) chord.slice(1).forEach((n) => playNote(n, audio.nextTime, stepDur * 7, 0.022));
      audio.nextTime += stepDur;
      audio.step += 1;
    }
  }

  function applyAudioState() {
    if (!audio.ctx || !audio.master) return;
    const ctx = audio.ctx;
    try {
      audio.master.gain.setTargetAtTime(outputGain(), ctx.currentTime, 0.04);
      if (state.playing && !state.sleeping) {
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      } else if (ctx.state === 'running') {
        ctx.suspend().catch(() => {});
      }
    } catch (_) { /* ignore */ }
  }

  function ensureAudio() {
    if (audio.ctx) { applyAudioState(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      audio.ctx = new AC();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = outputGain();
      audio.master.connect(audio.ctx.destination);
      audio.nextTime = audio.ctx.currentTime + 0.08;
      audio.step = 0;
      audio.timer = setInterval(scheduleAudio, 120);
      applyAudioState();
    } catch (_) {
      audio.ctx = null;
      audio.master = null;
    }
  }

  function resetAudioPattern() {
    if (!audio.ctx) return;
    audio.step = 0;
    audio.nextTime = audio.ctx.currentTime + 0.06;
  }

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 1900);
  }
  function flash() {
    const f = $('#flash');
    f.classList.remove('go');
    void f.offsetWidth;
    f.classList.add('go');
  }

  /* ---------- Dock ---------- */
  function renderDock() {
    const appBtns = state.dockApps.map((id) => `
      <button class="dock-item mag${state.running.has(id) ? ' running' : ''}" data-action="app" data-app="${id}" data-label="${esc(appName(id))}" aria-label="${esc(appName(id))}">
        ${appIcon(id)}<span class="running-dot"></span>
      </button>`).join('');
    const volIcon = state.muted || state.volume === 0 ? 'i-mute' : 'i-volume';
    const activePanel = state.openPanel;
    dock.innerHTML = `
      <button class="dock-item mag" data-action="launcher" data-label="Apps" aria-label="Apps">${appIcon('start')}<span class="running-dot"></span></button>
      ${appBtns}
      <span class="dock-divider" aria-hidden="true"></span>
      <button class="dock-item tray${activePanel === 'control' ? ' open' : ''}" data-action="control" data-label="Control Center" aria-label="Control Center">${icon('i-sliders', 'ic tray-ic')}</button>
      <button class="dock-item tray" data-action="wifi" data-label="${state.wifi ? 'Wi-Fi: on' : 'Wi-Fi: off'}" aria-label="Wi-Fi">${icon(state.wifi ? 'i-wifi' : 'i-wifi-off', 'ic tray-ic')}</button>
      <button class="dock-item tray" data-action="volume" data-label="${state.muted ? 'Sound muted' : 'Volume ' + state.volume + '%'}" aria-label="Volume">${icon(volIcon, 'ic tray-ic')}</button>
      <button class="dock-item tray clock" data-action="calendar" aria-label="Calendar and clock">
        <span class="clock-time" id="clock-time">8:15</span>
        <span class="clock-date" id="clock-date">Wed, Dec 30</span>
      </button>`;
    updateClock();
  }

  dock.addEventListener('click', (e) => {
    const btn = e.target.closest('.dock-item');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'launcher') togglePanel('launcher');
    else if (action === 'app') {
      const id = btn.dataset.app;
      if (state.running.has(id)) toast(`${appName(id)} is already open`);
      else launchApp(id);
    } else if (action === 'control') togglePanel('control');
    else if (action === 'wifi') toggleWifi();
    else if (action === 'volume') toggleMute();
    else if (action === 'calendar') togglePanel('calendar');
  });

  dock.addEventListener('pointermove', (e) => {
    dock.classList.add('magnifying');
    for (const it of $$('.dock-item.mag', dock)) {
      const r = it.getBoundingClientRect();
      const d = Math.abs(e.clientX - (r.left + r.width / 2));
      const s = 1 + 0.34 * Math.exp(-Math.pow(d / 78, 2));
      it.style.transform = `translateY(${(-(s - 1) * 30).toFixed(2)}px) scale(${s.toFixed(3)})`;
    }
  });
  dock.addEventListener('pointerleave', () => {
    dock.classList.remove('magnifying');
    $$('.dock-item.mag', dock).forEach((it) => { it.style.transform = ''; });
  });

  function launchApp(id) {
    if (!state.dockApps.includes(id)) state.dockApps.push(id);
    state.running.add(id);
    closePanels();
    renderDock();
    toast(`${appName(id)} opened`);
  }

  /* ---------- Clock ---------- */
  function updateClock() {
    const now = new Date();
    const time = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s?(AM|PM)/i, '');
    const date = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const ct = $('#clock-time');
    const cd = $('#clock-date');
    if (ct) ct.textContent = time;
    if (cd) cd.textContent = date;
    if (state.locked) {
      $('#lock-time').textContent = time;
      $('#lock-date').textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    }
    if (state.openPanel === 'calendar') updateCalendarClock(now);
  }

  /* ---------- Panels ---------- */
  function showPanel(name) {
    state.openPanel = name;
    $$('.panel').forEach((p) => { p.hidden = p.id !== 'panel-' + name; });
    if (name === 'launcher') {
      const input = $('#launcher-search');
      input.value = '';
      renderLauncherGrid('');
      setTimeout(() => input.focus(), 40);
    }
    if (name === 'calendar') {
      const now = new Date();
      calView = { y: now.getFullYear(), m: now.getMonth() };
      renderCalendar();
    }
    if (name === 'control') syncControl();
    if (name === 'studio') syncStudio();
    renderDock();
  }
  function closePanels() {
    if (state.openPanel === null) return;
    state.openPanel = null;
    $$('.panel').forEach((p) => { p.hidden = true; });
    renderDock();
  }
  function togglePanel(name) {
    if (state.openPanel === name) closePanels();
    else showPanel(name);
  }

  screenEl.addEventListener('pointerdown', (e) => {
    if (e.target.closest('#dock, .panel, #dynamic-glass, #quick-search')) return;
    if (state.openPanel) closePanels();
  });

  /* ---------- Launcher ---------- */
  function renderLauncherGrid(query = '') {
    const q = query.trim().toLowerCase();
    const list = APPS.filter((a) => a.name.toLowerCase().includes(q));
    $('#launcher-grid').innerHTML = list.length
      ? list.map((a) => `<button class="app-cell" data-app="${a.id}"><span class="app-icon-wrap">${appIcon(a.id)}</span><span class="app-name">${esc(a.name)}</span></button>`).join('')
      : `<div class="launcher-empty">No app matches “${esc(query.trim())}”</div>`;
  }
  $('#launcher-search').addEventListener('input', (e) => renderLauncherGrid(e.target.value));
  $('#launcher-grid').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.dataset.app) launchApp(e.target.dataset.app);
  });
  $('#panel-launcher').addEventListener('click', (e) => {
    const cell = e.target.closest('.app-cell');
    if (cell) { launchApp(cell.dataset.app); return; }
    const act = e.target.closest('[data-laction]');
    if (!act) return;
    const a = act.dataset.laction;
    if (a === 'wifi') toggleWifi();
    else if (a === 'studio') showPanel('studio');
    else if (a === 'power') showPanel('control');
  });
  $('#launcher-more').addEventListener('click', () => toast('All apps are shown here'));

  /* ---------- Wi-Fi / Bluetooth / volume toggles ---------- */
  function nativeDebounced(key, fn, delay = 120) {
    if (!native) return;
    clearTimeout(pendingNative[key]);
    pendingNative[key] = setTimeout(async () => {
      try {
        const res = await fn();
        if (res && res.ok === false) toast(res.error || 'Action failed.');
      } catch (_) { toast('Action failed.'); }
    }, delay);
  }

  async function toggleWifi() {
    if (!native) {
      toast('A web page cannot switch Wi-Fi. The Windows desktop app can.');
      return;
    }
    const target = !state.wifi;
    toast(target ? 'Turning Wi-Fi on…' : 'Turning Wi-Fi off…');
    let res;
    try { res = await native.setWifi(target); } catch (_) { res = { ok: false, error: 'Wi-Fi change failed.' }; }
    if (!res || !res.ok) {
      toast((res && res.error) || 'Wi-Fi change failed.');
      renderDock();
      syncControl();
      return;
    }
    state.wifiAvailable = !!res.available;
    state.wifi = !!res.on;
    state.ssid = res.ssid || '';
    state.wifiName = res.name || '';
    renderDock();
    syncControl();
    toast(state.wifi ? 'Wi-Fi on' : 'Wi-Fi off');
  }

  async function toggleBluetooth() {
    if (!native) {
      toast('A web page cannot switch Bluetooth. The Windows desktop app can.');
      return;
    }
    if (state.btAvailable === false) { toast('No Bluetooth radio found.'); return; }
    const target = !state.bluetooth;
    let res;
    try { res = await native.setBluetooth(target); } catch (_) { res = { ok: false, error: 'Bluetooth change failed.' }; }
    if (!res || !res.ok) { toast((res && res.error) || 'Bluetooth change failed.'); return; }
    state.btAvailable = !!res.available;
    state.bluetooth = !!res.on;
    syncControl();
    toast(state.bluetooth ? 'Bluetooth on' : 'Bluetooth off');
  }

  function toggleMute() {
    state.muted = !state.muted;
    if (!state.muted && state.volume === 0) state.volume = 40;
    if (native) {
      nativeDebounced('mute', () => native.setMuted(state.muted));
      if (!state.muted) nativeDebounced('vol', () => native.setVolume(state.volume));
    }
    applyAudioState();
    renderDock();
    syncControl();
    updateVolumeIcon();
    toast(state.muted ? 'Sound muted' : 'Sound on');
  }
  function updateVolumeIcon() {
    $('#dg-vol').innerHTML = icon(state.muted || state.volume === 0 ? 'i-mute' : 'i-volume');
    $('#dg-vol').setAttribute('aria-label', state.muted ? 'Unmute' : 'Mute');
  }

  /* ---------- Control center ---------- */
  function syncControl() {
    const wifi = $('#cc-wifi');
    wifi.classList.toggle('on', state.wifi);
    wifi.setAttribute('aria-pressed', String(state.wifi));
    let wName = state.wifi ? 'Home Wi-Fi' : 'Wi-Fi off';
    let wSub = state.wifi ? 'Wi-Fi · strong' : 'Disconnected';
    if (native) {
      if (state.wifiAvailable === false) { wName = 'Wi-Fi'; wSub = 'No adapter found'; }
      else if (state.wifi) { wName = state.ssid || state.wifiName || 'Wi-Fi'; wSub = 'Wi-Fi · connected'; }
    }
    $('#cc-wifi-name').textContent = wName;
    $('#cc-wifi-sub').textContent = wSub;

    const bt = $('#cc-bt');
    bt.classList.toggle('on', state.bluetooth);
    bt.setAttribute('aria-pressed', String(state.bluetooth));

    const mute = $('#cc-mute');
    mute.classList.toggle('on', state.muted);
    mute.setAttribute('aria-pressed', String(state.muted));
    mute.innerHTML = `${icon(state.muted ? 'i-volume' : 'i-mute')}<span>${state.muted ? 'Unmute' : 'Mute'}</span>`;

    $('#cc-bright-val').textContent = state.brightness + '%';
    $('#cc-bright-fill').style.height = state.brightness + '%';
    const bright = $('#cc-bright');
    bright.classList.toggle('low', state.brightness < 28);
    bright.setAttribute('aria-valuenow', String(state.brightness));

    const shownVol = state.muted ? 0 : state.volume;
    $('#cc-vol-val').textContent = state.volume + '%';
    $('#cc-vol-fill').style.height = shownVol + '%';
    const vol = $('#cc-vol');
    vol.classList.toggle('low', shownVol < 28);
    vol.setAttribute('aria-valuenow', String(state.volume));
    vol.querySelector('.cc-slider-icon').innerHTML = icon(state.muted || state.volume === 0 ? 'i-mute' : 'i-volume');

    $('#dim').style.opacity = (native && state.nativeBrightness) ? '0' : (((100 - state.brightness) / 100) * 0.22).toFixed(2);
  }

  function bindSlider(el, onChange, getValue) {
    let dragging = false;
    const setFromEvent = (e) => {
      const r = el.getBoundingClientRect();
      const ratio = 1 - (e.clientY - r.top) / r.height;
      onChange(Math.round(Math.min(1, Math.max(0, ratio)) * 100));
    };
    el.addEventListener('pointerdown', (e) => {
      dragging = true;
      try { el.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      setFromEvent(e);
    });
    el.addEventListener('pointermove', (e) => { if (dragging) setFromEvent(e); });
    el.addEventListener('pointerup', () => { dragging = false; });
    el.addEventListener('pointercancel', () => { dragging = false; });
    el.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      const step = e.key === 'ArrowUp' ? 5 : -5;
      onChange(Math.min(100, Math.max(0, getValue() + step)));
    });
  }

  bindSlider($('#cc-bright'), (v) => {
    state.brightness = v;
    if (native) nativeDebounced('bright', () => native.setBrightness(v));
    syncControl();
  }, () => state.brightness);
  bindSlider($('#cc-vol'), (v) => {
    state.volume = v;
    if (v > 0) {
      if (state.muted && native) nativeDebounced('mute', () => native.setMuted(false));
      state.muted = false;
    }
    if (native) nativeDebounced('vol', () => native.setVolume(v));
    applyAudioState();
    syncControl();
    renderDock();
    updateVolumeIcon();
  }, () => state.volume);

  $('#cc-wifi').addEventListener('click', toggleWifi);
  $('#cc-bt').addEventListener('click', toggleBluetooth);
  $('#cc-mute').addEventListener('click', toggleMute);
  $('#cc-capture').addEventListener('click', doCapture);
  $('#cc-settings').addEventListener('click', () => showPanel('studio'));
  $('#cc-edit').addEventListener('click', () => toast('Pick the buttons you want in the Studio'));
  $$('.cc-power button').forEach((b) => b.addEventListener('click', () => {
    const map = { lock: 'lock', sleep: 'sleep', restart: 'restart', 'shut down': 'shutdown' };
    const label = String(b.dataset.pw || '').toLowerCase();
    powerAction(map[label] || label);
  }));

  /* ---------- Music ---------- */
  const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  function renderTrack() {
    const t = TRACKS[state.track];
    $('#dg-title').textContent = t.title;
    $('#dg-artist').textContent = t.artist;
    $('#dg-art').style.background = t.art;
    $('#cc-art').style.background = t.art;
    $('#cc-title').textContent = t.title;
    $('#cc-artist').textContent = t.artist;
    updateProgressUI();
    renderTransport();
    updateVolumeIcon();
  }
  function updateProgressUI() {
    const t = TRACKS[state.track];
    const pct = Math.min(100, (state.progress / t.dur) * 100);
    $('#dg-fill').style.width = pct.toFixed(2) + '%';
    $('#dg-cur').textContent = fmtTime(state.progress);
    $('#dg-dur').textContent = fmtTime(t.dur);
  }
  function renderTransport() {
    screenEl.classList.toggle('is-paused', !state.playing);
    const id = state.playing ? 'i-pause' : 'i-play';
    $$('[data-dg="play"]').forEach((b) => {
      b.innerHTML = icon(id, 'ic ic-fill');
      b.setAttribute('aria-label', state.playing ? 'Pause' : 'Play');
    });
  }
  function togglePlay() {
    state.playing = !state.playing;
    renderTransport();
    applyAudioState();
  }
  function changeTrack(dir) {
    state.track = (state.track + dir + TRACKS.length) % TRACKS.length;
    state.progress = 0;
    state.playing = true;
    resetAudioPattern();
    applyAudioState();
    renderTrack();
    const t = TRACKS[state.track];
    toast(`${t.title} — ${t.artist}`);
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-dg]');
    if (!b) return;
    if (e.target.closest('.dg-progress')) return;
    const action = b.dataset.dg;
    if (action === 'play') togglePlay();
    else if (action === 'prev') changeTrack(-1);
    else if (action === 'next') changeTrack(1);
    else if (action === 'mute') toggleMute();
  });
  $('#dg-art').addEventListener('click', togglePlay);
  $('#dg-progress').addEventListener('click', (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    state.progress = Math.round(ratio * TRACKS[state.track].dur);
    updateProgressUI();
  });

  /* ---------- Calendar ---------- */
  function updateCalendarClock(now) {
    const parts = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }).split(' ');
    $('#cal-hm').textContent = parts[0];
    $('#cal-ampm').textContent = parts[1] || '';
    $('#cal-date').textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }

  function renderCalendar() {
    const now = new Date();
    updateCalendarClock(now);
    const { y, m } = calView;
    const first = new Date(y, m, 1);
    $('#cal-month').textContent = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const startDay = first.getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const prevDays = new Date(y, m, 0).getDate();
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const dayNum = i - startDay + 1;
      let d;
      let other = false;
      if (dayNum < 1) { d = new Date(y, m - 1, prevDays + dayNum); other = true; }
      else if (dayNum > daysInMonth) { d = new Date(y, m + 1, dayNum - daysInMonth); other = true; }
      else d = new Date(y, m, dayNum);
      const isToday = d.toDateString() === now.toDateString();
      const hasDot = (d.getDate() === 25 && !other) || isToday;
      cells.push(`<button class="cal-day${other ? ' other' : ''}${isToday ? ' today' : ''}" data-iso="${d.toISOString()}" aria-label="${d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}"><span>${d.getDate()}</span>${hasDot ? '<i class="dot"></i>' : ''}</button>`);
    }
    $('#cal-grid').innerHTML = cells.join('');
    renderAgenda();
  }

  function renderAgenda() {
    $('#cal-agenda').innerHTML = agenda.map((it) => `
      <div class="agenda-item"><span class="agenda-bar"></span><span class="agenda-label">${esc(it.label)}</span><span class="agenda-time">${esc(it.time)}</span></div>`).join('');
  }

  $('#cal-prev').addEventListener('click', () => {
    calView.m -= 1;
    if (calView.m < 0) { calView.m = 11; calView.y -= 1; }
    renderCalendar();
  });
  $('#cal-next').addEventListener('click', () => {
    calView.m += 1;
    if (calView.m > 11) { calView.m = 0; calView.y += 1; }
    renderCalendar();
  });
  $('#cal-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('.cal-day');
    if (!btn || !btn.dataset.iso) return;
    const d = new Date(btn.dataset.iso);
    toast(d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }));
  });
  $('#cal-add').addEventListener('click', () => {
    agenda.push({ label: 'New event', time: '6:00 PM' });
    renderAgenda();
    toast('Event added to Today');
  });

  /* ---------- Studio ---------- */
  function buildSwatches() {
    $('#swatches').innerHTML = WALLPAPERS.map((w) => `
      <button class="swatch-btn${state.wallpaper === w.id ? ' selected' : ''}" data-wp="${w.id}" title="${esc(w.name)}">
        <span class="swatch sw-${w.id}">${w.club ? '<span class="sw-badge">Club</span>' : ''}</span>
        <span class="swatch-name">${esc(w.name)}</span>
      </button>`).join('');
  }
  function syncStudio() {
    buildSwatches();
    $('#in-alpha').value = Math.round(state.glassAlpha * 100);
    $('#out-alpha').textContent = Math.round(state.glassAlpha * 100) + '%';
    $('#in-scale').value = Math.round(state.dockScale * 100);
    $('#out-scale').textContent = Math.round(state.dockScale * 100) + '%';
  }
  function setWallpaper(id) {
    state.wallpaper = id;
    screenEl.dataset.wallpaper = id;
    $$('.swatch-btn').forEach((b) => b.classList.toggle('selected', b.dataset.wp === id));
  }
  $('#swatches').addEventListener('click', (e) => {
    const btn = e.target.closest('.swatch-btn');
    if (!btn) return;
    const wp = WALLPAPERS.find((w) => w.id === btn.dataset.wp);
    if (!wp) return;
    setWallpaper(wp.id);
    toast(wp.club ? `${wp.name} · Glass Club preview` : `${wp.name} wallpaper`);
  });
  $('#in-alpha').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    state.glassAlpha = v / 100;
    $('#out-alpha').textContent = v + '%';
    screenEl.style.setProperty('--glass-alpha', String(state.glassAlpha));
  });
  $('#in-scale').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    state.dockScale = v / 100;
    $('#out-scale').textContent = v + '%';
    screenEl.style.setProperty('--dock-scale', String(state.dockScale));
  });
  $('#studio-reset').addEventListener('click', () => {
    state.glassAlpha = 0.62;
    state.dockScale = 1;
    screenEl.style.setProperty('--glass-alpha', '0.62');
    screenEl.style.setProperty('--dock-scale', '1');
    setWallpaper('dunes');
    syncStudio();
    toast('Studio reset');
  });
  $('#studio-close').addEventListener('click', closePanels);

  /* ---------- Capture ---------- */
  async function doCapture() {
    if (native) {
      flash();
      let res;
      try { res = await native.capture(); } catch (_) { res = { ok: false, error: 'Capture failed.' }; }
      toast(res && res.ok ? `Saved to ${res.path}` : ((res && res.error) || 'Capture failed.'));
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      flash();
      toast('Screen capture is not available in this browser.');
      return;
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    } catch (e) {
      toast(e && e.name === 'NotAllowedError' ? 'Capture cancelled' : 'Screen capture was blocked here.');
      return;
    }
    try {
      const video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      await video.play();
      await new Promise((r) => setTimeout(r, 160));
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      stream.getTracks().forEach((t) => t.stop());
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Glass Dock capture ${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      flash();
      toast('Screenshot saved to Downloads');
    } catch (_) {
      stream.getTracks().forEach((t) => t.stop());
      toast('Screen capture failed.');
    }
  }

  /* ---------- Power ---------- */
  function lockScreen() {
    state.locked = true;
    $('#lock-screen').hidden = false;
    updateClock();
  }
  function unlockScreen() {
    state.locked = false;
    $('#lock-screen').hidden = true;
  }
  function wakeScreen() {
    if (!state.sleeping) return;
    state.sleeping = false;
    $('#sleep-screen').hidden = true;
    applyAudioState();
  }
  function showOffScreen(title, hint, showPower) {
    state.sleeping = true;
    applyAudioState();
    const off = $('#off-screen');
    off.hidden = false;
    off.querySelector('.ov-big').textContent = title;
    off.querySelector('.ov-hint').textContent = hint;
    $('#power-on').style.visibility = showPower ? 'visible' : 'hidden';
  }
  async function powerAction(action) {
    if (native) {
      let res;
      try { res = await native.power(action); } catch (_) { res = { ok: false, error: 'Power action failed.' }; }
      if (!res || !res.ok) toast((res && res.error) || 'Power action failed.');
      return;
    }
    if (action === 'lock') {
      lockScreen();
    } else if (action === 'sleep') {
      state.sleeping = true;
      applyAudioState();
      $('#sleep-screen').hidden = false;
    } else if (action === 'restart') {
      showOffScreen('Restarting…', '', false);
      setTimeout(() => window.location.reload(), 800);
    } else if (action === 'shutdown') {
      showOffScreen('Glass Dock is off', 'Press the power button to turn it on', true);
    }
  }
  $('#lock-screen').addEventListener('click', unlockScreen);
  $('#sleep-screen').addEventListener('click', wakeScreen);
  $('#power-on').addEventListener('click', () => window.location.reload());

  /* ---------- Desktop mode and native shell ---------- */
  function updateModeRow() {
    const note = $('#mode-note');
    const btn = $('#mode-btn');
    if (!note || !btn) return;
    if (native) {
      note.textContent = nativeOverlay ? 'Desktop shell active: taskbar hidden, controls are real.' : 'Desktop app active.';
      btn.textContent = 'Quit Glass Dock';
      btn.dataset.mode = 'quit';
    } else {
      const fs = !!document.fullscreenElement;
      note.textContent = fs ? 'Fullscreen is on: browser bar and Windows taskbar are hidden.' : 'Fullscreen hides the browser bar and the Windows taskbar.';
      btn.textContent = fs ? 'Exit fullscreen' : 'Fullscreen';
      btn.dataset.mode = 'fullscreen';
    }
  }
  $('#mode-btn').addEventListener('click', async () => {
    if (native) { native.quit(); return; }
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (_) { toast('Fullscreen is not allowed here.'); }
  });
  document.addEventListener('fullscreenchange', updateModeRow);

  function updateAutostartUI() {
    const row = $('#autostart-row');
    const btn = $('#autostart-btn');
    if (!row || !btn) return;
    row.hidden = !native;
    btn.textContent = state.autostart ? 'On' : 'Off';
    btn.setAttribute('aria-pressed', String(state.autostart));
    btn.disabled = !native || typeof native.autostart !== 'function';
  }
  $('#autostart-btn').addEventListener('click', async () => {
    if (!native || typeof native.autostart !== 'function') return;
    let res;
    try { res = await native.autostart(!state.autostart); } catch (_) { res = { ok: false, error: 'Could not change startup.' }; }
    if (!res || !res.ok) { toast((res && res.error) || 'Could not change startup.'); return; }
    state.autostart = !!res.enabled;
    updateAutostartUI();
    toast(state.autostart ? 'Glass Dock will start with Windows' : 'Glass Dock will not start with Windows');
  });

  async function initNative() {
    if (!native) return;
    let info = null;
    try { info = await native.getStatus(); } catch (_) { info = null; }
    if (info) {
      if (info.wifi) {
        state.wifiAvailable = !!info.wifi.available;
        state.wifi = !!info.wifi.on;
        state.ssid = info.wifi.ssid || '';
        state.wifiName = info.wifi.name || '';
      }
      if (info.bluetooth) {
        state.btAvailable = !!info.bluetooth.available;
        state.bluetooth = !!info.bluetooth.on;
      }
      if (info.volume) {
        state.volume = Math.max(0, Math.min(100, Number(info.volume.volume)));
        state.muted = !!info.volume.muted;
      }
      if (info.brightness && info.brightness.available) {
        state.nativeBrightness = true;
        state.brightness = Math.max(0, Math.min(100, Number(info.brightness.value)));
      }
    }
    try {
      if (typeof native.autostart === 'function') {
        const a = await native.autostart();
        if (a && a.ok) state.autostart = !!a.enabled;
      }
    } catch (_) { /* ignore */ }
    renderDock();
    syncControl();
    updateVolumeIcon();
    applyAudioState();
    updateModeRow();
    updateAutostartUI();
  }

  /* ---------- Quick search ---------- */
  const qsEl = $('#quick-search');
  const qsInput = $('#qs-input');
  const qsResults = $('#qs-results');
  let qsItems = [];
  let qsIndex = 0;

  function allQuickItems() {
    const base = APPS.map((a) => ({ type: 'app', id: a.id, name: a.name }));
    return base.concat([
      { type: 'panel', id: 'studio', name: 'The Studio', mini: 'i-sliders' },
      { type: 'panel', id: 'control', name: 'Control Center', mini: 'i-sliders' },
      { type: 'panel', id: 'calendar', name: 'Calendar', mini: 'i-calendar' },
      { type: 'panel', id: 'launcher', name: 'All apps', mini: 'i-search' },
    ]);
  }
  function quickIcon(item) {
    if (item.type === 'app') return appIcon(item.id);
    return `<span class="mini-tile">${icon(item.mini)}</span>`;
  }
  function renderQuick(query) {
    const q = query.trim().toLowerCase();
    qsItems = allQuickItems().filter((it) => it.name.toLowerCase().includes(q));
    qsIndex = 0;
    qsResults.innerHTML = qsItems.length
      ? qsItems.map((it, i) => `<button class="qs-item${i === 0 ? ' active' : ''}" data-qi="${i}"><span class="qs-icon">${quickIcon(it)}</span><span class="qs-name">${esc(it.name)}</span><span class="qs-kind">${it.type === 'app' ? 'App' : 'Panel'}</span></button>`).join('')
      : `<div class="qs-empty">No result for “${esc(query.trim())}”</div>`;
  }
  function highlightQuick() {
    $$('.qs-item', qsResults).forEach((el, i) => el.classList.toggle('active', i === qsIndex));
    const active = $$('.qs-item', qsResults)[qsIndex];
    if (active) active.scrollIntoView({ block: 'nearest' });
  }
  function openQuick() {
    closePanels();
    qsEl.hidden = false;
    qsInput.value = '';
    renderQuick('');
    setTimeout(() => qsInput.focus(), 20);
  }
  function closeQuick() { qsEl.hidden = true; }
  function toggleQuick() { if (qsEl.hidden) openQuick(); else closeQuick(); }
  function openQuickItem(it) {
    if (!it) return;
    closeQuick();
    if (it.type === 'app') launchApp(it.id);
    else showPanel(it.id);
  }
  qsInput.addEventListener('input', (e) => renderQuick(e.target.value));
  qsResults.addEventListener('click', (e) => {
    const btn = e.target.closest('.qs-item');
    if (!btn) return;
    openQuickItem(qsItems[Number(btn.dataset.qi)]);
  });
  qsEl.addEventListener('pointerdown', (e) => { if (e.target === qsEl) closeQuick(); });

  document.addEventListener('keydown', (e) => {
    const key = (e.key || '').toLowerCase();
    if (state.locked) {
      if (key === 'enter' || key === 'escape' || key === ' ') { e.preventDefault(); unlockScreen(); }
      return;
    }
    if (state.sleeping) {
      if ($('#off-screen').hidden) { e.preventDefault(); wakeScreen(); }
      return;
    }
    if ((e.altKey && e.code === 'Space') || ((e.ctrlKey || e.metaKey) && key === 'k')) {
      e.preventDefault();
      toggleQuick();
      return;
    }
    if (key === 'escape') {
      if (!qsEl.hidden) closeQuick();
      else if (state.openPanel) closePanels();
      return;
    }
    if (!qsEl.hidden) {
      if (key === 'arrowdown') { e.preventDefault(); if (qsItems.length) { qsIndex = (qsIndex + 1) % qsItems.length; highlightQuick(); } }
      else if (key === 'arrowup') { e.preventDefault(); if (qsItems.length) { qsIndex = (qsIndex - 1 + qsItems.length) % qsItems.length; highlightQuick(); } }
      else if (key === 'enter') { e.preventDefault(); openQuickItem(qsItems[qsIndex]); }
    }
  });

  /* ---------- Tick ---------- */
  function tick() {
    updateClock();
    if (state.sleeping) return;
    if (state.playing) {
      const t = TRACKS[state.track];
      state.progress += 1;
      if (state.progress >= t.dur) {
        state.track = (state.track + 1) % TRACKS.length;
        state.progress = 0;
        resetAudioPattern();
        applyAudioState();
        renderTrack();
        const nt = TRACKS[state.track];
        toast(`${nt.title} — ${nt.artist}`);
      } else updateProgressUI();
    }
  }

  /* ---------- Init ---------- */
  renderDock();
  renderTrack();
  syncControl();
  setWallpaper('dunes');
  updateClock();
  if (!native && navigator.onLine === false) state.wifi = false;
  window.addEventListener('online', () => { if (!native) { state.wifi = true; renderDock(); syncControl(); } });
  window.addEventListener('offline', () => { if (!native) { state.wifi = false; renderDock(); syncControl(); } });
  window.addEventListener('pointerdown', () => ensureAudio(), true);
  window.addEventListener('keydown', () => ensureAudio(), true);
  if (native) {
    if (typeof native.onQuickSearch === 'function') native.onQuickSearch(() => toggleQuick());
    initNative();
  }
  if (nativeOverlay) {
    let lastInteractive = null;
    window.addEventListener('pointermove', (e) => {
      const t = e.target;
      const interactive = !!(t && t.closest && t.closest('#dock-wrap, #dynamic-glass, .panel:not([hidden]), #quick-search:not([hidden]), .screen-overlay:not([hidden])'));
      if (interactive !== lastInteractive) {
        lastInteractive = interactive;
        try { native.setInteractive(interactive); } catch (_) { /* ignore */ }
      }
    }, true);
  }
  updateModeRow();
  updateAutostartUI();
  setInterval(tick, 1000);
})();
