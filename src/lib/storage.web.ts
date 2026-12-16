import type { StorageKey } from './storage';

// Versión para el navegador, solo para probar la app con «npm run web».

export function readStored(key: StorageKey): unknown {
  try {
    return JSON.parse(localStorage.getItem(`aeolfork_${key}`) ?? 'null');
  } catch {
    return null;
  }
}

export function writeStored(key: StorageKey, value: unknown): void {
  localStorage.setItem(`aeolfork_${key}`, JSON.stringify(value));
}

export async function saveBackup(name: string, json: string): Promise<boolean> {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  link.download = name;
  link.click();
  return true;
}

export async function shareBackup(name: string, json: string): Promise<void> {
  await saveBackup(name, json);
}

export function pickBackup(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.onchange = () => resolve(input.files?.[0]?.text() ?? null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}
