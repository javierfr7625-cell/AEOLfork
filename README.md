# AEOLfork

Tests para preparar el examen del permiso B. Funciona como página web y como app de Windows.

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
| `build/`, `scripts/portable.mjs` | Icono y creación de la versión portable |
| `public/data/`, `public/images/` | Preguntas e imágenes |

## Colores de los tests

Según el último intento: sin hacer, sin color; 0 fallos, verde; de 1 a 3, gris; más de 3, rojo.

## Progreso

Se guarda en cada ordenador, en `%APPDATA%\AEOL Permiso B` (el nombre antiguo de la app, que se mantiene para no perder datos). Para llevarlo a otro equipo: **Ajustes > Exportar JSON** en el primero e **Importar JSON** en el segundo.
