import { Car, Play, Settings } from 'lucide-react';
import type { InProgressSession } from '../types';

interface WelcomeProps {
  lastSession: InProgressSession | null;
  onOpenCategories: () => void;
  onResume: () => void;
  onOpenSettings: () => void;
}

/** Líneas del carril en perspectiva: más cortas y finas cuanto más lejos. */
const LANE_MARKS = [0.04, 0.1, 0.19, 0.32, 0.5, 0.74].map((start) => {
  const end = start * 1.28 + 0.012;
  const half = (t: number) => 1 + t * 15;
  const y = (t: number) => t * 400;
  return `${600 - half(start)},${y(start)} ${600 + half(start)},${y(start)} ${600 + half(end)},${y(end)} ${600 - half(end)},${y(end)}`;
});

function Road() {
  return (
    <svg
      viewBox="0 0 1200 400"
      preserveAspectRatio="xMidYMin slice"
      aria-hidden="true"
      className="absolute inset-x-0 bottom-0 w-full h-[40dvh]"
    >
      <rect width="1200" height="400" className="fill-fill" />
      <polygon points="588,0 612,0 1130,400 70,400" className="fill-asphalt" />
      <polygon points="589,0 590,0 118,400 92,400" fill="#fff" opacity="0.75" />
      <polygon points="610,0 611,0 1108,400 1082,400" fill="#fff" opacity="0.75" />
      {LANE_MARKS.map((points) => (
        <polygon key={points} points={points} fill="#fff" opacity="0.9" />
      ))}
    </svg>
  );
}

export function Welcome({ lastSession, onOpenCategories, onResume, onOpenSettings }: WelcomeProps) {
  return (
    <main className="relative min-h-dvh overflow-hidden flex flex-col items-center">
      <Road />
      <div className="relative flex-1 max-h-[60dvh] w-full max-w-xl px-6 flex flex-col items-center justify-center text-center">
        <span className="tile w-20 h-20 bg-accent mb-6">
          <Car className="w-11 h-11" strokeWidth={1.75} />
        </span>
        <p className="text-lg text-label-2">Te damos la bienvenida a</p>
        <h1 className="text-6xl sm:text-7xl font-bold tracking-[-0.045em] leading-none mt-1.5">
          AEOLfork
        </h1>
        <p className="text-[15px] text-label-2 mt-4">Tests para preparar el examen del permiso B</p>

        <button
          type="button"
          autoFocus
          onClick={onOpenCategories}
          className="btn btn-primary mt-8 !min-h-12 !px-10 !text-base !rounded-xl"
        >
          Categorías
        </button>
        <div className="flex flex-wrap justify-center gap-2 mt-3">
          {lastSession && (
            <button type="button" onClick={onResume} className="tool">
              <Play className="w-3.5 h-3.5 fill-current" />
              Seguir con {lastSession.title}, pregunta {lastSession.currentIndex + 1}
            </button>
          )}
          <button type="button" onClick={onOpenSettings} className="tool">
            <Settings className="w-4 h-4" />
            Ajustes
          </button>
        </div>
      </div>
    </main>
  );
}
