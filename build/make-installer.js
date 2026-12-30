'use strict';

// Builds dist/Glass-Dock-Setup.exe on any OS, without Wine:
//   1. Packages the app for Windows x64 with electron-builder (dir target).
//      afterPack.js adds the icon and version strings to "Glass Dock.exe".
//   2. Compiles build/installer.nsi with the NSIS compiler (Linux/macOS/Windows).
//      If NSIS is not in the electron-builder cache, it is downloaded once.

const { spawnSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const https = require('https');
const os = require('os');
const path = require('path');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const appDir = path.join(dist, 'win-unpacked');
const outFile = path.join(dist, 'Glass-Dock-Setup.exe');
const iconFile = path.join(__dirname, 'icon.ico');
const nsiFile = path.join(__dirname, 'installer.nsi');
const NSIS_URL = 'https://github.com/electron-userland/electron-builder-binaries/releases/download/nsis-3.0.4.1/nsis-3.0.4.1.7z';

function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, { stdio: 'inherit', cwd: root, ...opts });
  if (res.error) throw res.error;
  if (res.status !== 0) throw new Error(`${cmd} exited with code ${res.status}`);
}

function findMakensisUnder(dir) {
  const wanted = process.platform === 'win32' ? 'makensis.exe' : 'makensis';
  const walk = (d, depth) => {
    if (depth > 5) return null;
    let entries;
    try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch (_) { return null; }
    for (const e of entries) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) {
        const r = walk(p, depth + 1);
        if (r) return r;
      } else if (e.name === wanted) {
        if (process.platform === 'win32') return p;
        if (p.includes(`${path.sep}linux${path.sep}`) || p.includes(`${path.sep}mac${path.sep}`)) return p;
      }
    }
    return null;
  };
  return walk(dir, 0);
}

function findMakensis() {
  if (process.env.MAKENSIS_PATH && fs.existsSync(process.env.MAKENSIS_PATH)) return process.env.MAKENSIS_PATH;

  const caches = [path.join(os.homedir(), '.cache', 'electron-builder')];
  if (process.platform === 'win32') {
    caches.push(path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'electron-builder', 'Cache'));
  }
  for (const cache of caches) {
    if (!fs.existsSync(cache)) continue;
    for (const d of fs.readdirSync(cache)) {
      if (!d.startsWith('nsis-')) continue;
      const found = findMakensisUnder(path.join(cache, d));
      if (found) return found;
    }
  }
  const own = path.join(os.homedir(), '.cache', 'glass-dock-build', 'nsis');
  if (fs.existsSync(own)) {
    const found = findMakensisUnder(own);
    if (found) return found;
  }
  const wanted = process.platform === 'win32' ? 'makensis.exe' : 'makensis';
  const which = spawnSync(process.platform === 'win32' ? 'where.exe' : 'which', [wanted], { encoding: 'utf8' });
  if (which.status === 0) {
    const first = which.stdout.trim().split(/\r?\n/)[0];
    if (first && fs.existsSync(first)) return first;
  }
  if (process.platform === 'win32') {
    const programDirs = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs')].filter(Boolean);
    for (const base of programDirs) {
      const candidate = path.join(base, 'NSIS', 'makensis.exe');
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return null;
}

function download(url, dest, redirects = 0) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        if (redirects > 6) return reject(new Error('Too many redirects'));
        return download(new URL(res.headers.location, url).toString(), dest, redirects + 1).then(resolve, reject);
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error('Download failed: HTTP ' + res.statusCode));
      }
      const out = fs.createWriteStream(dest);
      res.pipe(out);
      out.on('finish', () => out.close(resolve));
      out.on('error', reject);
    }).on('error', reject);
  });
}

async function ensureMakensis() {
  let found = findMakensis();
  if (found) return found;

  const dir = path.join(os.homedir(), '.cache', 'glass-dock-build', 'nsis');
  const archive = path.join(dir, 'nsis-3.0.4.1.7z');
  fs.mkdirSync(dir, { recursive: true });
  console.log('==> NSIS not found in cache; downloading it once...');
  await download(NSIS_URL, archive);
  let seven;
  try {
    seven = require('7zip-bin').path7za;
    if (process.platform !== 'win32') fs.chmodSync(seven, 0o755);
  } catch (_) {
    throw new Error('NSIS download needs the 7zip-bin package. Run "npm install" first.');
  }
  run(seven, ['x', '-y', `-o${path.join(dir, 'extracted')}`, archive], { stdio: 'ignore' });
  found = findMakensisUnder(path.join(dir, 'extracted'));
  if (!found) throw new Error('NSIS was downloaded but makensis was not found.');
  return found;
}

function nsisDirFor(makensis) {
  const parent = path.resolve(path.dirname(makensis), '..');
  if (fs.existsSync(path.join(parent, 'Include'))) return parent;
  const here = path.dirname(makensis);
  if (fs.existsSync(path.join(here, 'Include'))) return here;
  return null;
}

async function main() {
  fs.mkdirSync(dist, { recursive: true });

  console.log('==> Packaging Glass Dock for Windows x64...');
  const builderCli = path.join(root, 'node_modules', 'electron-builder', 'out', 'cli', 'cli.js');
  if (!fs.existsSync(builderCli)) throw new Error('electron-builder is not installed. Run "npm install" first.');
  run(process.execPath, [builderCli, '--win', 'dir', '--x64'], {
    env: { ...process.env, CSC_IDENTITY_AUTO_DISCOVERY: 'false', ELECTRON_SKIP_BINARY_DOWNLOAD: '1' },
  });

  const exe = path.join(appDir, 'Glass Dock.exe');
  if (!fs.existsSync(exe)) throw new Error('Packaged app not found: ' + exe);
  if (!fs.existsSync(iconFile)) throw new Error('Missing build/icon.ico (run build/make_icon.py first).');

  const makensis = await ensureMakensis();
  console.log('==> Compiling NSIS installer...');
  console.log('    makensis: ' + makensis);
  const nsisdir = nsisDirFor(makensis);
  const scriptPath = (p) => (process.platform === 'win32' ? p : p.replace(/\\/g, '/'));
  const args = [
    '-INPUTCHARSET', 'UTF8',
    `-DAPP_DIR=${scriptPath(appDir)}`,
    `-DOUT_FILE=${scriptPath(outFile)}`,
    `-DICON_FILE=${scriptPath(iconFile)}`,
    nsiFile,
  ];
  if (fs.existsSync(outFile)) fs.unlinkSync(outFile);
  run(makensis, args, { env: { ...process.env, ...(nsisdir ? { NSISDIR: nsisdir } : {}) } });

  if (!fs.existsSync(outFile)) throw new Error('Installer was not created: ' + outFile);
  const stat = fs.statSync(outFile);
  const sha = crypto.createHash('sha256').update(fs.readFileSync(outFile)).digest('hex');
  console.log(`==> Built ${outFile}`);
  console.log(`    size: ${(stat.size / 1024 / 1024).toFixed(1)} MB`);
  console.log('    sha256: ' + sha);
}

main().catch((e) => {
  console.error('Build failed: ' + (e && e.message ? e.message : e));
  process.exit(1);
});
