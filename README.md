# Glass Dock

A glass dock and control center for Windows. It is a browser app and also a real Windows desktop app with an installer.

## Windows installer

Download [dist/Glass-Dock-Setup.exe](dist/Glass-Dock-Setup.exe) and run it. It is a per-user installer: it needs no administrator rights.

- **Install folder:** `%LOCALAPPDATA%\Programs\Glass Dock`
- **Shortcuts:** Start Menu and Desktop
- **Installed apps entry:** appears in Windows Settings → Apps as **Glass Dock**, with an uninstaller (`Uninstall Glass Dock.exe`).
- **Windows roots added by setup:**
  - `HKCU\Software\Microsoft\Windows\CurrentVersion\App Paths\Glass Dock.exe` — run `Glass Dock` from Win+R.
  - `HKCU\Software\Microsoft\Windows\CurrentVersion\Run\Glass Dock` — starts with Windows. The Studio switch **Start with Windows** changes or turns off this value.
  - `HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\app.glassdock.desktop` — Add/Remove Programs entry.
- **Taskbar:** while Glass Dock runs, the window is a transparent full-screen overlay above your apps, mouse clicks pass through except over the dock and panels, and the Windows taskbar is hidden. It comes back when Glass Dock quits (**Quit Glass Dock** in The Studio, or Ctrl + Shift + Q).
- **Real controls:** Wi-Fi and Bluetooth adapters, Windows volume and mute (Core Audio), screen brightness (WMI), Lock / Sleep / Restart / Shut down, and screenshots saved to `Pictures\Glass Dock`. Wi-Fi and Bluetooth switching need Glass Dock to run as administrator.
- **Music:** Dynamic Glass plays real audio through Web Audio. Play, pause, track change, mute and the volume slider all change what you hear.

Requires Windows 10 or 11, 64-bit. The setup file is not code-signed, so Windows SmartScreen may ask you to confirm before running it.

## Browser version

Open [index.html](index.html) directly, or serve the folder (`python3 -m http.server 3000`). The same interface runs as one page:

- Dock with magnify, app launcher, calendar, control center and Dynamic Glass player.
- Capture asks for screen-share permission and downloads a PNG.
- Power buttons lock, sleep, restart or turn off the Glass Dock page.
- **Fullscreen** in The Studio hides the browser bar and the Windows taskbar.

A web page cannot change Wi-Fi, Bluetooth, system volume or monitor brightness; use the Windows app for those.

## Build the installer yourself

Needs Node.js 18+, Python 3 with Pillow (`pip install pillow`), and internet access (to download Electron and NSIS).

```sh
npm install
python build/make_icon.py
npm run dist
```

The icon files `build/icon.ico` and `build/icon.png` are generated, so they are not stored in the repository. `npm run dist` packages the app for Windows x64 with electron-builder, patches the icon and version strings of `Glass Dock.exe` with `resedit`, then compiles [build/installer.nsi](build/installer.nsi) with NSIS. It works on Linux, macOS and Windows and does not need Wine. The result is `dist/Glass-Dock-Setup.exe`.

### Automatic Windows test

[.github/workflows/windows-installer.yml](.github/workflows/windows-installer.yml) runs on every push and pull request. On a Windows runner it installs the npm packages, generates the icons with Python and Pillow, builds `Glass-Dock-Setup.exe`, installs it silently (`/S`), checks the installed files, the three registry roots and both shortcuts, then uninstalls it silently and checks that everything is gone. It also uploads the setup file as a workflow artifact.

Source layout:

- `index.html`, `styles.css`, `app.js` — the interface.
- `desktop/main.js`, `desktop/preload.js`, `desktop/windows.js`, `desktop/scripts/*.ps1` — Electron shell and real Windows controls.
- `build/installer.nsi` — installer script (files, shortcuts, registry roots, uninstaller).
- `build/make-installer.js` — build script.
- `build/afterPack.js` — icon and version info for the app `.exe`.
- `build/make_icon.py` — generates `build/icon.ico` and `build/icon.png`.
