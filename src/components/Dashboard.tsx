import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleDashed,
  Download,
  FileCheck2,
  Flame,
  FolderKanban,
  LayoutGrid,
  Play,
  RotateCcw,
  Search,
  Settings,
  Shuffle,
  Upload,
  XCircle,
} from 'lucide-react';
import type { FamilySummary, TestItem, TestMode, UserProgress } from '../types';
import { attemptKey, exportProgressJson, parseImportedProgress } from '../utils/storage';
import type { ThemePref } from '../utils/theme';
import { Brand } from './Header';
import { ModalDialog } from './ModalDialog';
import { ThemePicker } from './ThemePicker';

interface DashboardProps {
  families: FamilySummary[];
  activeFamilyId: number;
  isThematic: boolean;
  tests: TestItem[];
  progress: UserProgress;
  onSelectFamily: (familyId: number) => void;
  onSelectTest: (test: TestItem) => void;
  onStartSpecial: (mode: Extract<TestMode, 'examen' | 'aleatorio' | 'errores' | 'mas_fallados' | 'reto'>) => void;
  onStartFlagged: () => void;
  onResumeSession: () => void;
  onResetProgress: () => void;
  onImportProgress: (progress: UserProgress) => void;
  theme: ThemePref;
  onThemeChange: (theme: ThemePref) => void;
}

type FilterTab = 'all' | 'pending' | 'failed' | 'passed';

