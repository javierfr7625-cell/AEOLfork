import type { ReactNode } from 'react';
import { ChevronLeft, Settings } from 'lucide-react';

interface HeaderProps {
  backLabel: string;
  onBack: () => void;
  onOpenSettings?: () => void;
  children?: ReactNode;
}

export function Header({ backLabel, onBack, onOpenSettings, children }: HeaderProps) {
  return (
    <header className="sticky top-[env(safe-area-inset-top)] z-30 border-b border-sep bg-window/85 backdrop-blur-xl">
      <div className="h-[52px] max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="tool -ml-2 !pl-1">
          <ChevronLeft className="w-5 h-5" />
          {backLabel}
        </button>
        {children}
        {onOpenSettings && (
          <button type="button" onClick={onOpenSettings} className="tool -mr-2">
            <Settings className="w-4 h-4" />
            Ajustes
          </button>
        )}
      </div>
    </header>
  );
}
