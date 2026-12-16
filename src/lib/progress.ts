import type { TestAttempt, UserProgress } from '../types';

export const DEFAULT_PROGRESS: UserProgress = {
  attemptsByTest: {},
  questionErrors: {},
  flaggedQuestions: [],
  lastSession: null,
  bestRetoStreak: 0,
};

export function attemptKey(familyId: number, testId: number): string {
  return `${familyId}:${testId}`;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

/** Deja el progreso con la forma correcta, venga del móvil, de la web o de Windows. */
export function normalizeProgress(candidate: Record<string, unknown>): UserProgress {
  const attemptsByTest: Record<string, TestAttempt[]> = {};
  if (isObject(candidate.attemptsByTest)) {
    for (const [k, v] of Object.entries(candidate.attemptsByTest)) {
      // Las copias más antiguas guardaban solo el número del test, siempre de la categoría 134
      if (Array.isArray(v)) attemptsByTest[k.includes(':') ? k : `134:${k}`] = v as TestAttempt[];
    }
  }
  const session = candidate.lastSession;
  const validSession =
    isObject(session) && Array.isArray(session.questionIds) && isObject(session.answers);
  return {
    attemptsByTest,
    questionErrors: isObject(candidate.questionErrors)
      ? (candidate.questionErrors as Record<number, number>)
      : {},
    flaggedQuestions: Array.isArray(candidate.flaggedQuestions)
      ? candidate.flaggedQuestions.filter((id): id is number => typeof id === 'number')
      : [],
    lastSession: validSession ? (session as unknown as UserProgress['lastSession']) : null,
    bestRetoStreak: typeof candidate.bestRetoStreak === 'number' ? candidate.bestRetoStreak : 0,
  };
}

export function exportProgressJson(progress: UserProgress): string {
  return JSON.stringify(
    { app: 'aeol-permiso-b', version: 1, exportedAt: new Date().toISOString(), progress },
    null,
    2
  );
}

export function parseImportedProgress(rawText: string): UserProgress {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('El archivo no contiene un JSON válido.');
  }
  if (!isObject(parsed)) throw new Error('Estructura de archivo no válida.');
  const candidate = isObject(parsed.progress) ? parsed.progress : parsed;
  if (!candidate.attemptsByTest && !candidate.questionErrors && !candidate.flaggedQuestions) {
    throw new Error('El JSON no corresponde a una copia de seguridad de AEOLfork.');
  }
  return normalizeProgress(candidate);
}
