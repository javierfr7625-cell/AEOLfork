import { useState } from 'react';
import { Car, ChevronLeft, Flame, Keyboard, Trophy } from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import { ThemePicker } from './ThemePicker';

interface HeaderProps {
  familyName: string;
  totalQuestions: number;
  approvedCount: number;
  totalTests: number;
  bestStreak: number;
  onGoHome: () => void;
  showHomeButton: boolean;
}

const SHORTCUTS = [
  ['A / 1', 'Seleccionar respuesta A'],
  ['B / 2', 'Seleccionar respuesta B'],
  ['C / 3', 'Seleccionar respuesta C'],
  ['→ / Enter', 'Siguiente pregunta'],
  ['←', 'Pregunta anterior'],
  ['E', 'Mostrar / ocultar explicación'],
  ['F', 'Marcar / desmarcar pregunta'],
];

export function Brand() {
  return (
    <span className="flex items-center gap-2.5">
      <span className="tile w-8 h-8 bg-sys-blue">
        <Car className="w-[18px] h-[18px]" />
      </span>
      <span className="font-semibold text-[15px] whitespace-nowrap">AEOL Permiso B</span>
    </span>
  );
}

export function Header({
  familyName,
  totalQuestions,
  approvedCount,
  totalTests,
  bestStreak,
  onGoHome,
  showHomeButton,
}: HeaderProps) {
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  return (
    <>
      <header
        className={`sticky top-0 z-30 border-b border-sep bg-window/80 backdrop-blur-xl ${
          showHomeButton ? '' : 'lg:pl-60'
        }`}
      >
        <div className="h-[52px] px-4 sm:px-6 flex items-center justify-between gap-3">
          {showHomeButton ? (
            <button type="button" onClick={onGoHome} className="tool -ml-2 !pl-1">
              <ChevronLeft className="w-5 h-5" />
              Inicio
            </button>
          ) : (
            <>
              <span className="lg:hidden">
                <Brand />
              </span>
              <span className="hidden lg:block leading-tight">
                <span className="block font-semibold text-[15px]">{familyName}</span>
                <span className="block text-xs text-label-2">
                  {totalTests} {totalTests === 1 ? 'test' : 'tests'} ·{' '}
                  {totalQuestions.toLocaleString('es-ES')} preguntas
                </span>
              </span>
            </>
          )}

          <div className="flex items-center gap-1">
            {showHomeButton && (
              <span className="hidden sm:flex items-center gap-4 mr-3 text-[13px] text-label-2">
                <span className="flex items-center gap-1.5">
                  <Trophy className="w-4 h-4" />
                  {approvedCount}/{totalTests} aprobados
                </span>
                {bestStreak > 0 && (
                  <span className="hidden md:flex items-center gap-1.5">
                    <Flame className="w-4 h-4" />
                    Récord reto: {bestStreak}
                  </span>
                )}
              </span>
            )}
            <button
              type="button"
              className="tool"
              onClick={() => setShortcutsOpen(true)}
              title="Atajos de teclado"
              aria-label="Atajos de teclado"
            >
              <Keyboard className="w-4 h-4" />
            </button>
            <ThemePicker />
          </div>
        </div>
      </header>

      <ModalDialog
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        labelledBy="shortcuts-title"
        maxWidthClass="max-w-md"
      >
        <div className="p-5">
          <h1 id="shortcuts-title" className="text-[15px] font-semibold mb-3">
            Atajos de teclado en los tests
          </h1>
          <dl className="rounded-lg bg-fill px-3.5 divide-y divide-sep">
            {SHORTCUTS.map(([key, desc]) => (
              <div key={key} className="flex items-center justify-between gap-4 py-2 text-[13px]">
                <dt>{desc}</dt>
                <dd>
                  <kbd className="font-sans text-label-2">{key}</kbd>
                </dd>
              </div>
            ))}
          </dl>
          <div className="flex justify-end mt-4">
            <button type="button" className="btn btn-primary" onClick={() => setShortcutsOpen(false)}>
              Cerrar
            </button>
          </div>
        </div>
      </ModalDialog>
    </>
  );
}
