import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Flame,
  History,
  Layers,
  Play,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { FamilySummary, TestItem, TestMode, UserProgress } from '../types';
import { attemptKey } from '../utils/storage';
import { ModalDialog } from './ModalDialog';

interface DashboardProps {
  families: FamilySummary[];
  activeFamilyId: number;
  familyName: string;
  isThematic: boolean;
  tests: TestItem[];
  progress: UserProgress;
  onSelectFamily: (familyId: number) => void;
  onSelectTest: (test: TestItem) => void;
  onStartSpecial: (mode: Extract<TestMode, 'aleatorio' | 'errores' | 'mas_fallados' | 'reto'>) => void;
  onStartFlagged: () => void;
  onResumeSession: () => void;
  onResetProgress: () => void;
}

type FilterTab = 'all' | 'pending' | 'failed' | 'passed';

export function Dashboard({
  families,
  activeFamilyId,
  familyName,
  isThematic,
  tests,
  progress,
  onSelectFamily,
  onSelectTest,
  onStartSpecial,
  onStartFlagged,
  onResumeSession,
  onResetProgress,
}: DashboardProps) {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [expandedTemas, setExpandedTemas] = useState<Record<string, boolean>>({});

  const stats = useMemo(() => {
    let passed = 0;
    let failed = 0;
    let pending = 0;
    let totalQuestions = 0;
    for (const t of tests) {
      totalQuestions += t.questions.length;
      const attempts = progress.attemptsByTest[attemptKey(activeFamilyId, t.id)] || [];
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
      totalQuestions,
      pct: tests.length > 0 ? Math.round((passed / tests.length) * 100) : 0,
      totalErrorQuestions,
    };
  }, [tests, progress, activeFamilyId]);

  const filteredTests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tests.filter((t) => {
      const attempts = progress.attemptsByTest[attemptKey(activeFamilyId, t.id)] || [];
      const last = attempts.length > 0 ? attempts[attempts.length - 1] : null;
      const inProgress =
        progress.lastSession?.familyId === activeFamilyId &&
        progress.lastSession?.testId === t.id &&
        Object.keys(progress.lastSession.answers).length > 0;

      if (filter === 'pending' && last !== null && !inProgress) return false;
      if (filter === 'passed' && (!last || last.errors > 3)) return false;
      if (filter === 'failed' && (!last || last.errors <= 3)) return false;

      if (!q) return true;
      if (String(t.id).includes(q) || `test ${t.id}`.includes(q)) return true;
      if (t.tema?.toLowerCase().includes(q) || t.subtema?.toLowerCase().includes(q)) return true;
      return t.questions.some(
        (qu) =>
          qu.questionHtml.toLowerCase().includes(q) ||
          String(qu.id).includes(q) ||
          qu.refLibro.toLowerCase().includes(q)
      );
    });
  }, [tests, progress, activeFamilyId, filter, searchQuery]);

  // Group tests by Tema -> Subtema for thematic families (735)
  const thematicGroups = useMemo(() => {
    if (!isThematic) return [];
    const temaMap = new Map<string, Map<string, TestItem[]>>();
    for (const t of filteredTests) {
      const tema = t.tema || 'Otros';
      const subtema = t.subtema || 'General';
      if (!temaMap.has(tema)) temaMap.set(tema, new Map());
      const subMap = temaMap.get(tema)!;
      if (!subMap.has(subtema)) subMap.set(subtema, []);
      subMap.get(subtema)!.push(t);
    }
    return Array.from(temaMap.entries()).map(([tema, subMap]) => ({
      tema,
      subtemas: Array.from(subMap.entries()).map(([subtema, items]) => ({
        subtema,
        tests: items,
      })),
    }));
  }, [isThematic, filteredTests]);

  const allExpanded =
    thematicGroups.length > 0 && thematicGroups.every((g) => expandedTemas[g.tema] === true);

  const toggleAllTemas = () => {
    const nextVal = !allExpanded;
    const next: Record<string, boolean> = {};
    for (const g of thematicGroups) {
      next[g.tema] = nextVal;
    }
    setExpandedTemas(next);
  };

  const renderTestCard = (test: TestItem) => {
    const attempts = progress.attemptsByTest[attemptKey(activeFamilyId, test.id)] || [];
    const last = attempts.length > 0 ? attempts[attempts.length - 1] : null;
    const isInProgress =
      progress.lastSession?.familyId === activeFamilyId &&
      progress.lastSession?.testId === test.id;

    let cardStyle =
      'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-500 text-slate-800 dark:text-slate-100';
    let badge = null;

    if (last && last.errors <= 3) {
      cardStyle =
        'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 hover:border-emerald-500 text-emerald-900 dark:text-emerald-100';
      badge = (
        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-3 h-3" /> {last.errors}
        </span>
      );
    } else if (last && last.errors > 3) {
      cardStyle =
        'bg-rose-50/90 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 hover:border-rose-500 text-rose-900 dark:text-rose-100';
      badge = (
        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300">
          <XCircle className="w-3 h-3" /> {last.errors}
        </span>
      );
    } else if (isInProgress) {
      cardStyle =
        'bg-amber-50/90 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 hover:border-amber-500 text-amber-900 dark:text-amber-100';
      badge = (
        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
          <History className="w-3 h-3" /> En curso
        </span>
      );
    }

    return (
      <button
        key={test.id}
        type="button"
        onClick={() => onSelectTest(test)}
        className={`group relative flex flex-col items-center justify-center py-3 px-2 rounded-xl border transition-all hover:-translate-y-0.5 hover:shadow-md ${cardStyle}`}
      >
        <span className="text-base sm:text-lg font-extrabold leading-none">{test.id}</span>
        <div className="mt-1.5 h-3.5 flex items-center justify-center">
          {badge ?? (
            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
              {test.questions.length} preg.
            </span>
          )}
        </div>
      </button>
    );
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Family Switcher */}
      <section className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
          <Layers className="w-3.5 h-3.5" /> Categoría:
        </span>
        {families.map((fam) => {
          const active = fam.id === activeFamilyId;
          return (
            <button
              key={fam.id}
              type="button"
              onClick={() => {
                setFilter('all');
                setSearchQuery('');
                onSelectFamily(fam.id);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all flex items-center gap-2 ${
                active
                  ? 'bg-sky-600 text-white border-sky-600 shadow-sm shadow-sky-500/25'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-sky-400 dark:hover:border-sky-500'
              }`}
            >
              <span>{fam.name}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {fam.testsCount}
              </span>
            </button>
          );
        })}
      </section>

      {/* Hero / Progress Card */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              Familia {activeFamilyId} · Permiso B
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{familyName}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {tests.length} {tests.length === 1 ? 'test disponible' : 'tests disponibles'} ·{' '}
              {stats.totalQuestions.toLocaleString('es-ES')} preguntas con imágenes y explicaciones del manual.
            </p>
          </div>

          <div className="w-full lg:w-80 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-600 dark:text-slate-300">Progreso en esta categoría</span>
              <span className="text-sky-600 dark:text-sky-400">
                {stats.passed}/{tests.length} aprobados ({stats.pct}%)
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-500"
                style={{ width: `${stats.pct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-0.5">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> {stats.passed} aptos
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-500" /> {stats.failed} suspendidos
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-slate-400" /> {stats.pending} pendientes
              </span>
            </div>
          </div>
        </div>

        {/* Special Modes Toolbar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => onStartSpecial('aleatorio')}
            className="flex items-center gap-3 p-3.5 rounded-xl bg-amber-50/80 hover:bg-amber-100/80 dark:bg-amber-950/30 dark:hover:bg-amber-950/60 border border-amber-200/80 dark:border-amber-800/50 text-left transition-all group"
          >
            <div className="w-9 h-9 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
              <Shuffle className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm truncate">Aleatorio</div>
              <div className="text-xs text-slate-600 dark:text-slate-400 truncate">30 al azar</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onStartSpecial('mas_fallados')}
            disabled={stats.totalErrorQuestions === 0}
            className="flex items-center gap-3 p-3.5 rounded-xl bg-rose-50/80 hover:bg-rose-100/80 disabled:opacity-50 disabled:pointer-events-none dark:bg-rose-950/30 dark:hover:bg-rose-950/60 border border-rose-200/80 dark:border-rose-800/50 text-left transition-all group"
          >
            <div className="w-9 h-9 rounded-lg bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm truncate">Más fallados</div>
              <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                {stats.totalErrorQuestions > 0
                  ? `${stats.totalErrorQuestions} preguntas`
                  : 'Sin fallos aún'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onStartSpecial('errores')}
            disabled={stats.totalErrorQuestions === 0}
            className="flex items-center gap-3 p-3.5 rounded-xl bg-orange-50/80 hover:bg-orange-100/80 disabled:opacity-50 disabled:pointer-events-none dark:bg-orange-950/30 dark:hover:bg-orange-950/60 border border-orange-200/80 dark:border-orange-800/50 text-left transition-all group"
          >
            <div className="w-9 h-9 rounded-lg bg-orange-500 text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
              <RotateCcw className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm truncate">Test de errores</div>
              <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                Repaso personalizado
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onStartSpecial('reto')}
            className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-left transition-all group shadow-sm"
          >
            <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Flame className="w-4 h-4 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm truncate">Iniciar Reto</div>
              <div className="text-xs text-slate-300 dark:text-indigo-100 truncate">
                Supervivencia (máx. 3 err.)
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Resume / Bookmarks / Reset bar */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {progress.lastSession && (
            <button
              type="button"
              onClick={onResumeSession}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold shadow-sm shadow-sky-500/20 transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              Reanudar {progress.lastSession.title} (Preg. {progress.lastSession.currentIndex + 1})
            </button>
          )}

          {progress.flaggedQuestions.length > 0 && (
            <button
              type="button"
              onClick={onStartFlagged}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-400 text-sm font-semibold transition-colors"
            >
              <Bookmark className="w-4 h-4 text-amber-500 fill-amber-500" />
              Marcadas ({progress.flaggedQuestions.length})
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setResetConfirmOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-800/50 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Reiniciar tests
        </button>
      </section>

      {/* Filter & Search */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 w-fit">
            {(
              [
                ['all', `Todos (${tests.length})`],
                ['pending', `Pendientes (${stats.pending})`],
                ['failed', `Suspendidos (${stats.failed})`],
                ['passed', `Aprobados (${stats.passed})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  filter === key
                    ? 'bg-slate-900 text-white dark:bg-sky-600'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {isThematic && thematicGroups.length > 0 && (
            <button
              type="button"
              onClick={toggleAllTemas}
              className="px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-sky-400 transition-colors"
            >
              {allExpanded ? 'Colapsar todo' : 'Mostrar todo'}
            </button>
          )}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar test, tema o palabra..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
      </section>

      {/* Tests Grid OR Thematic Accordions */}
      {!isThematic ? (
        <section className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-9 lg:grid-cols-11 gap-2.5">
          {filteredTests.map(renderTestCard)}
        </section>
      ) : (
        <section className="space-y-3">
          {thematicGroups.map((group) => {
            const isOpen = Boolean(searchQuery.trim()) || (expandedTemas[group.tema] ?? false);
            const totalInTema = group.subtemas.reduce((acc, s) => acc + s.tests.length, 0);
            const passedInTema = group.subtemas.reduce(
              (acc, s) =>
                acc +
                s.tests.filter((t) => {
                  const atts = progress.attemptsByTest[attemptKey(activeFamilyId, t.id)] || [];
                  return atts.length > 0 && atts[atts.length - 1].errors <= 3;
                }).length,
              0
            );

            return (
              <div
                key={group.tema}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedTemas((prev) => ({ ...prev, [group.tema]: !isOpen }))
                  }
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    {isOpen ? (
                      <ChevronDown className="w-5 h-5 text-sky-500 shrink-0" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
                    )}
                    <span className="font-bold text-sm sm:text-base">{group.tema}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {passedInTema}/{totalInTema} aptos
                    </span>
                  </div>
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
                    {group.subtemas.map((sub) => (
                      <div key={sub.subtema} className="space-y-2.5">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {sub.subtema}
                        </h3>
                        <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2.5">
                          {sub.tests.map(renderTestCard)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      {filteredTests.length === 0 && (
        <div className="text-center py-12 text-slate-500 dark:text-slate-400 text-sm">
          No se encontraron tests con ese filtro o búsqueda.
        </div>
      )}

      {/* Reset Confirmation Dialog */}
      <ModalDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        labelledBy="reset-title"
        maxWidthClass="max-w-sm"
      >
        <div className="p-6">
          <h1 id="reset-title" className="text-lg font-bold text-rose-600 dark:text-rose-400">
            ¿Reiniciar todo el progreso?
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
            Se borrarán tus resultados, estadísticas, errores guardados y preguntas marcadas en este navegador.
          </p>
          <div className="flex justify-end gap-2.5 mt-6">
            <button
              type="button"
              autoFocus
              onClick={() => setResetConfirmOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                onResetProgress();
                setResetConfirmOpen(false);
              }}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors"
            >
              Sí, reiniciar
            </button>
          </div>
        </div>
      </ModalDialog>
    </main>
  );
}
