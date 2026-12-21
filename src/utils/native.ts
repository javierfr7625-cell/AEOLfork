// Funciones que solo se usan en la app de Android.
// En la web y en la app de Windows no hacen nada: allí todo sigue igual que antes.
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

/** true solo cuando la app se está ejecutando en un móvil Android. */
export const isAndroidApp = Capacitor.isNativePlatform();

const BACKUP_FOLDER = 'AEOLfork';

/** Busca un nombre libre: copia.json, copia (2).json, copia (3).json… */
async function freeBackupPath(filename: string): Promise<string> {
  const dot = filename.lastIndexOf('.');
  const name = filename.slice(0, dot);
  const ext = filename.slice(dot);
  for (let n = 1; n < 100; n++) {
    const candidate = `${BACKUP_FOLDER}/${n === 1 ? name : `${name} (${n})`}${ext}`;
    try {
      await Filesystem.stat({ path: candidate, directory: Directory.Documents });
    } catch {
      return candidate; // No existe: se puede usar
    }
  }
  return `${BACKUP_FOLDER}/${name}-${Date.now()}${ext}`;
}

/**
 * «Exportar JSON» en Android.
 * Guarda la copia en Documentos/AEOLfork. Si el móvil no deja escribir ahí,
 * abre el menú de compartir para guardarla en Drive, en Archivos, enviarla por WhatsApp…
 * Devuelve el mensaje que se enseña al usuario.
 */
export async function saveBackupOnAndroid(filename: string, json: string): Promise<string> {
  try {
    const path = await freeBackupPath(filename);
    await Filesystem.writeFile({
      path,
      data: json,
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    return `Copia guardada en Documentos/${path}.`;
  } catch {
    const { uri } = await Filesystem.writeFile({
      path: filename,
      data: json,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({ title: 'Copia de AEOLfork', files: [uri] });
    return 'Elige dónde guardar la copia en el menú de compartir.';
  }
}

/** Pone los iconos de la barra de estado en oscuro o en claro según el tema. */
export function setSystemBarsForTheme(darkTheme: boolean): void {
  if (!isAndroidApp) return;
  SystemBars.setStyle({ style: darkTheme ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(
    () => {}
  );
}

/** Escucha el botón «Atrás» del móvil. Devuelve una función para dejar de escucharlo. */
export function onAndroidBackButton(handler: () => void): () => void {
  if (!isAndroidApp) return () => {};
  const listener = App.addListener('backButton', handler);
  return () => {
    listener.then((l) => l.remove());
  };
}

/** Cierra la app (solo Android). */
export function exitAndroidApp(): void {
  if (isAndroidApp) App.exitApp();
}
