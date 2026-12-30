# Glass Dock desktop app (Windows)

This wraps the Glass Dock interface in an Electron shell. On Windows it runs as a
transparent, full-screen overlay: the dock and panels sit above your apps, the rest of the
screen is click-through, and the Windows taskbar is hidden while Glass Dock runs.

## Install (end users)

Run `dist/Glass-Dock-Setup.exe`. Setup is per-user, needs no administrator rights, and:

- installs to `%LOCALAPPDATA%\Programs\Glass Dock`
- creates Start Menu and Desktop shortcuts
- adds **Glass Dock** to Settings → Apps (Installed apps) with `Uninstall Glass Dock.exe`
- writes these Windows registry roots (all under `HKCU`):
  - `Software\Microsoft\Windows\CurrentVersion\App Paths\Glass Dock.exe` (Win+R: `Glass Dock`)
  - `Software\Microsoft\Windows\CurrentVersion\Run\Glass Dock` (start with Windows, `--autostart`)
  - `Software\Microsoft\Windows\CurrentVersion\Uninstall\app.glassdock.desktop` (uninstall entry)

Start Glass Dock as administrator to let the Wi-Fi and Bluetooth tiles switch the adapter
and radio. Volume, brightness, power, capture, music and the dock work without it.

Turn startup on or off in **The Studio → Start with Windows**. Quit with **Quit Glass Dock**
in The Studio or Ctrl + Shift + Q; the taskbar comes back.

## Run from source

Requirements: Windows 10 or 11 and Node.js 18+.

```sh
npm install
npm start
```

## Real controls on Windows

| Control | How it works |
| --- | --- |
| Taskbar | `desktop/scripts/taskbar.ps1` hides `Shell_TrayWnd` (and the secondary bar) while the app runs, and shows it again when the app quits. |
| Wi-Fi | Reads the adapter and SSID with PowerShell. The Wi-Fi button enables or disables the wireless adapter (`Enable-NetAdapter` / `Disable-NetAdapter`). Needs administrator rights. |
| Bluetooth | Reads the Bluetooth radio with `Get-PnpDevice`. The tile enables or disables the radio device. Needs administrator rights. |
| Volume and mute | Uses the Windows Core Audio API (`IAudioEndpointVolume`) for the default output device. |
| Brightness | Uses WMI (`WmiMonitorBrightnessMethods`). Works on laptop and tablet screens; many desktop monitors do not support it, and then the slider dims the dock window instead. |
| Power | Lock: `LockWorkStation`. Sleep: `SetSuspendState`. Restart and shut down: `shutdown.exe`. |
| Capture | Takes a screenshot with Electron `desktopCapturer` and saves a PNG to `Pictures\Glass Dock`. |
| Start with Windows | `app.setLoginItemSettings` with `--autostart` (same `Run` value that setup writes). |
| Quick search | Alt + Space is a global shortcut. |
| Quit | **Quit Glass Dock** in The Studio, or Ctrl + Shift + Q. |
| Single copy | A second launch focuses the running dock instead of starting another one. |

## Music

The Dynamic Glass player uses the Web Audio API to make soft music. Play, pause, track
change, seek, mute and volume all change the audio you hear.

## Build the installer

Needs Node.js 18+, Python 3 with Pillow (`pip install pillow`), and internet access.

```sh
npm install
python build/make_icon.py
npm run dist
```

1. `python build/make_icon.py` writes `build/icon.ico` and `build/icon.png` (generated files, not in the repository).
2. `electron-builder --win dir --x64` packages the app into `dist/win-unpacked`.
3. `build/afterPack.js` writes the icon and version info into `Glass Dock.exe` with
   `resedit` (pure JavaScript, no Wine).
4. `build/make-installer.js` compiles `build/installer.nsi` with NSIS into
   `dist/Glass-Dock-Setup.exe`. It uses NSIS from the electron-builder cache or downloads
   it once, so the build works on Linux, macOS and Windows.

## Without the desktop shell

Open `index.html` in a browser and everything still works as a single web page. Browser
limits: Wi-Fi, Bluetooth, system volume and monitor brightness cannot be changed from a
web page. Capture asks the browser for screen-share permission and downloads the PNG.
Power buttons lock, sleep, restart or turn off the Glass Dock page itself. The
**Fullscreen** button in The Studio hides the browser bar and the Windows taskbar.
