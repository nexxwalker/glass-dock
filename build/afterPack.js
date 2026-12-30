'use strict';

// Runs after electron-builder copies the Windows app files.
// Adds the Glass Dock icon and version strings to the .exe (pure JavaScript, no Wine).

const fs = require('fs');
const path = require('path');

module.exports = async function afterPack(context) {
  const exePath = path.join(context.appOutDir, 'Glass Dock.exe');
  const icoPath = path.join(__dirname, 'icon.ico');
  if (!fs.existsSync(exePath)) {
    console.warn('[afterPack] Glass Dock.exe not found in ' + context.appOutDir + '; files: ' + fs.readdirSync(context.appOutDir).join(', '));
    return;
  }
  if (!fs.existsSync(icoPath)) {
    console.warn('[afterPack] build/icon.ico not found; skipping icon.');
    return;
  }

  const { Data, NtExecutable, NtExecutableResource, Resource } = await import('resedit');
  const exe = NtExecutable.from(fs.readFileSync(exePath), { ignoreCert: true });
  const res = NtExecutableResource.from(exe);

  // Replace the icon group(s) with our icon.
  const iconFile = Data.IconFile.from(fs.readFileSync(icoPath));
  const iconData = iconFile.icons.map((item) => item.data);
  const groups = Resource.IconGroupEntry.fromEntries(res.entries);
  if (groups.length) {
    for (const group of groups) {
      Resource.IconGroupEntry.replaceIconsForResource(res.entries, group.id, group.lang, iconData);
    }
  } else {
    Resource.IconGroupEntry.replaceIconsForResource(res.entries, 1, 1033, iconData);
  }

  // Replace version strings.
  const versions = Resource.VersionInfo.fromEntries(res.entries);
  const strings = {
    FileDescription: 'Glass Dock',
    ProductName: 'Glass Dock',
    CompanyName: 'Glass Dock',
    FileVersion: '1.0.0',
    ProductVersion: '1.0.0',
    InternalName: 'Glass Dock',
    OriginalFilename: 'Glass Dock.exe',
    LegalCopyright: 'Glass Dock',
    Comments: 'Glass dock and control center for Windows',
  };
  for (const vi of versions) {
    try {
      vi.setStringValues({ lang: 1033, codepage: 1200 }, strings);
      vi.outputToResourceEntries(res.entries);
    } catch (e) {
      console.warn('[afterPack] version info update skipped: ' + (e && e.message));
    }
  }

  res.outputResource(exe);
  fs.writeFileSync(exePath, Buffer.from(exe.generate()));
  console.log('[afterPack] patched ' + exePath);
};
