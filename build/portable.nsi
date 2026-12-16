; Versión portable de AEOLfork. Se compila con: npm run app:portable
; ROOT, OUT y VER los pasa scripts/portable.mjs
Unicode true
!include LogicLib.nsh
!define NAME "AEOLfork"
Name "${NAME}"
Caption "Abriendo ${NAME} por primera vez..."
OutFile "${OUT}"
Icon "${ROOT}\build\icon.ico"
RequestExecutionLevel user
SetCompressor zlib
CRCCheck off
AutoCloseWindow true
ShowInstDetails nevershow
BrandingText " "
InstallButtonText " "
LoadLanguageFile "${NSISDIR}\Contrib\Language files\Spanish.nlf"
VIProductVersion "${VER}.0"
VIAddVersionKey /LANG=${LANG_SPANISH} "ProductName" "${NAME}"
VIAddVersionKey /LANG=${LANG_SPANISH} "FileDescription" "${NAME} (portable)"
VIAddVersionKey /LANG=${LANG_SPANISH} "FileVersion" "${VER}"
VIAddVersionKey /LANG=${LANG_SPANISH} "LegalCopyright" ""
Page instfiles
!define BASE "$LOCALAPPDATA\AEOLfork Portable"

Function .onInit
  ; Si ya se preparó antes, abre la app directamente
  StrCpy $INSTDIR "${BASE}\${VER}"
  ${If} ${FileExists} "$INSTDIR\listo.txt"
  ${AndIf} ${FileExists} "$INSTDIR\${NAME}.exe"
    Exec '"$INSTDIR\${NAME}.exe"'
    Quit
  ${EndIf}
  ; Un segundo doble clic mientras se prepara no hace nada
  System::Call 'kernel32::CreateMutexW(p 0, i 0, w "AEOLforkPortable") p .r1 ?e'
  Pop $0
  ${If} $0 = 183
    Quit
  ${EndIf}
FunctionEnd

Section
  RMDir /r "${BASE}"
  ; Archivos de la versión anterior (AEOL Permiso B portable); el progreso está en otra carpeta
  RMDir /r "$LOCALAPPDATA\AEOL Permiso B Portable"
  SetOutPath "$INSTDIR"
  SetDetailsPrint none
  File /r "${ROOT}\release\win-unpacked\*.*"
  ; Se escribe al final: indica que la copia está completa
  FileOpen $0 "$INSTDIR\listo.txt" w
  FileWrite $0 "${VER}"
  FileClose $0
  Exec '"$INSTDIR\${NAME}.exe"'
SectionEnd
