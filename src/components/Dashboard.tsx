import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  ChevronDown,
  ChevronRight,
  FileCheck2,
  Flame,
  Play,
  RotateCcw,
  Search,
  Shuffle,
} from 'lucide-react';
import type { TestItem, TestMode, UserProgress } from '../types';
import { countByStatus, getStatus, TILE_STYLE, type TestStatus } from '../utils/status';
import { attemptKey } from '../utils/storage';

interface DashboardProps {
  familyId: number;
  familyName: string;
  isThematic: boolean;
  tests: TestItem[];
  progress: UserProgress;
  /** Preguntas falladas y marcadas que pertenecen a esta categoría */
  errorCount: number;
  flaggedCount: number;
  onSelectTest: (test: TestItem) => void;
  onStartSpecial: (mode: Extract<TestMode, 'examen' | 'aleatorio' | 'errores' | 'mas_fallados' | 'reto'>) => void;
  onStartFlagged: () => void;
  onResumeSession: () => void;
}

type Filter = 'all' | TestStatus;

const FILTERS: { key: Filter; label: string; swatch: string }[] = [
  { key: 'all', label: 'Todos', swatch: '' },
  { key: 'pending', label: 'Sin hacer', swatch: 'border border-label-2' },
  { key: 'perfect', label: '0 fallos', swatch: 'bg-ok' },
  { key: 'passed', label: '1 a 3 fallos', swatch: 'bg-mid' },
  { key: 'failed', label: 'Suspensos', swatch: 'bg-bad' },
];

/** «1. EL USO DE LAS VÍAS» → «1. El uso de las vías» */
function sentenceCase(text: string): string {
  return text.toLowerCase().replace(/\p{L}/u, (letter) => letter.toUpperCase());
}

