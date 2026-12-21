import type { TestAttempt, UserProgress } from '../types';

const STORAGE_KEY = 'aeol_permiso_b_progress_v1';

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

export function loadProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw);

    // Migrate legacy numeric keys (from family 134) to "134:<id>"
    const migratedAttempts: Record<string, TestAttempt[]> = {};
    if (parsed.attemptsByTest) {
      for (const [k, v] of Object.entries(parsed.attemptsByTest)) {
        const key = k.includes(':') ? k : `134:${k}`;
        migratedAttempts[key] = v as TestAttempt[];
      }
    }

    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      attemptsByTest: migratedAttempts,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota errors
  }
}

export function clearProgress(): UserProgress {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return DEFAULT_PROGRESS;
}

export function exportProgressJson(progress: UserProgress): string {
  return JSON.stringify(
    {
      app: 'aeol-permiso-b',
      version: 1,
      exportedAt: new Date().toISOString(),
      progress,
    },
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

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Estructura de archivo no válida.');
  }

  const candidate =
    'progress' in parsed && parsed.progress && typeof parsed.progress === 'object'
      ? (parsed.progress as Record<string, unknown>)
      : (parsed as Record<string, unknown>);

  if (
    !candidate.attemptsByTest &&
    !candidate.questionErrors &&
    !candidate.flaggedQuestions
  ) {
    throw new Error('El JSON no corresponde a una copia de seguridad de AEOL Permiso B.');
  }

  const migratedAttempts: Record<string, TestAttempt[]> = {};
  if (candidate.attemptsByTest && typeof candidate.attemptsByTest === 'object') {
    for (const [k, v] of Object.entries(candidate.attemptsByTest as Record<string, unknown>)) {
      if (Array.isArray(v)) {
        const key = k.includes(':') ? k : `134:${k}`;
        migratedAttempts[key] = v as TestAttempt[];
      }
    }
  }

  return {
    attemptsByTest: migratedAttempts,
    questionErrors:
      candidate.questionErrors && typeof candidate.questionErrors === 'object'
        ? (candidate.questionErrors as Record<number, number>)
        : {},
    flaggedQuestions: Array.isArray(candidate.flaggedQuestions)
      ? candidate.flaggedQuestions.filter((id): id is number => typeof id === 'number')
      : [],
    lastSession:
      candidate.lastSession && typeof candidate.lastSession === 'object'
        ? (candidate.lastSession as UserProgress['lastSession'])
        : null,
    bestRetoStreak: typeof candidate.bestRetoStreak === 'number' ? candidate.bestRetoStreak : 0,
  };
}
