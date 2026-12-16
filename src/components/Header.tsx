import { useEffect, useState } from 'react';
import { Car, Flame, Keyboard, Monitor, Moon, Sun, Trophy } from 'lucide-react';
import { ModalDialog } from './ModalDialog';

type ThemePref = 'light dark' | 'light' | 'dark';

interface HeaderProps {
  familyId: number;
  familyName: string;
  approvedCount: number;
  totalTests: number;
  bestStreak: number;
  onGoHome: () => void;
  showHomeButton: boolean;
}

export function Header({
  familyId,
  familyName,
  approvedCount,
  totalTests,
  bestStreak,
  onGoHome,
  showHomeButton,
}: HeaderProps) {
  const [theme, setTheme] = useState<ThemePref>(() => {
    try {
      const stored = localStorage.getItem('aeol_theme');
      if (stored === 'light' || stored === 'dark') return stored;
    } catch {}
    return 'light dark';
  });
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useEffect(() => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', theme);

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const applyDarkClass = () => {
      const isDark = theme === 'dark' || (theme === 'light dark' && mq.matches);
      document.documentElement.classList.toggle('dark', isDark);
    };
    applyDarkClass();

    mq.addEventListener('change', applyDarkClass);
    try {
      if (theme === 'light dark') {
        localStorage.removeItem('aeol_theme');
      } else {
        localStorage.setItem('aeol_theme', theme);
      }
    } catch {}
    return () => mq.removeEventListener('change', applyDarkClass);
  }, [theme]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'aeol_theme') {
        setTheme(e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'light dark');
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const cycleTheme = () => {
    setTheme((prev) => (prev === 'light dark' ? 'light' : prev === 'light' ? 'dark' : 'light dark'));
  };

  const themeLabel =
    theme === 'light' ? 'Tema claro' : theme === 'dark' ? 'Tema oscuro' : 'Tema del sistema';

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onGoHome}
              className="flex items-center gap-2.5 text-left group focus:outline-none"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-sky-500/20 group-hover:scale-105 transition-transform">
                <Car className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-base sm:text-lg tracking-tight leading-none">
                  AEOL <span className="text-sky-600 dark:text-sky-400">Permiso B</span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  [{familyId}] {familyName} · {totalTests} {totalTests === 1 ? 'test' : 'tests'}
                </div>
              </div>
            </button>

            {showHomeButton && (
              <button
                type="button"
                onClick={onGoHome}
                className="ml-2 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
              >
                ← Inicio
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
              <Trophy className="w-3.5 h-3.5" />
              <span>
                {approvedCount}/{totalTests} aprobados
              </span>
            </div>

            {bestStreak > 0 && (
              <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 text-amber-700 dark:text-amber-300 text-xs font-semibold">
                <Flame className="w-3.5 h-3.5" />
                <span>Récord reto: {bestStreak}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              title="Atajos de teclado"
              aria-label="Atajos de teclado"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
            >
              <Keyboard className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={cycleTheme}
              title={themeLabel}
              aria-label={themeLabel}
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-medium transition-colors"
            >
              {theme === 'light' ? (
                <Sun className="w-4 h-4 text-amber-500" />
              ) : theme === 'dark' ? (
                <Moon className="w-4 h-4 text-indigo-400" />
              ) : (
                <Monitor className="w-4 h-4 text-sky-500" />
              )}
              <span className="hidden lg:inline">{themeLabel}</span>
            </button>
          </div>
        </div>
      </header>

      <ModalDialog
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        labelledBy="shortcuts-title"
        maxWidthClass="max-w-md"
      >
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h1 id="shortcuts-title" className="text-lg font-bold flex items-center gap-2">
              <Keyboard className="w-5 h-5 text-sky-500" />
              Atajos de teclado en los tests
            </h1>
            <button
              type="button"
              onClick={() => setShortcutsOpen(false)}
              className="text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 px-2 py-1 rounded-lg"
            >
              Cerrar
            </button>
          </div>
          <div className="space-y-2.5 text-sm">
            {[
              ['A / 1', 'Seleccionar respuesta A'],
              ['B / 2', 'Seleccionar respuesta B'],
              ['C / 3', 'Seleccionar respuesta C'],
              ['→ / Enter', 'Siguiente pregunta'],
              ['←', 'Pregunta anterior'],
              ['E', 'Mostrar / ocultar explicación'],
              ['F', 'Marcar / desmarcar pregunta'],
            ].map(([key, desc]) => (
              <div
                key={key}
                className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0"
              >
                <span className="text-slate-600 dark:text-slate-300">{desc}</span>
                <kbd className="px-2 py-0.5 text-xs font-mono font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md">
                  {key}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      </ModalDialog>
    </>
  );
}
