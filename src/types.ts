/** Trozo de texto: "texto", [estilo, "texto"] o [estilo, "texto", "definición"]. Estilo: 1 negrita, 2 cursiva. */
export type Run = string | [style: number, text: string, definition?: string];

/** Bloque de una explicación del manual: párrafo, punto de lista o tabla. */
export type Block = { p: Run[] } | { li: Run[]; n: number; m: string } | { tabla: Run[][][] };

export interface Question {
  id: number;
  text: Run[];
  options: { label: string; text: Run[]; isCorrect: boolean }[];
  image: string | null;
  ref: string;
  tema: number | null;
  hasManual: boolean;
}

export interface TestItem {
  id: number;
  tema?: string;
  subtema?: string;
  questionIds: number[];
}

export interface Family {
  id: number;
  name: string;
  description: string;
  isThematic: boolean;
  tests: TestItem[];
}

export type TestMode = 'estudio' | 'examen' | 'repaso' | 'aleatorio' | 'errores' | 'mas_fallados' | 'reto';
export type SpecialMode = Extract<TestMode, 'examen' | 'aleatorio' | 'errores' | 'mas_fallados' | 'reto'>;

// Desde aquí, los mismos campos que la web y la app de Windows: así las copias JSON valen para todas.
export interface TestAttempt {
  date: string;
  mode: TestMode;
  errors: number;
  total: number;
  durationSec: number;
  wrongQuestionIds: number[];
}

export interface InProgressSession {
  familyId: number;
  testId: number | null;
  title: string;
  mode: TestMode;
  currentIndex: number;
  answers: Record<number, number>;
  questionIds: number[];
  startedAt: number;
  /** Solo en Android: segundos gastados al dejarlo a medias. Las otras versiones lo ignoran. */
  elapsedSec?: number;
}

export interface UserProgress {
  attemptsByTest: Record<string, TestAttempt[]>; // clave: `${familyId}:${testId}`
  questionErrors: Record<number, number>; // id de pregunta -> veces fallada
  flaggedQuestions: number[];
  lastSession: InProgressSession | null;
  bestRetoStreak: number;
}
