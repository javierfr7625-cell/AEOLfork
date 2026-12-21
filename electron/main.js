import { app, BrowserWindow, Menu, net, protocol, shell } from 'electron';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');

// La app se sirve desde app://aeol/. No cambies esta dirección:
// el progreso guardado (localStorage) va asociado a ella.
const APP_URL = 'app://aeol/';

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

// La app se llamaba «AEOL Permiso B»: se mantiene su carpeta para no perder el progreso
app.setPath('userData', path.join(app.getPath('appData'), 'AEOL Permiso B'));

let mainWindow = null;

function serveFile(request) {
  const { pathname } = new URL(request.url);
  const file = path.join(DIST, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
  if (!file.startsWith(DIST + path.sep) || !existsSync(file)) {
    return new Response('No encontrado', { status: 404 });
  }
  return net.fetch(pathToFileURL(file).toString());
}

/** Devuelve una ruta libre en Descargas: copia.json, copia (2).json… */
function freeDownloadPath(filename) {
  const { name, ext } = path.parse(filename);
  let target = path.join(app.getPath('downloads'), filename);
  for (let n = 2; existsSync(target); n++) {
    target = path.join(app.getPath('downloads'), `${name} (${n})${ext}`);
  }
  return target;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 420,
    minHeight: 560,
    title: 'AEOLfork',
    backgroundColor: '#f5f5f7',
    show: false,
    // Sin corrector, la app no descarga diccionarios y funciona sin internet
    webPreferences: { spellcheck: false },
  });
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => (mainWindow = null));

  // La ventana solo muestra la app
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event) => {
    if (!event.url.startsWith(APP_URL)) event.preventDefault();
  });

  // «Exportar JSON»: guarda la copia en Descargas y la muestra en el Explorador
  mainWindow.webContents.session.on('will-download', (_event, item) => {
    const target = freeDownloadPath(item.getFilename());
    item.setSavePath(target);
    item.once('done', (_e, state) => {
      if (state === 'completed') shell.showItemInFolder(target);
    });
  });

  mainWindow.loadURL(APP_URL);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    protocol.handle('app', serveFile);
    createWindow();
  });
}
