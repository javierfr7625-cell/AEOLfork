import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  CircleDashed,
  Flame,
  LayoutGrid,
  Play,
  RotateCcw,
  Search,
  Shuffle,
  XCircle,
} from 'lucide-react';
import type { TestItem, TestMode, UserProgress } from '../types';
import { Brand } from './Header';
import { ModalDialog } from './ModalDialog';

interface DashboardProps {
  tests: TestItem[];
  progress: UserProgress;
  onSelectTest: (test: TestItem) => void;
  onStartSpecial: (mode: Extract<TestMode, 'aleatorio' | 'errores' | 'mas_fallados' | 'reto'>) => void;
  onStartFlagged: () => void;
  onResumeSession: () => void;
  onResetProgress: () => void;
}

type FilterTab = 'all' | 'pending' | 'failed' | 'passed';

export function Dashboard({
  tests,
  progress,
  onSelectTest,
  onStartSpecial,
  onStartFlagged,
  onResumeSession,
  onResetProgress,
}: DashboardProps) {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const stats = useMemo(() => {
    let passed = 0;
    let failed = 0;
    let pending = 0;
    for (const t of tests) {
      const attempts = progress.attemptsByTest[t.id] || [];
      if (attempts.length === 0) {
        pending++;
      } else {
        const last = attempts[attempts.length - 1];
        if (last.errors <= 3) passed++;
        else failed++;
      }
    }
    const totalErrorQuestions = Object.values(progress.questionErrors).filter((c) => c > 0).length;
    return {
      passed,
      failed,
      pending,
      pct: tests.length > 0 ? Math.round((passed / tests.length) * 100) : 0,
      totalErrorQuestions,
    };
  }, [tests, progress]);

  const filteredTests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tests.filter((t) => {
      const attempts = progress.attemptsByTest[t.id] || [];
      const last = attempts.length > 0 ? attempts[attempts.length - 1] : null;
      const inProgress =
        progress.lastSession?.testId === t.id &&
        Object.keys(progress.lastSession.answers).length > 0;

      if (filter === 'pending' && last !== null && !inProgress) return false;
      if (filter === 'passed' && (!last || last.errors > 3)) return false;
      if (filter === 'failed' && (!last || last.errors <= 3)) return false;

      if (!q) return true;
      if (String(t.id).includes(q) || `test ${t.id}`.includes(q)) return true;
      return t.questions.some(
        (qu) =>
          qu.questionHtml.toLowerCase().includes(q) ||
          String(qu.id).includes(q) ||
          qu.refLibro.toLowerCase().includes(q)
      );
    });
  }, [tests, progress, filter, searchQuery]);

  const hasErrors = stats.totalErrorQuestions > 0;

  const filters = [
    { key: 'all', label: 'Todos', title: 'Todos los tests', count: tests.length, Icon: LayoutGrid },
    { key: 'pending', label: 'Pendientes', title: 'Tests pendientes', count: stats.pending, Icon: CircleDashed },
    { key: 'failed', label: 'Suspendidos', title: 'Tests suspendidos', count: stats.failed, Icon: XCircle },
    { key: 'passed', label: 'Aprobados', title: 'Tests aprobados', count: stats.passed, Icon: CheckCircle2 },
  ] as const;

  const practice = [
    {
      label: 'Aleatorio',
      detail: '30 preguntas al azar',
      color: 'bg-sys-blue',
      Icon: Shuffle,
      disabled: false,
      onClick: () => onStartSpecial('aleatorio'),
    },
    {
      label: 'Más fallados',
      detail: hasErrors ? `${stats.totalErrorQuestions} preguntas` : 'Sin fallos aún',
      color: 'bg-sys-red',
      Icon: AlertTriangle,
      disabled: !hasErrors,
      onClick: () => onStartSpecial('mas_fallados'),
    },
    {
      label: 'Test de errores',
      detail: hasErrors ? 'Repaso personalizado' : 'Sin fallos aún',
      color: 'bg-sys-orange',
      Icon: RotateCcw,
      disabled: !hasErrors,
      onClick: () => onStartSpecial('errores'),
    },
    {
      label: 'Reto',
      detail:
        progress.bestRetoStreak > 0
          ? `Máx. 3 fallos · Récord: ${progress.bestRetoStreak}`
          : 'Supervivencia, máx. 3 fallos',
      color: 'bg-sys-purple',
      Icon: Flame,
      disabled: false,
      onClick: () => onStartSpecial('reto'),
    },
    {
      label: 'Marcadas',
      detail:
        progress.flaggedQuestions.length > 0
          ? `${progress.flaggedQuestions.length} ${progress.flaggedQuestions.length === 1 ? 'pregunta' : 'preguntas'}`
          : 'Ninguna marcada',
      color: 'bg-sys-gray',
      Icon: Bookmark,
      disabled: progress.flaggedQuestions.length === 0,
      onClick: onStartFlagged,
    },
  ];

  const practiceRows = practice.map(({ label, detail, color, Icon, disabled, onClick }) => (
    <button
      key={label}
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-left enabled:hover:bg-fill-hover disabled:opacity-50"
    >
      <span className={`tile w-7 h-7 ${color}`}>
        <Icon className="w-4 h-4" />
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block text-[13px] font-medium">{label}</span>
        <span className="block text-xs text-label-2 truncate">{detail}</span>
      </span>
    </button>
  ));

  return (
    <div className="lg:pl-60">
      {/* Barra lateral (pantallas grandes) */}
      <aside className="hidden lg:flex flex-col fixed inset-y-0 left-0 z-40 w-60 bg-sidebar border-r border-sep overflow-y-auto px-2.5 pb-4">
        <div className="h-[52px] shrink-0 flex items-center px-2">
          <Brand />
        </div>

        <h2 className="px-2 mt-3 mb-1 text-xs font-semibold text-label-2">Tests</h2>
        <nav aria-label="Filtrar tests" className="space-y-0.5">
          {filters.map(({ key, label, count, Icon }) => {
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                aria-pressed={active}
                className={`w-full flex items-center gap-2.5 h-8 px-2 rounded-lg text-[13px] ${
                  active ? 'bg-accent text-white' : 'hover:bg-fill-hover'
                }`}
              >
                <Icon className={`w-[17px] h-[17px] ${active ? '' : 'text-accent-text'}`} />
                <span className="font-medium">{label}</span>
                <span className={`ml-auto text-xs tabular-nums ${active ? '' : 'text-label-2'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </nav>

        <h2 className="px-2 mt-6 mb-1 text-xs font-semibold text-label-2">Practicar</h2>
        <div className="space-y-0.5">{practiceRows}</div>
      </aside>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h1 className="text-[26px] font-bold tracking-tight">
            {filters.find((f) => f.key === filter)!.title}
          </h1>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-label-2 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar test o palabra"
              aria-label="Buscar test por número o palabra clave"
              className="w-full h-8 pointer-coarse:h-10 pl-8 pr-2 text-[13px] pointer-coarse:text-base rounded-lg bg-fill border border-sep placeholder:text-label-2"
            />
          </div>
        </div>

        {progress.lastSession && (
          <section className="card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div>
              <div className="font-semibold">{progress.lastSession.title}</div>
              <div className="text-[13px] text-label-2">
                Lo dejaste en la pregunta {progress.lastSession.currentIndex + 1} de{' '}
                {progress.lastSession.questionIds.length}
              </div>
            </div>
            <button type="button" onClick={onResumeSession} className="btn btn-primary">
              <Play className="w-3.5 h-3.5 fill-current" />
              Reanudar
            </button>
          </section>
        )}

        {/* Progreso, como la barra de almacenamiento de macOS */}
        <section className="card px-4 py-3.5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-semibold">Progreso</h2>
            <span className="text-[13px] text-label-2 tabular-nums">
              {stats.passed} de {tests.length} aprobados ({stats.pct} %)
            </span>
          </div>
          <div className="flex gap-px h-4 mt-2.5 rounded-[5px] overflow-hidden bg-fill">
            <div className="bg-sys-green" style={{ width: `${(stats.passed / tests.length) * 100}%` }} />
            <div className="bg-sys-red" style={{ width: `${(stats.failed / tests.length) * 100}%` }} />
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mt-2.5 text-xs text-label-2">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sys-green" /> {stats.passed} aptos
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sys-red" /> {stats.failed} suspendidos
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-edge" /> {stats.pending} pendientes
            </span>
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="sm:ml-auto py-1 font-medium text-bad-text hover:underline"
            >
              Reiniciar tests…
            </button>
          </div>
        </section>

        {/* Sin barra lateral: prácticas y filtros dentro del contenido */}
        <section className="lg:hidden space-y-5">
          <div className="card p-2 grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-3 gap-1">
            {practiceRows}
          </div>
          <div className="-mx-4 px-4 overflow-x-auto">
            <div className="segmented">
              {filters.map(({ key, label, count }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  aria-pressed={filter === key}
                >
                  {label} <span className="text-label-2 tabular-nums">{count}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2.5">
          {filteredTests.map((test) => {
            const attempts = progress.attemptsByTest[test.id] || [];
            const last = attempts.length > 0 ? attempts[attempts.length - 1] : null;
            const isInProgress = progress.lastSession?.testId === test.id;

            let status = '30 preg.';
            let cardStyle = 'bg-card';
            let statusStyle = 'text-label-2';
            if (last) {
              const passed = last.errors <= 3;
              status = `${last.errors} ${last.errors === 1 ? 'fallo' : 'fallos'}`;
              cardStyle = passed ? 'bg-ok-soft' : 'bg-bad-soft';
              statusStyle = passed ? 'text-ok-text' : 'text-bad-text';
            } else if (isInProgress) {
              status = 'En curso';
              cardStyle = 'bg-warn-soft';
              statusStyle = 'text-warn-text';
            }

            return (
              <button
                key={test.id}
                type="button"
                onClick={() => onSelectTest(test)}
                aria-label={`Test ${test.id}, ${status}`}
                className={`relative flex flex-col items-center justify-center h-[72px] rounded-[10px] shadow-card hover:ring-2 hover:ring-accent active:brightness-95 ${cardStyle}`}
              >
                <span className="text-xl font-semibold leading-none tabular-nums">{test.id}</span>
                <span className={`flex items-center gap-1 mt-2 text-[11px] font-medium leading-none ${statusStyle}`}>
                  {last && (last.errors <= 3 ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />)}
                  {status}
                </span>
              </button>
            );
          })}
        </section>

        {filteredTests.length === 0 && (
          <p className="text-center py-12 text-label-2">
            No se encontraron tests con ese filtro o búsqueda.
          </p>
        )}
      </main>

      <ModalDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        labelledBy="reset-title"
        maxWidthClass="max-w-[300px]"
      >
        <div className="p-5 text-center">
          <span className="tile w-14 h-14 bg-sys-red mx-auto mb-3">
            <AlertTriangle className="w-8 h-8" />
          </span>
          <h1 id="reset-title" className="font-semibold text-[15px]">
            ¿Reiniciar todo el progreso?
          </h1>
          <p className="text-[13px] text-label-2 mt-1.5">
            Se borrarán tus resultados, estadísticas, errores guardados y preguntas marcadas en este navegador.
          </p>
          <div className="grid grid-cols-2 gap-2 mt-5">
            <button type="button" autoFocus className="btn" onClick={() => setResetConfirmOpen(false)}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                onResetProgress();
                setResetConfirmOpen(false);
              }}
            >
              Sí, reiniciar
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
