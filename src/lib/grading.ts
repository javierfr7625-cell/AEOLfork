import type { Question, TestMode } from '../types';

export type Answers = Record<number, number>;

export const isAnswered = (q: Question, answers: Answers) => answers[q.id] !== undefined;
export const isRight = (q: Question, answers: Answers) =>
  Boolean(q.options[answers[q.id]]?.isCorrect);

export interface Grade {
  /** Preguntas que cuentan para la nota */
  counted: Question[];
  wrong: Question[];
  correct: number;
}

/**
 * Corrige un test. Las preguntas en blanco son fallos, como en la DGT, salvo en el Reto:
 * allí se sirven 150 y solo cuentan las que se han llegado a contestar.
 */
export function gradeTest(questions: Question[], answers: Answers, mode: TestMode): Grade {
  const counted = mode === 'reto' ? questions.filter((q) => isAnswered(q, answers)) : questions;
  const wrong = counted.filter((q) => !isRight(q, answers));
  return { counted, wrong, correct: counted.length - wrong.length };
}
