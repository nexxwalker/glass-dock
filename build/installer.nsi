; Glass Dock Windows installer (NSIS / MUI2, per-user, no administrator rights needed).
; Compile with build/make-installer.js. Defines passed in:
;   APP_DIR   - folder with the packaged app (contains "Glass Dock.exe")
;   OUT_FILE  - output setup exe
;   ICON_FILE - installer icon (.ico)

Unicode true

!define PRODUCT_NAME "Glass Dock"
!define PRODUCT_VERSION "1.0.0"
!define PRODUCT_PUBLISHER "Glass Dock"
!define PRODUCT_EXE "Glass Dock.exe"
!define UNINSTALL_EXE "Uninstall Glass Dock.exe"
!define APP_PATHS_KEY "Software\Microsoft\Windows\CurrentVersion\App Paths\Glass Dock.exe"
!define RUN_KEY "Software\Microsoft\Windows\CurrentVersion\Run"
!define UNINSTALL_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\app.glassdock.desktop"

Name "${PRODUCT_NAME}"
OutFile "${OUT_FILE}"
InstallDir "$LOCALAPPDATA\Programs\Glass Dock"
InstallDirRegKey HKCU "${UNINSTALL_KEY}" "InstallLocation"
RequestExecutionLevel user
ShowInstDetails show
ShowUninstDetails show
SetCompressor /SOLID lzma

VIProductVersion "1.0.0.0"
VIAddVersionKey /LANG=1033 "ProductName" "${PRODUCT_NAME}"
VIAddVersionKey /LANG=1033 "FileDescription" "${PRODUCT_NAME} Setup"
VIAddVersionKey /LANG=1033 "FileVersion" "${PRODUCT_VERSION}"
VIAddVersionKey /LANG=1033 "ProductVersion" "${PRODUCT_VERSION}"
VIAddVersionKey /LANG=1033 "CompanyName" "${PRODUCT_PUBLISHER}"
VIAddVersionKey /LANG=1033 "LegalCopyright" "${PRODUCT_PUBLISHER}"
VIAddVersionKey /LANG=1033 "OriginalFilename" "Glass-Dock-Setup.exe"

!include "MUI2.nsh"
!include "LogicLib.nsh"

!define MUI_ICON "${ICON_FILE}"
!define MUI_UNICON "${ICON_FILE}"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Install ${PRODUCT_NAME}"
!define MUI_WELCOMEPAGE_TEXT "This installs ${PRODUCT_NAME}: a glass dock and control center for Windows.$\r$\n$\r$\nSetup adds a Start Menu shortcut, a Desktop shortcut, an entry in Installed apps, and starts Glass Dock with Windows. You can switch off startup in The Studio, or uninstall from Installed apps.$\r$\n$\r$\nClick Next to continue."
!define MUI_DIRECTORYPAGE_TEXT_TOP "Choose where to install ${PRODUCT_NAME}. The default folder is in your user profile, so no administrator rights are needed."
!define MUI_FINISHPAGE_RUN "$INSTDIR\${PRODUCT_EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Run ${PRODUCT_NAME}"
!define MUI_FINISHPAGE_TITLE "${PRODUCT_NAME} is installed"
!define MUI_FINISHPAGE_TEXT "${PRODUCT_NAME} is installed.$\r$\n$\r$\nThe Windows taskbar is hidden while ${PRODUCT_NAME} runs. Press Ctrl + Shift + Q, or choose Quit Glass Dock in The Studio, to close it."

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "English"

Function .onInit
  SetShellVarContext current
FunctionEnd

Function un.onInit
  SetShellVarContext current
  ReadRegStr $INSTDIR HKCU "${UNINSTALL_KEY}" "InstallLocation"
  ${If} $INSTDIR == ""
    StrCpy $INSTDIR "$LOCALAPPDATA\Programs\Glass Dock"
  ${EndIf}
FunctionEnd

Section "${PRODUCT_NAME}" SecInstall
  SectionIn RO

  ; Close a running copy so files can be replaced during install or upgrade.
  nsExec::Exec 'taskkill /F /IM "${PRODUCT_EXE}"'
  Pop $0
  Sleep 600

  SetOutPath "$INSTDIR"
  SetOverwrite on
  File /r "${APP_DIR}\*.*"
  WriteUninstaller "$INSTDIR\${UNINSTALL_EXE}"

  ; Shortcuts (current user).
  CreateShortcut "$SMPROGRAMS\${PRODUCT_NAME}.lnk" "$INSTDIR\${PRODUCT_EXE}" "" "$INSTDIR\${PRODUCT_EXE}" 0 SW_SHOWNORMAL "" "Glass Dock"
  CreateShortcut "$DESKTOP\${PRODUCT_NAME}.lnk" "$INSTDIR\${PRODUCT_EXE}" "" "$INSTDIR\${PRODUCT_EXE}" 0 SW_SHOWNORMAL "" "Glass Dock"

  ; Windows roots: App Paths (Win+R "Glass Dock"), Run (start with Windows) and Uninstall.
  WriteRegStr HKCU "${APP_PATHS_KEY}" "" "$INSTDIR\${PRODUCT_EXE}"
  WriteRegStr HKCU "${APP_PATHS_KEY}" "Path" "$INSTDIR"

  WriteRegStr HKCU "${RUN_KEY}" "${PRODUCT_NAME}" '"$INSTDIR\${PRODUCT_EXE}" --autostart'

  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayName" "${PRODUCT_NAME}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayVersion" "${PRODUCT_VERSION}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "Publisher" "${PRODUCT_PUBLISHER}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayIcon" "$INSTDIR\${PRODUCT_EXE},0"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "UninstallString" '"$INSTDIR\${UNINSTALL_EXE}"'
  WriteRegStr HKCU "${UNINSTALL_KEY}" "QuietUninstallString" '"$INSTDIR\${UNINSTALL_EXE}" /S'
  WriteRegStr HKCU "${UNINSTALL_KEY}" "Comments" "A glass dock and control center for Windows"
  WriteRegDWORD HKCU "${UNINSTALL_KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINSTALL_KEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /F /IM "${PRODUCT_EXE}"'
  Pop $0
  Sleep 600

  Delete "$DESKTOP\${PRODUCT_NAME}.lnk"
  Delete "$SMPROGRAMS\${PRODUCT_NAME}.lnk"

  DeleteRegValue HKCU "${RUN_KEY}" "${PRODUCT_NAME}"
  DeleteRegKey HKCU "${APP_PATHS_KEY}"
  DeleteRegKey HKCU "${UNINSTALL_KEY}"

  RMDir /r "$INSTDIR"
  RMDir /r "$APPDATA\${PRODUCT_NAME}"
  RMDir /r "$LOCALAPPDATA\${PRODUCT_NAME}"
SectionEnd
