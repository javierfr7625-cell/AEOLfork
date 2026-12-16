import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

// Todo lo que toca archivos del móvil está aquí. storage.web.ts hace lo mismo en el navegador
// y solo sirve para probar la app con «npm run web».

export type StorageKey = 'progreso' | 'tema';

const fileFor = (key: StorageKey) => new File(Paths.document, `${key}.json`);
const tempFor = (key: StorageKey) => new File(Paths.document, `${key}.tmp`);

export function readStored(key: StorageKey): unknown {
  // El .tmp solo queda si el móvil se apagó justo al guardar
  for (const file of [fileFor(key), tempFor(key)]) {
    try {
      if (file.exists) return JSON.parse(file.textSync());
    } catch {
      // Archivo dañado: se prueba el siguiente
    }
  }
  return null;
}

/** Escribe primero en un archivo temporal para no dejar nunca el progreso a medio escribir. */
export function writeStored(key: StorageKey, value: unknown): void {
  try {
    const temp = tempFor(key);
    temp.write(JSON.stringify(value));
    temp.moveSync(fileFor(key), { overwrite: true });
  } catch (error) {
    console.warn('No se pudo guardar', key, error);
  }
}

const isCancel = (error: unknown) => /cancel/i.test(String((error as Error)?.message ?? error));

/** Guarda la copia en la carpeta que elija el usuario. Devuelve false si cancela. */
export async function saveBackup(name: string, json: string): Promise<boolean> {
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync(
      'content://com.android.externalstorage.documents/document/primary%3ADocuments'
    );
  } catch (error) {
    if (isCancel(error)) return false;
    throw error;
  }
  folder.createFile(name, 'application/json').write(json);
  return true;
}

/** Abre el menú Compartir de Android (Drive, correo, WhatsApp, Bluetooth…). */
export async function shareBackup(name: string, json: string): Promise<void> {
  const file = new File(Paths.cache, name);
  file.write(json);
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: 'Enviar copia de AEOLfork',
  });
}

/** Devuelve el contenido del archivo elegido, o null si el usuario cancela. */
export async function pickBackup(): Promise<string | null> {
  // No se filtra por tipo: muchos móviles no reconocen los .json y los mostrarían en gris
  const picked = await File.pickFileAsync({ mimeTypes: ['*/*'] });
  return picked.canceled ? null : picked.result.text();
}
