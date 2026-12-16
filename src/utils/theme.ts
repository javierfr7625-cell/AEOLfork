import { useEffect, useState } from 'react';

/** Temas disponibles. «auto» sigue el modo claro u oscuro del sistema. */
export type ThemeName = 'light' | 'dark' | 'orange';
export type ThemePref = ThemeName | 'auto';

const THEME_KEY = 'aeol_theme';

function parseTheme(value: string | null): ThemePref {
  // 'navy' era el antiguo tema azul oscuro, sustituido por el naranja
  if (value === 'navy') return 'orange';
  return value === 'light' || value === 'dark' || value === 'orange' ? value : 'auto';
}

function readStoredTheme(): ThemePref {
  try {
    return parseTheme(localStorage.getItem(THEME_KEY));
  } catch {
    return 'auto';
  }
}

// index.html aplica el tema guardado antes de cargar React para evitar parpadeos.
// Si cambias algo aquí, cámbialo también allí.
export function useTheme() {
  const [theme, setTheme] = useState<ThemePref>(readStoredTheme);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved: ThemeName = theme === 'auto' ? (mq.matches ? 'dark' : 'light') : theme;
      document.documentElement.dataset.theme = resolved;
    };
    apply();
    mq.addEventListener('change', apply);
    try {
      if (theme === 'auto') localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Sin almacenamiento, el tema dura lo que dure la pestaña
    }
    return () => mq.removeEventListener('change', apply);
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
