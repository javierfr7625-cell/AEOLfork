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
  questions: Question[];
}

export interface TestsDataset {
  familyId: number;
  familyName: string;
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
  testId: number | null;
  title: string;
  mode: TestMode;
  currentIndex: number;
  answers: Record<number, number>; // questionId -> selected option index (0, 1, 2)
  questionIds: number[];
  startedAt: number;
}

export interface UserProgress {
  attemptsByTest: Record<number, TestAttempt[]>;
  questionErrors: Record<number, number>; // questionId -> failure count
  flaggedQuestions: number[];
  lastSession: InProgressSession | null;
  bestRetoStreak: number;
}
