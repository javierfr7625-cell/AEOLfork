import { useState } from 'react';
import { BarChart3, BookOpen, CheckCircle2, Clock, FileCheck2, RotateCcw, X, XCircle } from 'lucide-react';
import type { TestAttempt, TestItem, TestMode } from '../types';
import { ModalDialog } from './ModalDialog';

interface TestLaunchModalProps {
  familyId: number;
  familyName: string;
  test: TestItem | null;
  attempts: TestAttempt[];
  onClose: () => void;
  onStart: (test: TestItem, mode: TestMode) => void;
}

export function TestLaunchModal({
  familyId,
  familyName,
  test,
  attempts,
  onClose,
  onStart,
}: TestLaunchModalProps) {
  const [showStats, setShowStats] = useState(false);

  if (!test) return null;

  const lastAttempt = attempts.length > 0 ? attempts[attempts.length - 1] : null;
  const bestAttempt =
    attempts.length > 0
      ? attempts.reduce((best, cur) => (cur.errors < best.errors ? cur : best), attempts[0])
      : null;

  const handleClose = () => {
    setShowStats(false);
    onClose();
  };

  return (
    <ModalDialog open={!!test} onClose={handleClose} labelledBy="launch-modal-title" maxWidthClass="max-w-lg">
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white font-extrabold text-lg flex items-center justify-center shadow-md shadow-sky-500/20">
              {test.id}
            </div>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                [{familyId}] {familyName}
              </span>
              <h1 id="launch-modal-title" className="text-xl font-bold leading-tight">
                Test {test.id}
              </h1>
              {test.subtema && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{test.subtema}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {lastAttempt ? (
          <div
            className={`mb-5 px-4 py-3 rounded-xl border text-sm flex items-center justify-between gap-3 ${
              lastAttempt.errors <= 3
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2 font-medium">
              {lastAttempt.errors <= 3 ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0" />
              )}
              <span>
                En el último intento cometiste <strong>{lastAttempt.errors}</strong>{' '}
                {lastAttempt.errors === 1 ? 'error' : 'errores'}.
              </span>
            </div>
            {bestAttempt && (
              <span className="text-xs opacity-80 shrink-0">Mejor: {bestAttempt.errors} err.</span>
            )}
          </div>
        ) : (
          <div className="mb-5 px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-sm text-slate-600 dark:text-slate-300">
            Aún no has realizado este test. Elige un modo para empezar ({test.questions.length} preguntas).
          </div>
        )}

        {!showStats ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              autoFocus
              onClick={() => onStart(test, 'estudio')}
              className="group p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-sky-500 dark:hover:border-sky-500 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-sky-50/60 dark:hover:bg-sky-950/30 text-left transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-900/50 text-sky-600 dark:text-sky-400 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="font-bold text-base">Estudio</div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Corrección inmediata tras cada pregunta con explicación del manual.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onStart(test, 'examen')}
              className="group p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-500 dark:hover:border-indigo-500 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/30 text-left transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div className="font-bold text-base">Examen</div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Simulacro real DGT: 30 minutos y nota final al corregir (máx. 3 fallos).
              </p>
            </button>

            <button
              type="button"
              onClick={() => onStart(test, 'repaso')}
              className="group p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-amber-500 dark:hover:border-amber-500 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-amber-50/60 dark:hover:bg-amber-950/30 text-left transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div className="font-bold text-base">Repaso</div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {lastAttempt && lastAttempt.wrongQuestionIds.length > 0
                  ? `Repasa las ${lastAttempt.wrongQuestionIds.length} preguntas que fallaste.`
                  : 'Revisa las preguntas del test con su solución y explicación.'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setShowStats(true)}
              className="group p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 text-left transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div className="font-bold text-base">Estadísticas</div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {attempts.length > 0
                  ? `${attempts.length} ${attempts.length === 1 ? 'intento registrado' : 'intentos registrados'}.`
                  : 'Consulta tu historial de resultados en este test.'}
              </p>
            </button>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-sm text-slate-600 dark:text-slate-300">
                Historial de intentos ({attempts.length})
              </h2>
              <button
                type="button"
                onClick={() => setShowStats(false)}
                className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
              >
                ← Volver a modos
              </button>
            </div>
            {attempts.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Todavía no hay intentos registrados para el Test {test.id}.
              </p>
            ) : (
              <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                {[...attempts].reverse().map((att, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-sm"
                  >
                    <div>
                      <span className="font-semibold capitalize">{att.mode}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">
                        {new Date(att.date).toLocaleDateString('es-ES', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {Math.floor(att.durationSec / 60)}m {att.durationSec % 60}s
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                          att.errors <= 3
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300'
                        }`}
                      >
                        {att.errors} err.
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
