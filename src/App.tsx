import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Header } from './components/Header';
import { DefinitionProvider } from './components/RichText';
import { Button } from './components/ui';
import { familyQuestionIds, getFamily, getQuestions } from './lib/data';
import { EXAM_QUESTIONS, generateDgtExam, shuffle } from './lib/exam';
import type { Answers } from './lib/grading';
import { attemptKey, DEFAULT_PROGRESS, normalizeProgress } from './lib/progress';
import { readStored, writeStored } from './lib/storage';
import { Categories } from './screens/Categories';
import { Dashboard } from './screens/Dashboard';
import { LaunchSheet } from './screens/LaunchSheet';
import { SettingsSheet } from './screens/SettingsSheet';
import { TestRunner } from './screens/TestRunner';
import { Welcome } from './screens/Welcome';
import { ThemeProvider, useTheme } from './theme';
import type { Question, SpecialMode, TestAttempt, TestItem, TestMode, UserProgress } from './types';

interface ActiveSession {
  /** Distinto en cada test, para que ninguno herede el estado del anterior */
  key: number;
  familyId: number;
  testId: number | null;
  title: string;
  mode: TestMode;
  questions: Question[];
  startedAt: number;
  initialIndex?: number;
  initialAnswers?: Answers;
  initialElapsedSec?: number;
}

type ScreenName = 'welcome' | 'categories' | 'tests';

const RETO_QUESTIONS = 150;

