import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Categories } from './components/Categories';
import { Dashboard } from './components/Dashboard';
import { Header } from './components/Header';
import { SettingsDialog } from './components/SettingsDialog';
import { TestLaunchModal } from './components/TestLaunchModal';
import { TestRunner } from './components/TestRunner';
import { Welcome } from './components/Welcome';
import type {
  FamilySummary,
  Question,
  TestAttempt,
  TestItem,
  TestMode,
  TestsDataset,
  UserProgress,
} from './types';
import { attemptKey, clearProgress, loadProgress, saveProgress } from './utils/storage';
import { exitAndroidApp, onAndroidBackButton } from './utils/native';
import { useTheme } from './utils/theme';

interface ActiveTestSession {
  familyId: number;
  testId: number | null;
  title: string;
  mode: TestMode;
  questions: Question[];
  initialIndex?: number;
  initialAnswers?: Record<number, number>;
}

type View = 'welcome' | 'categories' | 'tests';

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function generateDgtExam(allQuestions: Question[]): Question[] {
  if (allQuestions.length <= 30) {
    return shuffleArray(allQuestions);
  }

  // Real DGT Permiso B stratified distribution by syllabus topic (tema 1..10)
  const targetByTema: Record<number, number> = {
    1: 5, // Uso de las vías, velocidad, prioridad
    2: 4, // Maniobras
    3: 5, // Señalización
    4: 1, // Luces
    5: 2, // Uso del vehículo
    6: 1, // Documentación
    7: 9, // Accidentes, factor humano, seguridad
    8: 1, // Primeros auxilios (PAS)
    9: 1, // Mecánica básica
    10: 1, // Técnicas de conducción
  };

  const byTema = new Map<number, Question[]>();
  for (const q of allQuestions) {
    const t = q.tema ?? -1;
    if (!byTema.has(t)) byTema.set(t, []);
    byTema.get(t)!.push(q);
  }

  const picked: Question[] = [];
  const pickedIds = new Set<number>();

  for (const [temaStr, count] of Object.entries(targetByTema)) {
    const pool = shuffleArray(byTema.get(Number(temaStr)) || []);
    for (const q of pool.slice(0, count)) {
      picked.push(q);
      pickedIds.add(q.id);
    }
  }

  if (picked.length < 30) {
    const remaining = shuffleArray(allQuestions.filter((q) => !pickedIds.has(q.id)));
    for (const q of remaining.slice(0, 30 - picked.length)) {
      picked.push(q);
    }
  }

  return shuffleArray(picked);
}

