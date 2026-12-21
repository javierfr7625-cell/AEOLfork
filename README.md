# AEOLfork

Tests para preparar el examen del permiso B. Funciona como página web, como app de Windows y como app de Android.

## Seguir trabajando en otro ordenador

1. Instala [Node.js](https://nodejs.org) (versión LTS). Para subir cambios a GitHub, también [Git](https://git-scm.com).
2. Descomprime el proyecto y abre una terminal dentro de la carpeta.
3. Instala las dependencias. Solo hace falta la primera vez y necesita internet:

   ```
   npm install
   ```

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Abre la web en modo desarrollo: los cambios se ven al guardar |
| `npm run app` | Abre la app de escritorio con el código actual |
| `npm run app:portable` | Crea `release/AEOLfork (portable).exe`, que se abre sin instalar |
| `npm run app:windows` | Crea el instalador en `release/` |
| `npm run android:sync` | Pasa los cambios de la web al proyecto de Android (`android/`) |
| `npm run android` | Lo mismo y además abre el proyecto en Android Studio |

Los dos últimos hay que ejecutarlos en Windows. Antes de publicar una versión, sube el número `version` de `package.json`: la portable lo usa para saber si tiene que actualizar sus archivos.

## Dónde está cada cosa

| Archivo | Contenido |
|---|---|
| `src/App.tsx` | Navegación entre pantallas, carga de datos y progreso |
| `src/components/Welcome.tsx` | Portada |
| `src/components/Categories.tsx` | Lista de categorías con sus carreteras |
| `src/components/Dashboard.tsx` | Tests de una categoría, filtros y prácticas |
| `src/components/TestLaunchModal.tsx` | Elegir modo antes de empezar un test |
| `src/components/TestRunner.tsx` | Hacer el test y ver el resultado |
| `src/components/SettingsDialog.tsx` | Ajustes: apariencia, exportar, importar y borrar |
| `src/utils/status.ts` | Reglas de color según los fallos |
| `src/index.css` | Colores de los temas claro, oscuro y naranja |
| `electron/main.js` | Ventana de la app de Windows |
| `capacitor.config.ts`, `android/` | App de Android (Capacitor) |
| `src/utils/native.ts` | Lo que solo hace la app de Android: botón Atrás, barra de estado y exportar |
| `build/`, `scripts/portable.mjs` | Icono y creación de la versión portable |
| `public/data/`, `public/images/` | Preguntas e imágenes |

## Colores de los tests

Según el último intento: sin hacer, sin color; 0 fallos, verde; de 1 a 3, gris; más de 3, rojo.

## Progreso

Se guarda en cada ordenador, en `%APPDATA%\AEOL Permiso B` (el nombre antiguo de la app, que se mantiene para no perder datos). Para llevarlo a otro equipo: **Ajustes > Exportar JSON** en el primero e **Importar JSON** en el segundo.

## App de Android

**Para instalarla en el móvil no hace falta nada de esto:** descarga el `.apk` de la página de [Releases](https://github.com/javierfr7625-cell/AEOLfork/releases) y ábrelo en el móvil (Android 8 o superior). Si el móvil avisa de «orígenes desconocidos», hay que permitir la instalación desde el navegador o el gestor de archivos.

El código de la app de Android está en la rama `app-android`. Usa Capacitor: la app es la misma web de `dist/` dentro de una ventana de Android, igual que la de Windows usa Electron. El proyecto de Android Studio está en la carpeta `android/`.

Para compilarla tú mismo (necesita [Node.js](https://nodejs.org) 24 o superior y Android Studio):

1. `npm install`
2. `npm run android:sync` (compila la web y la copia dentro de `android/`)
3. En Android Studio, *File > Open* y elegir la carpeta `android`.
4. *Build > Generate App Bundles or APKs > Generate APKs*. El APK sale en `android/app/build/outputs/apk/debug/`.

Después de cambiar algo en `src/` hay que repetir el paso 2.

En el móvil, **Exportar JSON** guarda la copia en `Documentos/AEOLfork`. Si el móvil no deja, se abre el menú de compartir para guardarla en Drive, Archivos, etc. **Importar JSON** abre el selector de archivos de Android.
