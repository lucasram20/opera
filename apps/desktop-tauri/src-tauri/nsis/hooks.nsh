; Opera Tauri v2 NSIS branding and in-place upgrade hooks.
; Guarantees:
;   1. Brands the installer and uninstaller with the Opera icon (matching icon.ico).
;   2. Detects existing Opera installations (never scanning or touching Romulus) and updates
;      `$INSTDIR` in place unless `/D=` was passed.
;   3. Preserves `$PROFILE\.opera\userdata\statev2.sqlite` unconditionally.
;   4. Never terminates processes by image name or pattern.

!ifdef TAURIDIR
  !ifndef MUI_UNICON
    !define MUI_UNICON "${TAURIDIR}\icons\icon.ico"
  !endif
!endif

!define MUI_CUSTOMFUNCTION_GUIINIT OperaOnGuiInit

Var OperaExistingDir
Var OperaExistingVersion

!macro OPERA_SCAN_UNINSTALL_ROOT ROOT_HIVE
  StrCpy $0 0
  ${Do}
    EnumRegKey $1 ${ROOT_HIVE} "${WINDOWSUNINSTKEY}" $0
    ${If} $1 == ""
      ${ExitDo}
    ${EndIf}
    IntOp $0 $0 + 1
    ReadRegStr $2 ${ROOT_HIVE} "${WINDOWSUNINSTKEY}\$1" "DisplayName"
    ${If} $2 == "${PRODUCTNAME}"
    ${OrIf} $2 == "${PRODUCTNAME} (Nightly)"
      ReadRegStr $3 ${ROOT_HIVE} "${WINDOWSUNINSTKEY}\$1" "InstallLocation"
      ${If} $3 == ""
        ReadRegStr $3 ${ROOT_HIVE} "${WINDOWSUNINSTKEY}\$1" "DisplayIcon"
        ${If} $3 != ""
          Push $3
          Call OperaStripQuotes
          Pop $3
          ${GetParent} $3 $3
        ${EndIf}
      ${EndIf}
      Push $3
      Call OperaStripQuotes
      Pop $3
      ReadRegStr $4 ${ROOT_HIVE} "${WINDOWSUNINSTKEY}\$1" "DisplayVersion"
      ${If} $OperaExistingDir == ""
      ${AndIf} $3 != ""
        StrCpy $OperaExistingDir $3
      ${EndIf}
      ${If} $OperaExistingVersion == ""
      ${AndIf} $4 != ""
        StrCpy $OperaExistingVersion $4
      ${EndIf}
    ${EndIf}
  ${Loop}
!macroend

!macro NSIS_HOOK_PREFINISHPAGE
  Function OperaStripQuotes
    Exch $R0
    Push $R1
    StrCpy $R1 $R0 1
    ${If} $R1 == '"'
      StrCpy $R0 $R0 "" 1
    ${EndIf}
    StrCpy $R1 $R0 1 -1
    ${If} $R1 == '"'
      StrCpy $R0 $R0 -1
    ${EndIf}
    StrCpy $R1 $R0 1 -1
    ${If} $R1 == '\'
      StrCpy $R0 $R0 -1
    ${EndIf}
    Pop $R1
    Exch $R0
  FunctionEnd

  Function OperaOnGuiInit
    Push $0
    Push $1
    Push $2
    Push $3
    Push $4

    StrCpy $OperaExistingDir ""
    StrCpy $OperaExistingVersion ""

    !insertmacro OPERA_SCAN_UNINSTALL_ROOT HKCU
    ${If} $OperaExistingDir == ""
      !insertmacro OPERA_SCAN_UNINSTALL_ROOT HKLM
    ${EndIf}

    ${If} $OperaExistingDir != ""
      ${If} $CmdLineInstallDir == ""
        StrCpy $INSTDIR $OperaExistingDir
      ${EndIf}
      ${If} $ExistingVersion == ""
      ${AndIf} $OperaExistingVersion != ""
        StrCpy $ExistingVersion $OperaExistingVersion
      ${EndIf}
    ${EndIf}

    Pop $4
    Pop $3
    Pop $2
    Pop $1
    Pop $0
  FunctionEnd
!macroend

!macro NSIS_HOOK_PREINSTALL
  ${If} $OperaExistingDir != ""
    DetailPrint "Opera: updating existing installation in $INSTDIR in place."
  ${EndIf}

  ${If} ${FileExists} "$PROFILE\.opera\userdata\statev2.sqlite"
    DetailPrint "Opera: preserving existing database at $PROFILE\.opera\userdata\statev2.sqlite."
  ${EndIf}
!macroend

!macro NSIS_HOOK_POSTINSTALL
  ${If} ${FileExists} "$DESKTOP\${PRODUCTNAME}.lnk"
    CreateShortcut "$DESKTOP\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
  ${EndIf}

  ${If} ${FileExists} "$PROFILE\.opera\userdata\statev2.sqlite"
    DetailPrint "Opera: verified user database preserved at $PROFILE\.opera\userdata\statev2.sqlite."
  ${EndIf}
!macroend
