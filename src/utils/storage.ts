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