export function Dashboard({
  familyId,
  familyName,
  isThematic,
  tests,
  progress,
  errorCount,
  flaggedCount,
  onSelectTest,
  onStartSpecial,
  onStartFlagged,
  onResumeSession,
}: DashboardProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedTemas, setExpandedTemas] = useState<Record<string, boolean>>({});

  const statusById = useMemo(
    () =>
      new Map(
        tests.map((t) => [t.id, getStatus(progress.attemptsByTest[attemptKey(familyId, t.id)])])
      ),
    [tests, progress.attemptsByTest, familyId]
  );
  const counts = useMemo(() => countByStatus([...statusById.values()]), [statusById]);
  const session = progress.lastSession?.familyId === familyId ? progress.lastSession : null;

  const filteredTests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tests.filter((t) => {
      if (filter !== 'all' && statusById.get(t.id) !== filter) return false;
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
  }, [tests, statusById, filter, searchQuery]);

  const thematicGroups = useMemo(() => {
    if (!isThematic) return [];
    const temas = new Map<string, Map<string, TestItem[]>>();
    for (const t of filteredTests) {
      const tema = t.tema || 'Otros';
      const subtema = t.subtema || 'General';
      if (!temas.has(tema)) temas.set(tema, new Map());
      const subtemas = temas.get(tema)!;
      if (!subtemas.has(subtema)) subtemas.set(subtema, []);
      subtemas.get(subtema)!.push(t);
    }
    return Array.from(temas, ([tema, subtemas]) => ({
      tema,
      subtemas: Array.from(subtemas, ([subtema, items]) => ({ subtema, tests: items })),
    }));
  }, [isThematic, filteredTests]);

  const isFiltering = filter !== 'all' || Boolean(searchQuery.trim());
  const allExpanded = thematicGroups.length > 0 && thematicGroups.every((g) => expandedTemas[g.tema]);

  const practice = [
    {
      label: 'Simulacro de examen',
      detail: '30 preguntas repartidas como en la DGT',
      color: 'bg-accent',
      Icon: FileCheck2,
      disabled: false,
      onClick: () => onStartSpecial('examen'),
    },
    {
      label: 'Aleatorio',
      detail: '30 preguntas al azar',
      color: 'bg-sys-gray',
      Icon: Shuffle,
      disabled: false,
      onClick: () => onStartSpecial('aleatorio'),
    },
    {
      label: 'Reto',
      detail:
        progress.bestRetoStreak > 0
          ? `Hasta 3 fallos. Tu récord: ${progress.bestRetoStreak}`
          : 'Aguanta sin pasar de 3 fallos',
      color: 'bg-sys-gray',
      Icon: Flame,
      disabled: false,
      onClick: () => onStartSpecial('reto'),
    },
    {
      label: 'Más fallados',
      detail: errorCount > 0 ? `${errorCount} con algún fallo` : 'Aún no tienes fallos',
      color: 'bg-sys-gray',
      Icon: AlertTriangle,
      disabled: errorCount === 0,
      onClick: () => onStartSpecial('mas_fallados'),
    },
    {
      label: 'Test de errores',
      detail: errorCount > 0 ? 'Tus fallos, mezclados' : 'Aún no tienes fallos',
      color: 'bg-sys-gray',
      Icon: RotateCcw,
      disabled: errorCount === 0,
      onClick: () => onStartSpecial('errores'),
    },
    {
      label: 'Marcadas',
      detail:
        flaggedCount > 0
          ? `${flaggedCount} ${flaggedCount === 1 ? 'pregunta' : 'preguntas'}`
          : 'Aún no has marcado ninguna',
      color: 'bg-sys-gray',
      Icon: Bookmark,
      disabled: flaggedCount === 0,
      onClick: onStartFlagged,
    },
  ];

  const renderTile = (test: TestItem) => {
    const status = statusById.get(test.id)!;
    const attempts = progress.attemptsByTest[attemptKey(familyId, test.id)];
    const errors = attempts?.[attempts.length - 1]?.errors;
    let detail = `${test.questions.length} preg.`;
    if (session?.testId === test.id) detail = 'A medias';
    else if (errors !== undefined) detail = `${errors} ${errors === 1 ? 'fallo' : 'fallos'}`;

    return (
      <button
        key={test.id}
        type="button"
        onClick={() => onSelectTest(test)}
        aria-label={`Test ${test.id}, ${detail}`}
        className={`flex flex-col items-center justify-center h-[70px] rounded-lg hover:ring-2 hover:ring-accent-text hover:ring-offset-2 hover:ring-offset-window ${TILE_STYLE[status]}`}
      >
        <span className="text-xl font-semibold leading-none tabular-nums">{test.id}</span>
        <span className={`mt-2 text-[11px] leading-none ${status === 'pending' ? 'text-label-2' : ''}`}>
          {detail}
        </span>
      </button>
    );
  };

  const grid = 'grid grid-cols-[repeat(auto-fill,minmax(78px,1fr))] gap-2';

  return (
    <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-9">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-[-0.03em]">{familyName}</h1>
          <p className="text-[15px] text-label-2 mt-1.5">
            {counts.perfect + counts.passed} de {tests.length}{' '}
            {tests.length === 1 ? 'test aprobado' : 'tests aprobados'}
          </p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-label-2 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar test, tema o palabra"
            aria-label="Buscar test por número, tema o palabra"
            className="w-full h-9 pointer-coarse:h-11 pl-9 pr-2 text-[13px] pointer-coarse:text-base rounded-lg bg-fill border border-sep placeholder:text-label-2"
          />
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_264px] gap-x-10 gap-y-8 mt-7 items-start">
        <section aria-label="Tests" className="min-w-0 order-2 lg:order-1">
          <div className="flex flex-wrap items-center gap-1 mb-4 -ml-2.5">
            {FILTERS.map(({ key, label, swatch }) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                aria-pressed={filter === key}
                className={`tool !px-2.5 ${filter === key ? 'bg-fill-hover !text-label' : ''}`}
              >
                {swatch && <span className={`w-3 h-3 rounded-[3px] ${swatch}`} />}
                {label}
                <span className="tabular-nums opacity-75">
                  {key === 'all' ? tests.length : counts[key]}
                </span>
              </button>
            ))}
            {isThematic && !isFiltering && (
              <button
                type="button"
                className="tool lg:ml-auto"
                onClick={() =>
                  setExpandedTemas(
                    Object.fromEntries(thematicGroups.map((g) => [g.tema, !allExpanded]))
                  )
                }
              >
                {allExpanded ? 'Cerrar todos' : 'Abrir todos'}
              </button>
            )}
          </div>

          {!isThematic ? (
            <div className={grid}>{filteredTests.map(renderTile)}</div>
          ) : (
            <div className="border-y border-sep divide-y divide-sep">
              {thematicGroups.map(({ tema, subtemas }) => {
                const isOpen = isFiltering || Boolean(expandedTemas[tema]);
                const temaTests = subtemas.flatMap((s) => s.tests);
                const approved = temaTests.filter((t) =>
                  ['perfect', 'passed'].includes(statusById.get(t.id)!)
                ).length;
                return (
                  <div key={tema}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setExpandedTemas((prev) => ({ ...prev, [tema]: !isOpen }))}
                      className="w-full flex items-center gap-2.5 py-3.5 text-left hover:bg-fill -outline-offset-2"
                    >
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-label-2 shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-label-2 shrink-0" />
                      )}
                      <span className="font-semibold">{sentenceCase(tema)}</span>
                      <span className="ml-auto pr-2 text-[13px] text-label-2 tabular-nums shrink-0">
                        {approved} de {temaTests.length}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="pb-6 pt-1 sm:pl-6.5 space-y-5">
                        {subtemas.map((sub) => (
                          <div key={sub.subtema}>
                            <h2 className="text-[13px] text-label-2 mb-2">{sub.subtema}</h2>
                            <div className={grid}>{sub.tests.map(renderTile)}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {filteredTests.length === 0 && (
            <div className="py-14 text-center text-label-2">
              <p>Ningún test coincide con lo que buscas.</p>
              <button
                type="button"
                className="btn mt-4"
                onClick={() => {
                  setFilter('all');
                  setSearchQuery('');
                }}
              >
                Ver todos los tests
              </button>
            </div>
          )}
        </section>

        <aside className="order-1 lg:order-2 lg:sticky lg:top-20 space-y-6">
          {session && (
            <section className="rounded-xl bg-accent text-white p-4">
              <h2 className="font-semibold">{session.title}</h2>
              <p className="text-[13px] mt-0.5">
                Lo dejaste en la pregunta {session.currentIndex + 1} de {session.questionIds.length}
              </p>
              <button
                type="button"
                onClick={onResumeSession}
                className="flex items-center justify-center gap-2 w-full h-9 mt-3 rounded-lg bg-white text-[#1d1d1f] text-[13px] font-semibold"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Seguir
              </button>
            </section>
          )}
          <section>
            <h2 className="font-semibold mb-2">Practicar</h2>
            <div className="-mx-2 grid sm:grid-cols-2 lg:grid-cols-1">
              {practice.map(({ label, detail, color, Icon, disabled, onClick }) => (
                <button
                  key={label}
                  type="button"
                  onClick={onClick}
                  disabled={disabled}
                  className="flex items-center gap-3 p-2 rounded-lg text-left enabled:hover:bg-fill disabled:opacity-50"
                >
                  <span className={`tile w-8 h-8 ${color}`}>
                    <Icon className="w-[17px] h-[17px]" />
                  </span>
                  <span className="min-w-0 leading-tight">
                    <span className="block text-[13px] font-medium">{label}</span>
                    <span className="block text-xs text-label-2 mt-0.5">{detail}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
