import { ChevronRight } from 'lucide-react';
import type { FamilySummary, UserProgress } from '../types';
import { countByStatus, getStatus, type TestStatus } from '../utils/status';
import { attemptKey } from '../utils/storage';

interface CategoriesProps {
  families: FamilySummary[];
  progress: UserProgress;
  onSelect: (familyId: number) => void;
}

const MARK_STYLE: Record<TestStatus, string> = {
  pending: 'bg-white/15',
  perfect: 'bg-sys-green',
  passed: 'bg-[#b9b9c0]',
  failed: 'bg-sys-red',
};

/** Un carril por categoría: cada línea pintada es un test, con el color de su resultado. */
function Lane({ statuses }: { statuses: TestStatus[] }) {
  return (
    <span aria-hidden="true" className="flex items-center gap-[2px] h-7 px-2.5 rounded-md bg-asphalt">
      {statuses.map((status, i) => (
        <span key={i} className={`flex-1 max-w-10 h-[7px] rounded-[1.5px] ${MARK_STYLE[status]}`} />
      ))}
    </span>
  );
}

const LEGEND: [TestStatus, string][] = [
  ['pending', 'Sin hacer'],
  ['perfect', '0 fallos'],
  ['passed', 'De 1 a 3 fallos'],
  ['failed', 'Suspenso'],
];

export function Categories({ families, progress, onSelect }: CategoriesProps) {
  return (
    <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <h1 className="text-4xl font-bold tracking-[-0.03em]">Categorías</h1>
      <p className="text-[15px] text-label-2 mt-2">
        Cada línea de la carretera es un test y toma el color de tu último resultado.
      </p>

      <ul className="mt-7 border-y border-sep divide-y divide-sep">
        {families.map((family) => {
          const statuses = family.testIds.map((id) =>
            getStatus(progress.attemptsByTest[attemptKey(family.id, id)])
          );
          const counts = countByStatus(statuses);
          const approved = counts.perfect + counts.passed;
          return (
            <li key={family.id}>
              <button
                type="button"
                onClick={() => onSelect(family.id)}
                className="group w-full py-5 sm:px-3 text-left hover:bg-fill -outline-offset-2"
              >
                <span className="flex items-start justify-between gap-4">
                  <span>
                    <span className="block text-lg font-semibold tracking-tight">{family.name}</span>
                    <span className="block text-[13px] text-label-2 mt-0.5">{family.description}</span>
                  </span>
                  <span className="flex items-center gap-2 shrink-0 text-[13px] text-label-2 tabular-nums pt-1">
                    {approved} de {family.testsCount} {family.testsCount === 1 ? 'aprobado' : 'aprobados'}
                    <ChevronRight className="w-4 h-4 group-hover:text-label" />
                  </span>
                </span>
                <span className="block mt-3.5">
                  <Lane statuses={statuses} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <ul className="flex flex-wrap gap-x-6 gap-y-2 mt-5 text-[13px] text-label-2" aria-label="Colores">
        {LEGEND.map(([status, label]) => (
          <li key={status} className="flex items-center gap-2">
            <span className="flex items-center justify-center w-7 h-4 rounded-[3px] bg-asphalt">
              <span className={`w-4 h-[6px] rounded-[1.5px] ${MARK_STYLE[status]}`} />
            </span>
            {label}
          </li>
        ))}
      </ul>
    </main>
  );
}
