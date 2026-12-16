import { Car, ChevronLeft, Flame, Trophy } from 'lucide-react';

interface HeaderProps {
  familyName: string;
  totalQuestions: number;
  approvedCount: number;
  totalTests: number;
  bestStreak: number;
  onGoHome: () => void;
  showHomeButton: boolean;
}

export function Brand() {
  return (
    <span className="flex items-center gap-2.5">
      <span className="tile w-8 h-8 bg-accent">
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
  return (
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

        {showHomeButton && (
          <div className="hidden sm:flex items-center gap-4 text-[13px] text-label-2">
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
          </div>
        )}
      </div>
    </header>
  );
}
