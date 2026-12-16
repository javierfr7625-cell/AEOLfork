import type { Question } from '../types';

export const EXAM_QUESTIONS = 30;
export const EXAM_DURATION_SEC = 30 * 60;

export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Preguntas de cada tema en el simulacro, con el mismo reparto que la web. */
const TARGET_BY_TEMA: Record<number, number> = {
  1: 5, // Uso de las vías, velocidad, prioridad
  2: 4, // Maniobras
  3: 5, // Señalización
  4: 1, // Luces
  5: 2, // Uso del vehículo
  6: 1, // Documentación
  7: 9, // Accidentes, factor humano, seguridad
  8: 1, // Primeros auxilios (PAS)
  9: 1, // Mecánica básica
  10: 1, // Técnicas de conducción
};

export function generateDgtExam(all: Question[]): Question[] {
  if (all.length <= EXAM_QUESTIONS) return shuffle(all);
  const picked: Question[] = [];
  for (const [tema, count] of Object.entries(TARGET_BY_TEMA)) {
    picked.push(...shuffle(all.filter((q) => q.tema === Number(tema))).slice(0, count));
  }
  // Si algún tema se queda corto, se completa con preguntas de cualquier otro
  const used = new Set(picked.map((q) => q.id));
  const rest = shuffle(all.filter((q) => !used.has(q.id)));
  return shuffle([...picked, ...rest.slice(0, EXAM_QUESTIONS - picked.length)]);
}