function loadProgress(): UserProgress {
  const stored = readStored('progreso');
  return stored && typeof stored === 'object'
    ? normalizeProgress(stored as Record<string, unknown>)
    : DEFAULT_PROGRESS;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <DefinitionProvider>
          <Main />
        </DefinitionProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function Main() {
  const { colors } = useTheme();
  const [view, setView] = useState<ScreenName>('welcome');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [familyId, setFamilyId] = useState(134);
  const [progress, setProgress] = useState<UserProgress>(loadProgress);
  const [selectedTest, setSelectedTest] = useState<TestItem | null>(null);
  const [session, setSession] = useState<ActiveSession | null>(null);
  const sessionCount = useRef(0);

  const family = getFamily(familyId);
  const questionIds = useMemo(() => familyQuestionIds(family), [family]);

  // Cualquier cambio en el progreso se guarda al momento
  const savedProgress = useRef(progress);
  useEffect(() => {
    if (savedProgress.current === progress) return;
    savedProgress.current = progress;
    writeStored('progreso', progress);
  }, [progress]);

  // Los fallos y marcas se guardan juntos: aquí se cuentan solo los de esta categoría
  const errorIds = useMemo(
    () =>
      questionIds
        .filter((id) => progress.questionErrors[id] > 0)
        .sort((a, b) => progress.questionErrors[b] - progress.questionErrors[a]),
    [questionIds, progress.questionErrors]
  );
  const flaggedIds = useMemo(() => {
    const inFamily = new Set(questionIds);
    return progress.flaggedQuestions.filter((id) => inFamily.has(id));
  }, [questionIds, progress.flaggedQuestions]);

  const open = useCallback((next: Omit<ActiveSession, 'key' | 'startedAt'> & { startedAt?: number }) => {
    if (next.questions.length === 0) return;
    setSelectedTest(null);
    setSession({ startedAt: Date.now(), ...next, key: ++sessionCount.current });
  }, []);

  const startTest = useCallback(
    (test: TestItem, mode: TestMode) => {
      let ids = test.questionIds;
      if (mode === 'repaso') {
        const attempts = progress.attemptsByTest[attemptKey(familyId, test.id)] ?? [];
        const wrong = new Set(attempts[attempts.length - 1]?.wrongQuestionIds);
        const onlyWrong = ids.filter((id) => wrong.has(id));
        if (onlyWrong.length > 0) ids = onlyWrong;
      }
      open({ familyId, testId: test.id, title: `Test ${test.id}`, mode, questions: getQuestions(ids) });
    },
    [progress.attemptsByTest, familyId, open]
  );

  const startSpecial = useCallback(
    (mode: SpecialMode) => {
      const build: Record<SpecialMode, () => { title: string; questions: Question[] }> = {
        examen: () => ({ title: 'Simulacro Examen DGT', questions: generateDgtExam(getQuestions(questionIds)) }),
        aleatorio: () => ({
          title: 'Test Aleatorio',
          questions: getQuestions(shuffle(questionIds).slice(0, EXAM_QUESTIONS)),
        }),
        reto: () => ({
          title: 'Modo Reto',
          questions: getQuestions(shuffle(questionIds).slice(0, RETO_QUESTIONS)),
        }),
        mas_fallados: () => ({
          title: 'Más fallados',
          questions: getQuestions(errorIds.slice(0, EXAM_QUESTIONS)),
        }),
        errores: () => ({
          title: 'Test de errores',
          questions: getQuestions(shuffle(errorIds).slice(0, EXAM_QUESTIONS)),
        }),
      };
      open({ familyId, testId: null, mode, ...build[mode]() });
    },
    [familyId, questionIds, errorIds, open]
  );

  const startFlagged = useCallback(
    () =>
      open({
        familyId,
        testId: null,
        title: 'Preguntas marcadas',
        mode: 'repaso',
        questions: getQuestions(flaggedIds),
      }),
    [familyId, flaggedIds, open]
  );

  const resume = useCallback(() => {
    const last = progress.lastSession;
    if (!last) return;
    setFamilyId(last.familyId);
    setView('tests');
    open({
      familyId: last.familyId,
      testId: last.testId,
      title: last.title,
      mode: last.mode,
      questions: getQuestions(last.questionIds),
      startedAt: last.startedAt,
      initialIndex: last.currentIndex,
      initialAnswers: last.answers,
      initialElapsedSec: last.elapsedSec,
    });
  }, [progress.lastSession, open]);

  const toggleFlag = useCallback((id: number) => {
    setProgress((prev) => ({
      ...prev,
      flaggedQuestions: prev.flaggedQuestions.includes(id)
        ? prev.flaggedQuestions.filter((other) => other !== id)
        : [...prev.flaggedQuestions, id],
    }));
  }, []);

  const saveSession = useCallback(
    (currentIndex: number, answers: Answers, elapsedSec: number) => {
      if (!session) return;
      const { familyId, testId, title, mode, startedAt, questions } = session;
      setProgress((prev) => ({
        ...prev,
        lastSession: {
          familyId,
          testId,
          title,
          mode,
          currentIndex,
          answers,
          questionIds: questions.map((q) => q.id),
          startedAt,
          elapsedSec,
        },
      }));
    },
    [session]
  );

  const finishTest = useCallback(
    (attempt: TestAttempt, retoStreak = 0) => {
      if (!session) return;
      setProgress((prev) => {
        const questionErrors = { ...prev.questionErrors };
        for (const id of attempt.wrongQuestionIds) questionErrors[id] = (questionErrors[id] ?? 0) + 1;
        const attemptsByTest = { ...prev.attemptsByTest };
        if (session.testId !== null) {
          const key = attemptKey(session.familyId, session.testId);
          attemptsByTest[key] = [...(attemptsByTest[key] ?? []), attempt];
        }
        return {
          ...prev,
          attemptsByTest,
          questionErrors,
          lastSession: null,
          bestRetoStreak: Math.max(prev.bestRetoStreak, retoStreak),
        };
      });
    },
    [session]
  );

  const closeSession = useCallback(() => setSession(null), []);
  const goBack = useCallback(() => setView((v) => (v === 'tests' ? 'categories' : 'welcome')), []);

  // Botón Atrás del móvil. En la portada se deja a Android, que cierra la app.
  // Los tests y los paneles tienen su propia respuesta, que va antes que esta.
  useEffect(() => {
    if (view === 'welcome') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      goBack();
      return true;
    });
    return () => subscription.remove();
  }, [view, goBack]);

  const nextTest = useMemo(() => {
    if (!session || session.testId === null) return undefined;
    const i = family.tests.findIndex((t) => t.id === session.testId);
    return i === -1 ? undefined : family.tests[i + 1];
  }, [session, family]);

  const openSettings = () => setSettingsOpen(true);
  const settingsButton = <Button kind="plain" icon="settings" label="Ajustes" onPress={openSettings} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.window }}>
      <StatusBar style={colors.isDark ? 'light' : 'dark'} />

      {view === 'welcome' && (
        <Welcome
          lastSession={progress.lastSession}
          onOpenCategories={() => setView('categories')}
          onResume={resume}
          onOpenSettings={openSettings}
        />
      )}

      {view === 'categories' && (
        <>
          <Header backLabel="Portada" onBack={goBack}>
            {settingsButton}
          </Header>
          <Categories
            attemptsByTest={progress.attemptsByTest}
            onSelect={(id) => {
              setFamilyId(id);
              setView('tests');
            }}
          />
        </>
      )}

      {view === 'tests' && (
        <View style={{ flex: 1, display: session ? 'none' : 'flex' }}>
          <Header backLabel="Categorías" onBack={goBack}>
            {settingsButton}
          </Header>
          <Dashboard
            key={familyId}
            visible={!session}
            family={family}
            progress={progress}
            errorCount={errorIds.length}
            flaggedCount={flaggedIds.length}
            onSelectTest={setSelectedTest}
            onStartSpecial={startSpecial}
            onStartFlagged={startFlagged}
            onResumeSession={resume}
          />
        </View>
      )}

      {session && (
        <TestRunner
          key={session.key}
          title={session.title}
          mode={session.mode}
          questions={session.questions}
          initialIndex={session.initialIndex}
          initialAnswers={session.initialAnswers}
          initialElapsedSec={session.initialElapsedSec}
          flaggedQuestions={progress.flaggedQuestions}
          onToggleFlag={toggleFlag}
          onSaveSession={saveSession}
          onFinishTest={finishTest}
          onExit={closeSession}
          nextTestTitle={nextTest && `Test ${nextTest.id}`}
          onNextTest={
            nextTest && (() => startTest(nextTest, session.mode === 'repaso' ? 'estudio' : session.mode))
          }
        />
      )}

      <LaunchSheet
        familyName={family.name}
        test={selectedTest}
        attempts={selectedTest ? (progress.attemptsByTest[attemptKey(familyId, selectedTest.id)] ?? []) : []}
        onClose={() => setSelectedTest(null)}
        onStart={startTest}
      />
      <SettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        progress={progress}
        onImportProgress={setProgress}
        onResetProgress={() => setProgress(DEFAULT_PROGRESS)}
      />
    </View>
  );
}
