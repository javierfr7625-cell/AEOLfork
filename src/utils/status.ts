import type { TestAttempt } from '../types';

/** Resultado de un test según su último intento. */
export type TestStatus = 'pending' | 'perfect' | 'passed' | 'failed';

export const MAX_ERRORS = 3;

export function statusFromErrors(errors: number): TestStatus {
  if (errors === 0) return 'perfect';
  return errors <= MAX_ERRORS ? 'passed' : 'failed';
}

export function getStatus(attempts: TestAttempt[] | undefined): TestStatus {
  const last = attempts?.[attempts.length - 1];
  return last ? statusFromErrors(last.errors) : 'pending';
}

export function countByStatus(statuses: TestStatus[]): Record<TestStatus, number> {
  const counts = { pending: 0, perfect: 0, passed: 0, failed: 0 };
  for (const s of statuses) counts[s]++;
  return counts;
}

/** Sin hacer: sin color. 0 fallos: verde. De 1 a 3: gris. Más de 3: rojo. */
export const TILE_STYLE: Record<TestStatus, string> = {
  pending: 'border border-edge hover:bg-fill',
  perfect: 'bg-ok text-white',
  passed: 'bg-mid text-label',
  failed: 'bg-bad text-white',
};

export const STATUS_TEXT: Record<TestStatus, string> = {
  pending: 'text-label-2',
  perfect: 'text-ok-text',
  passed: 'text-label-2',
  failed: 'text-bad-text',
};