export function App() {
  const [theme, setTheme] = useTheme();
  const [view, setView] = useState<View>('welcome');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [resumePending, setResumePending] = useState(false);
  const [families, setFamilies] = useState<FamilySummary[]>([]);
  const [activeFamilyId, setActiveFamilyId] = useState<number>(134);
  const [datasetsCache, setDatasetsCache] = useState<Record<number, TestsDataset>>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [selectedTestForModal, setSelectedTestForModal] = useState<TestItem | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveTestSession | null>(null);

  useEffect(() => {
    fetch('/data/families.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: FamilySummary[]) => setFamilies(data))
      .catch((err) => setLoadError(err.message));
  }, []);

  useEffect(() => {
    if (datasetsCache[activeFamilyId]) return;
    fetch(`/data/family_${activeFamilyId}.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: TestsDataset) => {
        setDatasetsCache((prev) => ({ ...prev, [activeFamilyId]: data }));
      })
      .catch((err) => setLoadError(err.message));
  }, [activeFamilyId, datasetsCache]);

  const dataset = datasetsCache[activeFamilyId] || null;

  const allQuestionsMap = useMemo(() => {
    const map = new Map<number, Question>();
    if (!dataset) return map;
    for (const t of dataset.tests) {
      for (const q of t.questions) {
        map.set(q.id, q);
      }
    }
    return map;
  }, [dataset]);

  // Los fallos y marcas se guardan juntos: aquí se cuentan solo los de esta categoría
  const errorCount = useMemo(
    () =>
      Object.entries(progress.questionErrors).filter(
        ([id, count]) => count > 0 && allQuestionsMap.has(Number(id))
      ).length,
    [progress.questionErrors, allQuestionsMap]
  );
  const flaggedCount = useMemo(
    () => progress.flaggedQuestions.filter((id) => allQuestionsMap.has(id)).length,
    [progress.flaggedQuestions, allQuestionsMap]
  );

  // Cada pantalla empieza arriba
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view, activeFamilyId, activeSession]);

  const updateProgress = useCallback((updater: (prev: UserProgress) => UserProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  const handleStartTest = useCallback(
    (test: TestItem, mode: TestMode) => {
      setSelectedTestForModal(null);
      let questions = test.questions;

      if (mode === 'repaso') {
        const atts = progress.attemptsByTest[attemptKey(activeFamilyId, test.id)] || [];
        const last = atts[atts.length - 1];
        if (last && last.wrongQuestionIds.length > 0) {
          const wrongSet = new Set(last.wrongQuestionIds);
          const filtered = test.questions.filter((q) => wrongSet.has(q.id));
          if (filtered.length > 0) questions = filtered;
        }
      }

      setActiveSession({
        familyId: activeFamilyId,
        testId: test.id,
        title: `Test ${test.id}`,
        mode,
        questions,
      });
    },
    [progress.attemptsByTest, activeFamilyId]
  );

  const handleStartSpecial = useCallback(
    (mode: Extract<TestMode, 'examen' | 'aleatorio' | 'errores' | 'mas_fallados' | 'reto'>) => {
      if (!dataset) return;
      const allQuestions = Array.from(allQuestionsMap.values());

      if (mode === 'aleatorio') {
        setActiveSession({
          familyId: activeFamilyId,
          testId: null,
          title: 'Test Aleatorio',
          mode: 'aleatorio',
          questions: shuffleArray(allQuestions).slice(0, 30),
        });
      } else if (mode === 'examen') {
        setActiveSession({
          familyId: activeFamilyId,
          testId: null,
          title: 'Simulacro Examen DGT',
          mode: 'examen',
          questions: generateDgtExam(allQuestions),
        });
      } else if (mode === 'reto') {
        setActiveSession({
          familyId: activeFamilyId,
          testId: null,
          title: 'Modo Reto',
          mode: 'reto',
          questions: shuffleArray(allQuestions).slice(0, 150),
        });
      } else if (mode === 'mas_fallados' || mode === 'errores') {
        const sortedIds = Object.entries(progress.questionErrors)
          .filter(([, count]) => count > 0)
          .sort((a, b) => b[1] - a[1])
          .map(([id]) => Number(id));
        const qs = sortedIds
          .map((id) => allQuestionsMap.get(id))
          .filter((q): q is Question => Boolean(q));
        const fallbackAll =
          qs.length > 0 ? qs : allQuestions.filter((q) => (progress.questionErrors[q.id] || 0) > 0);
        const selected =
          mode === 'errores' ? shuffleArray(fallbackAll).slice(0, 30) : fallbackAll.slice(0, 30);
        setActiveSession({
          familyId: activeFamilyId,
          testId: null,
          title: mode === 'errores' ? 'Test de Errores' : 'Más Fallados',
          mode,
          questions: selected,
        });
      }
    },
    [dataset, activeFamilyId, allQuestionsMap, progress.questionErrors]
  );

  const handleStartFlagged = useCallback(() => {
    const qs = progress.flaggedQuestions
      .map((id) => allQuestionsMap.get(id))
      .filter((q): q is Question => Boolean(q));
    if (qs.length === 0) return;
    setActiveSession({
      familyId: activeFamilyId,
      testId: null,
      title: 'Preguntas Marcadas',
      mode: 'repaso',
      questions: qs,
    });
  }, [progress.flaggedQuestions, allQuestionsMap, activeFamilyId]);

  const handleResumeSession = useCallback(() => {
    if (!progress.lastSession) return;
    setActiveFamilyId(progress.lastSession.familyId || 134);
    setView('tests');
    setResumePending(true);
  }, [progress.lastSession]);

  // El test a medias puede ser de otra categoría: se abre cuando sus preguntas han cargado
  useEffect(() => {
    if (!resumePending || !dataset) return;
    setResumePending(false);
    const s = progress.lastSession;
    if (!s) return;
    const questions = s.questionIds
      .map((id) => allQuestionsMap.get(id))
      .filter((q): q is Question => Boolean(q));
    if (questions.length === 0) return;
    setActiveSession({
      familyId: activeFamilyId,
      testId: s.testId,
      title: s.title,
      mode: s.mode,
      questions,
      initialIndex: s.currentIndex,
      initialAnswers: s.answers,
    });
  }, [resumePending, dataset, progress.lastSession, allQuestionsMap, activeFamilyId]);

  const handleToggleFlag = useCallback(
    (questionId: number) => {
      updateProgress((prev) => {
        const exists = prev.flaggedQuestions.includes(questionId);
        return {
          ...prev,
          flaggedQuestions: exists
            ? prev.flaggedQuestions.filter((id) => id !== questionId)
            : [...prev.flaggedQuestions, questionId],
        };
      });
    },
    [updateProgress]
  );

  const handleSaveSession = useCallback(
    (currentIndex: number, answers: Record<number, number>) => {
      if (!activeSession) return;
      updateProgress((prev) => ({
        ...prev,
        lastSession: {
          familyId: activeSession.familyId,
          testId: activeSession.testId,
          title: activeSession.title,
          mode: activeSession.mode,
          currentIndex,
          answers,
          questionIds: activeSession.questions.map((q) => q.id),
          startedAt: prev.lastSession?.startedAt ?? Date.now(),
        },
      }));
    },
    [activeSession, updateProgress]
  );

  const handleFinishTest = useCallback(
    (attempt: TestAttempt, wrongIds: number[], streak?: number) => {
      updateProgress((prev) => {
        const nextErrors = { ...prev.questionErrors };
        for (const id of wrongIds) {
          nextErrors[id] = (nextErrors[id] || 0) + 1;
        }
        const nextAttempts = { ...prev.attemptsByTest };
        if (activeSession?.testId !== null && activeSession?.testId !== undefined) {
          const key = attemptKey(activeSession.familyId, activeSession.testId);
          const existing = nextAttempts[key] || [];
          nextAttempts[key] = [...existing, attempt];
        }
        return {
          ...prev,
          attemptsByTest: nextAttempts,
          questionErrors: nextErrors,
          lastSession: null,
          bestRetoStreak:
            streak !== undefined ? Math.max(prev.bestRetoStreak, streak) : prev.bestRetoStreak,
        };
      });
    },
    [activeSession, updateProgress]
  );

  const handleResetProgress = useCallback(() => {
    setProgress(clearProgress());
  }, []);

  const handleImportProgress = useCallback((imported: UserProgress) => {
    saveProgress(imported);
    setProgress(imported);
  }, []);

  // Botón «Atrás» del móvil (solo Android): cierra la ventana abierta o vuelve a la pantalla anterior
  const handleAndroidBack = useRef<() => void>(() => {});
  handleAndroidBack.current = () => {
    const openDialogs = document.querySelectorAll<HTMLDialogElement>('dialog[open]');
    if (openDialogs.length > 0) {
      openDialogs[openDialogs.length - 1].close();
    } else if (view === 'tests' && activeSession) {
      setActiveSession(null);
    } else if (view === 'tests') {
      setView('categories');
    } else if (view === 'categories') {
      setView('welcome');
    } else {
      exitAndroidApp();
    }
  };
  useEffect(() => onAndroidBackButton(() => handleAndroidBack.current()), []);

  if (loadError) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6 text-center">
        <div className="max-w-md space-y-2">
          <h1 className="text-xl font-bold text-bad-text">Error cargando los tests</h1>
          <p className="text-[13px] text-label-2">{loadError}</p>
        </div>
      </div>
    );
  }

  const settings = (
    <SettingsDialog
      open={settingsOpen}
      onClose={() => setSettingsOpen(false)}
      progress={progress}
      onImportProgress={handleImportProgress}
      onResetProgress={handleResetProgress}
      theme={theme}
      onThemeChange={setTheme}
    />
  );

  if (view === 'welcome') {
    return (
      <>
        <Welcome
          lastSession={progress.lastSession}
          onOpenCategories={() => setView('categories')}
          onResume={handleResumeSession}
          onOpenSettings={() => setSettingsOpen(true)}
        />
        {settings}
      </>
    );
  }

  if (view === 'categories') {
    return (
      <>
        <Header
          backLabel="Portada"
          onBack={() => setView('welcome')}
          onOpenSettings={() => setSettingsOpen(true)}
        />
        <Categories
          families={families}
          progress={progress}
          onSelect={(id) => {
            setActiveFamilyId(id);
            setView('tests');
          }}
        />
        {settings}
      </>
    );
  }

  if (!dataset || resumePending) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-3">
        <div className="w-7 h-7 rounded-full border-2 border-accent-text border-t-transparent animate-spin" />
        <p className="text-[13px] text-label-2">Cargando los tests…</p>
      </div>
    );
  }

  const nextTestInOrder = (() => {
    if (!activeSession || activeSession.testId === null) return undefined;
    const idx = dataset.tests.findIndex((t) => t.id === activeSession.testId);
    if (idx === -1 || idx >= dataset.tests.length - 1) return undefined;
    return dataset.tests[idx + 1];
  })();

  return (
    <div className="min-h-dvh flex flex-col">
      <Header
        backLabel={activeSession ? 'Salir del test' : 'Categorías'}
        onBack={() => (activeSession ? setActiveSession(null) : setView('categories'))}
        onOpenSettings={activeSession ? undefined : () => setSettingsOpen(true)}
      >
        {activeSession && (
          <span className="text-[13px] text-label-2 truncate">{dataset.familyName}</span>
        )}
      </Header>

      {activeSession ? (
        <TestRunner
          key={`${activeSession.familyId}-${activeSession.testId ?? activeSession.title}-${activeSession.mode}`}
          testId={activeSession.testId}
          title={activeSession.title}
          mode={activeSession.mode}
          questions={activeSession.questions}
          initialIndex={activeSession.initialIndex}
          initialAnswers={activeSession.initialAnswers}
          flaggedQuestions={progress.flaggedQuestions}
          onToggleFlag={handleToggleFlag}
          onSaveSession={handleSaveSession}
          onFinishTest={handleFinishTest}
          onExit={() => setActiveSession(null)}
          nextTestTitle={nextTestInOrder ? `Test ${nextTestInOrder.id}` : undefined}
          onNextTest={
            nextTestInOrder
              ? () =>
                  handleStartTest(
                    nextTestInOrder,
                    activeSession.mode === 'repaso' ? 'estudio' : activeSession.mode
                  )
              : undefined
          }
        />
      ) : (
        <Dashboard
          key={activeFamilyId}
          familyId={activeFamilyId}
          familyName={dataset.familyName}
          isThematic={Boolean(dataset.isThematic)}
          tests={dataset.tests}
          progress={progress}
          errorCount={errorCount}
          flaggedCount={flaggedCount}
          onSelectTest={(t) => setSelectedTestForModal(t)}
          onStartSpecial={handleStartSpecial}
          onStartFlagged={handleStartFlagged}
          onResumeSession={handleResumeSession}
        />
      )}

      <TestLaunchModal
        familyName={dataset.familyName}
        test={selectedTestForModal}
        attempts={
          selectedTestForModal
            ? progress.attemptsByTest[attemptKey(activeFamilyId, selectedTestForModal.id)] || []
            : []
        }
        onClose={() => setSelectedTestForModal(null)}
        onStart={handleStartTest}
      />
      {settings}
    </div>
  );
}
export default App;
