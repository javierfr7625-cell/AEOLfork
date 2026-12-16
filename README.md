# AEOLfork para Android

Tests para preparar el examen del permiso B. Es la versión para móvil y tablet de AEOLfork 2.1.0,
hecha con React Native y Expo. Funciona sin internet, desde Android 7.

## Crear el APK

### En Windows

1. Instala [Node.js](https://nodejs.org) (LTS) y [Android Studio](https://developer.android.com/studio). Abre Android Studio una vez y deja que descargue el SDK.
2. Descomprime el proyecto en `C:\AEOLfork-Android`. Tiene que ser una ruta corta y sin espacios: Windows falla con las rutas largas que genera la compilación.
3. Doble clic en `Crear APK.bat`. La primera vez descarga bastante y puede tardar media hora.
4. Pasa `AEOLfork-1.0.0.apk` al móvil y ábrelo para instalarlo.

### En GitHub, sin instalar nada

Cada subida a la rama `app-android` crea el APK sola. Se descarga en la pestaña **Actions**, dentro de la
última ejecución de «Crear APK», en el apartado **Artifacts**.

Para preparar una release, sube una etiqueta con la versión, por ejemplo `android-v1.0.0`: GitHub crea el
APK y lo deja en un borrador en **Releases**, listo para revisar y publicar.

### Con Android Studio

Ejecuta antes `npm ci` en la carpeta del proyecto y abre la carpeta `android`.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run apk` | Crea el APK |
| `npm run android` | Instala la app en un móvil conectado o en el emulador y refleja los cambios al guardar |
| `npm run web` | La abre en el navegador para probar cambios rápido |
| `npm run comprobar` | Revisa los tipos de TypeScript |
| `npm run datos -- "C:\ruta\AEOLfork"` | Vuelve a traer preguntas e imágenes del proyecto web |

Para sacar una versión nueva, sube `version` en `package.json` y en `app.json`, y `versionName` y `versionCode` en `android/app/build.gradle`.

## Dónde está cada cosa

| Archivo | Contenido |
|---|---|
| `src/App.tsx` | Navegación, progreso e inicio de los tests |
| `src/screens/` | Portada, categorías, tests, hacer un test, resultado, elegir modo y ajustes |
| `src/components/` | Botones, paneles, iconos, texto con definiciones y ampliar imagen |
| `src/lib/grading.ts`, `src/lib/status.ts` | Corrección y reglas de color según los fallos |
| `src/lib/storage.ts` | Guardar el progreso, exportar e importar |
| `src/theme.tsx` | Colores de los temas claro, oscuro y naranja |
| `src/datos/`, `assets/preguntas/` | Preguntas e imágenes (generado con `npm run datos`) |
| `android/` | Proyecto nativo. No lo regeneres con `expo prebuild --clean`: perdería sus ajustes |

## Progreso

Se guarda en el móvil. Las copias JSON son las mismas que en la web y en Windows, así que sirven para pasar el progreso de una versión a otra en **Ajustes**.

## Firma

El APK va firmado con la clave de pruebas de React Native (`android/app/debug.keystore`), que vale para instalarlo a mano. Para publicarlo en Google Play haría falta una clave propia.
