import type { ThemeName, ThemePref } from '../utils/theme';

const THEMES: { value: ThemePref; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
  { value: 'orange', label: 'Naranja' },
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

interface ThemePickerProps {
  theme: ThemePref;
  onChange: (theme: ThemePref) => void;
}

export function ThemePicker({ theme, onChange }: ThemePickerProps) {
  return (
    <fieldset>
      <legend className="text-[13px] font-semibold mb-2.5">Apariencia</legend>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {THEMES.map(({ value, label }) => (
          <label key={value} className="text-center">
            <input
              type="radio"
              name="apariencia"
              value={value}
              checked={theme === value}
              onChange={() => onChange(value)}
              className="peer sr-only"
            />
            <span className="flex h-14 overflow-hidden rounded-lg border border-edge ring-offset-2 ring-offset-card peer-checked:ring-[2.5px] peer-checked:ring-accent peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-4 peer-focus-visible:outline-accent-text">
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
  );
}
