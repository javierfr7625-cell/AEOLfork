import type { Block, Family, Question, Run, TestItem } from '../types';
import { IMAGENES } from '../datos/imagenes';
import { MANUAL } from '../datos/manual';

interface RawQuestion {
  texto: Run[];
  opciones: Run[][];
  correcta: number;
  imagen?: string;
  ref?: string;
  tema?: number;
  manual?: 1;
}
type RawTest = Omit<TestItem, 'questionIds'> & { preguntas: number[] };

const rawTests: Record<string, RawTest[]> = require('../datos/tests.json');
const rawFamilies: Omit<Family, 'tests'>[] = require('../datos/categorias.json');

export const FAMILIES: Family[] = rawFamilies.map((family) => ({
  ...family,
  tests: rawTests[family.id].map(({ preguntas, ...test }) => ({ ...test, questionIds: preguntas })),
}));

export const getFamily = (id: number): Family => FAMILIES.find((f) => f.id === id) ?? FAMILIES[0];

// El require va dentro de la función para que la portada salga sin esperar a las preguntas
const rawQuestions = (): Record<string, RawQuestion> => require('../datos/preguntas.json');

const cache = new Map<number, Question>();

export function getQuestion(id: number): Question | undefined {
  const cached = cache.get(id);
  if (cached) return cached;
  const raw = rawQuestions()[id];
  if (!raw) return undefined;
  const question: Question = {
    id,
    text: raw.texto,
    options: raw.opciones.map((text, i) => ({
      label: 'ABC'[i],
      text,
      isCorrect: i === raw.correcta,
    })),
    image: raw.imagen ?? null,
    ref: raw.ref ?? '',
    tema: raw.tema ?? null,
    hasManual: raw.manual === 1,
  };
  cache.set(id, question);
  return question;
}

export const getQuestions = (ids: number[]): Question[] =>
  ids.map(getQuestion).filter((q): q is Question => q !== undefined);

/** Ids de todas las preguntas de una categoría, sin repetir. */
export const familyQuestionIds = (family: Family): number[] => [
  ...new Set(family.tests.flatMap((t) => t.questionIds)),
];

export function getManual(questionId: number): Block[] {
  const file = MANUAL[questionId % MANUAL.length]() as Record<string, Block[]>;
  return file[questionId] ?? [];
}

export const imageSource = (image: string): number | undefined => IMAGENES[image]?.();

export const plainText = (runs: Run[]): string =>
  runs.map((r) => (typeof r === 'string' ? r : r[1])).join('');

/** Minúsculas y sin tildes, para que «senal» encuentre «Señal». */
export const normalizeText = (text: string): string =>
  text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const searchCache = new Map<number, string>();
export function questionSearchText(id: number): string {
  let text = searchCache.get(id);
  if (text === undefined) {
    const q = rawQuestions()[id];
    text = q ? normalizeText(`${id} ${plainText(q.texto)} ${q.ref ?? ''}`) : '';
    searchCache.set(id, text);
  }
  return text;
}
