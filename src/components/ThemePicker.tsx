import { useEffect, useRef, useState } from 'react';
import { Contrast } from 'lucide-react';
import { useTheme, type ThemeName, type ThemePref } from '../utils/theme';

const THEMES: { value: ThemePref; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
  { value: 'navy', label: 'Azul oscuro' },
  { value: 'auto', label: 'Automático' },
];

/** Ventana en miniatura pintada con los colores reales del tema. */
function MiniWindow({ theme }: { theme: ThemeName }) {
  return (
    <span data-theme={theme} className="flex flex-1 min-w-0 bg-window">
      <span className="w-1/3 bg-sidebar border-r border-sep" />
      <span className="flex-1 p-1.5 space-y-1">
        <span className="block h-1.5 w-3/4 rounded-full bg-accent" />
        <span className="block h-4 rounded-[3px] bg-card shadow-card" />
      </span>
    </span>
  );
}

export function ThemePicker() {
  const [theme, setTheme] = useTheme();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    rootRef.current?.querySelector<HTMLInputElement>('input:checked')?.focus();

    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        className="tool"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Apariencia"
        title="Apariencia"
      >
        <Contrast className="w-4 h-4" />
        <span className="hidden sm:inline">Apariencia</span>
      </button>

      {open && (
        <fieldset className="absolute right-0 top-full mt-2 w-72 p-3.5 rounded-xl bg-card shadow-pop">
          <legend className="sr-only">Apariencia</legend>
          <div className="grid grid-cols-2 gap-3">
            {THEMES.map(({ value, label }) => (
              <label key={value} className="group text-center">
                <input
                  type="radio"
                  name="apariencia"
                  value={value}
                  checked={theme === value}
                  onChange={() => setTheme(value)}
                  className="peer sr-only"
                />
                <span className="flex h-16 overflow-hidden rounded-lg border border-edge ring-offset-2 ring-offset-card peer-checked:ring-[2.5px] peer-checked:ring-accent">
                  {value === 'auto' ? (
                    <>
                      <MiniWindow theme="light" />
                      <MiniWindow theme="dark" />
                    </>
                  ) : (
                    <MiniWindow theme={value} />
                  )}
                </span>
                <span className="mt-1.5 block text-xs text-label-2 peer-checked:font-semibold peer-checked:text-label">
                  {label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );
}
