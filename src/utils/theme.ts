import { useEffect, useState } from 'react';
import { setSystemBarsForTheme } from './native';

export type ThemeName = 'light' | 'dark' | 'orange';

const THEME_KEY = 'aeol_theme';

/** Si no hay ningún tema guardado, se usa el claro. */
function parseTheme(value: string | null): ThemeName {
  // 'navy' era el antiguo tema azul oscuro, sustituido por el naranja
  if (value === 'navy') return 'orange';
  return value === 'dark' || value === 'orange' ? value : 'light';
}

function readStoredTheme(): ThemeName {
  try {
    return parseTheme(localStorage.getItem(THEME_KEY));
  } catch {
    return 'light';
  }
}

// index.html aplica el tema guardado antes de cargar React para evitar parpadeos.
// Si cambias algo aquí, cámbialo también allí.
export function useTheme() {
  const [theme, setTheme] = useState<ThemeName>(readStoredTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    // En Android, iconos de la barra de estado oscuros en el tema claro y claros en los demás
    setSystemBarsForTheme(theme !== 'light');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Sin almacenamiento, el tema dura lo que dure la pestaña
    }
  }, [theme]);

  // Sincroniza el tema entre pestañas abiertas
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_KEY) setTheme(parseTheme(e.newValue));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return [theme, setTheme] as const;
}
