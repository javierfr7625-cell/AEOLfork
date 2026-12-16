import type { TestMode } from '../types';

export const MODE_LABELS: Record<TestMode, string> = {
  estudio: 'Estudio',
  examen: 'Examen DGT',
  repaso: 'Repaso',
  aleatorio: 'Aleatorio',
  errores: 'Test de errores',
  mas_fallados: 'Más fallados',
  reto: 'Modo Reto',
};

export const formatTime = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

/** «Test 12 · Examen DGT». Las prácticas ya llevan el modo en el título. */
export const sessionLabel = (title: string, mode: TestMode) =>
  /^Test \d/.test(title) ? `${title} · ${MODE_LABELS[mode]}` : title;
