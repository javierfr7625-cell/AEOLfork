export interface QuestionOption {
  label: string;
  textHtml: string;
  isCorrect: boolean;
}

export interface Question {
  index: number;
  id: number;
  questionHtml: string;
  image: string | null;
  refLibro: string;
  tema: number | null;
  capitulo: number | null;
  explanationHtml: string;
  options: QuestionOption[];
}

export interface TestItem {
  id: number;
  title: string;
  tema?: string;
  subtema?: string;
  questions: Question[];
}

export interface FamilySummary {
  id: number;
  name: string;
  description: string;
  isThematic: boolean;
  testsCount: number;
  questionsCount: number;
  /** Ids de los tests en orden, para pintar el progreso sin cargar las preguntas */
  testIds: number[];
}

export interface TestsDataset {
  familyId: number;
  familyName: string;
  isThematic?: boolean;
  tests: TestItem[];
}

export type TestMode = 'estudio' | 'examen' | 'repaso' | 'aleatorio' | 'errores' | 'mas_fallados' | 'reto';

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
}

export interface UserProgress {
  attemptsByTest: Record<string, TestAttempt[]>; // key: `${familyId}:${testId}`
  questionErrors: Record<number, number>; // questionId -> failure count
  flaggedQuestions: number[];
  lastSession: InProgressSession | null;
  bestRetoStreak: number;
}
