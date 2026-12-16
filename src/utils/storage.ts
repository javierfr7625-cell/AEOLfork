import type { UserProgress } from '../types';

const STORAGE_KEY = 'aeol_permiso_b_progress_v1';

export const DEFAULT_PROGRESS: UserProgress = {
  attemptsByTest: {},
  questionErrors: {},
  flaggedQuestions: [],
  lastSession: null,
  bestRetoStreak: 0,
};

export function loadProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    return { ...DEFAULT_PROGRESS, ...JSON.parse(raw) };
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