export function Dashboard({
  families,
  activeFamilyId,
  isThematic,
  tests,
  progress,
  onSelectFamily,
  onSelectTest,
  onStartSpecial,
  onStartFlagged,
  onResumeSession,
  onResetProgress,
  onImportProgress,
  theme,
  onThemeChange,
}: DashboardProps) {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [importFeedback, setImportFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(
    null
  );
  const [expandedTemas, setExpandedTemas] = useState<Record<string, boolean>>({});

  const stats = useMemo(() => {
    let passed = 0;
    let failed = 0;
    let pending = 0;
    for (const t of tests) {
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

  const handleExport = () => {
    const json = exportProgressJson(progress);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const date = new Date().toISOString().slice(0, 10);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aeol-progreso-${date}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setImportFeedback({ type: 'ok', text: 'Copia de seguridad descargada en JSON.' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedProgress(text);
      onImportProgress(imported);
      setImportFeedback({ type: 'ok', text: 'Datos importados y restaurados correctamente.' });
    } catch (err) {
      setImportFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'No se pudo importar el archivo.',
      });
    }
  };

  const totalAttemptsCount = useMemo(
    () => Object.values(progress.attemptsByTest).reduce((acc, list) => acc + list.length, 0),
    [progress.attemptsByTest]
  );

  const hasErrors = stats.totalErrorQuestions > 0;

  const filters = [
    { key: 'all', label: 'Todos', title: 'Todos los tests', count: tests.length, Icon: LayoutGrid },
    { key: 'pending', label: 'Pendientes', title: 'Tests pendientes', count: stats.pending, Icon: CircleDashed },
    { key: 'failed', label: 'Suspendidos', title: 'Tests suspendidos', count: stats.failed, Icon: XCircle },
    { key: 'passed', label: 'Aprobados', title: 'Tests aprobados', count: stats.passed, Icon: CheckCircle2 },
  ] as const;

  const practice = [
    {
      label: 'Generar examen',
      detail: '30 preg. mezcladas por temas (DGT)',
      color: 'bg-sys-green',
      Icon: FileCheck2,
      disabled: false,
      onClick: () => onStartSpecial('examen'),
    },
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

  const renderTestTile = (test: TestItem) => {
    const attempts = progress.attemptsByTest[attemptKey(activeFamilyId, test.id)] || [];
    const last = attempts.length > 0 ? attempts[attempts.length - 1] : null;
    const isInProgress =
      progress.lastSession?.familyId === activeFamilyId &&
      progress.lastSession?.testId === test.id;

    let status = `${test.questions.length} preg.`;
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
          {last &&
            (last.errors <= 3 ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />)}
          {status}
        </span>
      </button>
    );
  };

  return (
    <div className="lg:pl-60">
      {/* Barra lateral macOS (pantallas grandes) */}
      <aside className="hidden lg:flex flex-col fixed inset-y-0 left-0 z-40 w-60 bg-sidebar border-r border-sep overflow-y-auto px-2.5 pb-4">
        <div className="h-[52px] shrink-0 flex items-center px-2">
          <Brand />
        </div>

        <h2 className="px-2 mt-3 mb-1 text-xs font-semibold text-label-2">Categorías</h2>
        <nav aria-label="Cambiar categoría" className="space-y-0.5">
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
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-2.5 h-8 px-2 rounded-lg text-[13px] ${
                  active ? 'bg-accent text-white' : 'hover:bg-fill-hover'
                }`}
              >
                {fam.isThematic ? (
                  <BookOpen className={`w-[17px] h-[17px] shrink-0 ${active ? '' : 'text-accent-text'}`} />
                ) : (
                  <FolderKanban className={`w-[17px] h-[17px] shrink-0 ${active ? '' : 'text-accent-text'}`} />
                )}
                <span className="font-medium truncate">{fam.name}</span>
                <span className={`ml-auto text-xs tabular-nums ${active ? '' : 'text-label-2'}`}>
                  {fam.testsCount}
                </span>
              </button>
            );
          })}
        </nav>

        <h2 className="px-2 mt-5 mb-1 text-xs font-semibold text-label-2">Tests</h2>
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

        <h2 className="px-2 mt-5 mb-1 text-xs font-semibold text-label-2">Practicar</h2>
        <div className="space-y-0.5">{practiceRows}</div>

        <div className="mt-auto pt-4 border-t border-sep">
          <button
            type="button"
            onClick={() => {
              setImportFeedback(null);
              setSettingsOpen(true);
            }}
            className="w-full flex items-center gap-2.5 h-8 px-2 rounded-lg text-[13px] hover:bg-fill-hover"
          >
            <Settings className="w-[17px] h-[17px] text-label-2 shrink-0" />
            <span className="font-medium">Ajustes</span>
          </button>
        </div>
      </aside>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Selector de categoría en móvil/tablet */}
        <section className="lg:hidden -mx-4 px-4 overflow-x-auto">
          <div className="segmented">
            {families.map((fam) => (
              <button
                key={fam.id}
                type="button"
                onClick={() => {
                  setFilter('all');
                  setSearchQuery('');
                  onSelectFamily(fam.id);
                }}
                aria-pressed={fam.id === activeFamilyId}
              >
                {fam.name} <span className="text-label-2 tabular-nums">{fam.testsCount}</span>
              </button>
            ))}
          </div>
        </section>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[26px] font-bold tracking-tight">
              {filters.find((f) => f.key === filter)!.title}
            </h1>
            <button
              type="button"
              onClick={() => onStartSpecial('examen')}
              className="btn btn-primary"
            >
              <FileCheck2 className="w-4 h-4" />
              Generar examen
            </button>
            {isThematic && thematicGroups.length > 0 && (
              <button type="button" onClick={toggleAllTemas} className="btn">
                {allExpanded ? 'Colapsar todo' : 'Mostrar todo'}
              </button>
            )}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-label-2 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar test, tema o palabra"
              aria-label="Buscar test por número, tema o palabra clave"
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
            <span className="text-[13px] font-medium">Progreso</span>
            <span className="text-[13px] text-label-2 tabular-nums">
              {stats.passed} de {tests.length} aprobados ({stats.pct}%)
            </span>
          </div>
          <div className="h-2.5 mt-2 rounded-full bg-fill overflow-hidden flex">
            {tests.length > 0 && (
              <>
                <div
                  className="bg-sys-green transition-[width] duration-300"
                  style={{ width: `${(stats.passed / tests.length) * 100}%` }}
                />
                <div
                  className="bg-sys-red transition-[width] duration-300"
                  style={{ width: `${(stats.failed / tests.length) * 100}%` }}
                />
              </>
            )}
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
              onClick={() => {
                setImportFeedback(null);
                setSettingsOpen(true);
              }}
              className="lg:hidden sm:ml-auto py-1 font-medium text-accent-text hover:underline"
            >
              Ajustes…
            </button>
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="lg:ml-auto py-1 font-medium text-bad-text hover:underline"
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

        {!isThematic ? (
          <section className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2.5">
            {filteredTests.map(renderTestTile)}
          </section>
        ) : (
          <section className="card overflow-hidden divide-y divide-sep">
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
                <div key={group.tema}>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedTemas((prev) => ({ ...prev, [group.tema]: !isOpen }))
                    }
                    className="w-full flex items-center justify-between gap-4 px-4 py-3 text-left hover:bg-fill-hover"
                  >
                    <span className="flex items-center gap-2.5 font-semibold text-[14px]">
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-accent-text shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-label-2 shrink-0" />
                      )}
                      {group.tema}
                    </span>
                    <span className="text-xs text-label-2 tabular-nums shrink-0">
                      {passedInTema}/{totalInTema} aptos
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 pt-2 border-t border-sep bg-fill/40 space-y-4">
                      {group.subtemas.map((sub) => (
                        <div key={sub.subtema} className="space-y-2">
                          <h3 className="text-xs font-semibold text-label-2">{sub.subtema}</h3>
                          <div className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2.5">
                            {sub.tests.map(renderTestTile)}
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
          <p className="text-center py-12 text-label-2">
            No se encontraron tests con ese filtro o búsqueda.
          </p>
        )}
      </main>

      <ModalDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        labelledBy="settings-title"
        maxWidthClass="max-w-md"
      >
        <div className="p-5">
          <h1 id="settings-title" className="text-[17px] font-bold tracking-tight">
            Ajustes
          </h1>

          <div className="mt-4">
            <ThemePicker theme={theme} onChange={onThemeChange} />
          </div>

          <h2 className="text-[13px] font-semibold mt-6">Tus datos</h2>
          <p className="text-[13px] text-label-2 mt-1">
            Exporta tu progreso en JSON para guardarlo o pásalo a otro navegador o dispositivo.
          </p>

          <dl className="mt-3 rounded-[10px] bg-fill px-3.5 divide-y divide-sep text-[13px]">
            <div className="flex items-center justify-between py-2">
              <dt className="text-label-2">Intentos registrados</dt>
              <dd className="font-medium tabular-nums">{totalAttemptsCount}</dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="text-label-2">Preguntas falladas</dt>
              <dd className="font-medium tabular-nums">{stats.totalErrorQuestions}</dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="text-label-2">Preguntas marcadas</dt>
              <dd className="font-medium tabular-nums">{progress.flaggedQuestions.length}</dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="text-label-2">Mejor racha en Reto</dt>
              <dd className="font-medium tabular-nums">{progress.bestRetoStreak}</dd>
            </div>
          </dl>

          {importFeedback && (
            <div
              className={`mt-3 px-3 py-2 rounded-lg text-[13px] font-medium ${
                importFeedback.type === 'ok'
                  ? 'bg-ok-soft text-ok-text'
                  : 'bg-bad-soft text-bad-text'
              }`}
            >
              {importFeedback.text}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-4">
            <button type="button" onClick={handleExport} className="btn btn-primary w-full">
              <Download className="w-4 h-4" />
              Exportar JSON
            </button>
            <label className="btn w-full cursor-pointer">
              <Upload className="w-4 h-4" />
              Importar JSON
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="sr-only"
              />
            </label>
          </div>

          <div className="flex justify-end mt-4">
            <button type="button" className="btn" onClick={() => setSettingsOpen(false)}>
              Cerrar
            </button>
          </div>
        </div>
      </ModalDialog>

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
