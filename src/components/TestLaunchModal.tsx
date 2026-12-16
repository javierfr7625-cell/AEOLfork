import { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { TestAttempt, TestItem, TestMode } from '../types';
import { STATUS_TEXT, statusFromErrors } from '../utils/status';
import { ModalDialog } from './ModalDialog';

interface TestLaunchModalProps {
  familyName: string;
  test: TestItem | null;
  attempts: TestAttempt[];
  onClose: () => void;
  onStart: (test: TestItem, mode: TestMode) => void;
}

export function TestLaunchModal({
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

  const modes = [
    {
      label: 'Estudio',
      detail: 'Corrección inmediata tras cada pregunta con explicación del manual.',
      color: 'bg-sys-blue',
      Icon: BookOpen,
      onClick: () => onStart(test, 'estudio'),
    },
    {
      label: 'Examen',
      detail: 'Simulacro real DGT: 30 minutos y nota final al corregir (máx. 3 fallos).',
      color: 'bg-sys-purple',
      Icon: FileCheck2,
      onClick: () => onStart(test, 'examen'),
    },
    {
      label: 'Repaso',
      detail:
        lastAttempt && lastAttempt.wrongQuestionIds.length > 0
          ? lastAttempt.wrongQuestionIds.length === 1
            ? 'Repasa la pregunta que fallaste.'
            : `Repasa las ${lastAttempt.wrongQuestionIds.length} preguntas que fallaste.`
          : 'Revisa las preguntas del test con su solución y explicación.',
      color: 'bg-sys-orange',
      Icon: RotateCcw,
      onClick: () => onStart(test, 'repaso'),
    },
    {
      label: 'Estadísticas',
      detail:
        attempts.length > 0
          ? `${attempts.length} ${attempts.length === 1 ? 'intento registrado' : 'intentos registrados'}.`
          : 'Consulta tu historial de resultados en este test.',
      color: 'bg-sys-green',
      Icon: BarChart3,
      onClick: () => setShowStats(true),
    },
  ];

  return (
    <ModalDialog open={!!test} onClose={handleClose} labelledBy="launch-modal-title" maxWidthClass="max-w-md">
      <div className="p-5">
        <div className="text-xs font-medium text-accent-text">{familyName}</div>
        <h1 id="launch-modal-title" className="text-xl font-bold tracking-tight mt-0.5">
          Test {test.id}
        </h1>
        {test.subtema && <p className="text-xs text-label-2 mt-0.5">{test.subtema}</p>}

        {lastAttempt ? (
          <p
            className={`flex items-center gap-1.5 mt-1.5 text-[13px] ${
              STATUS_TEXT[statusFromErrors(lastAttempt.errors)]
            }`}
          >
            {lastAttempt.errors <= 3 ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 shrink-0" />
            )}
            <span>
              Último intento: {lastAttempt.errors} {lastAttempt.errors === 1 ? 'error' : 'errores'}
              {bestAttempt && ` · Mejor: ${bestAttempt.errors}`}
            </span>
          </p>
        ) : (
          <p className="mt-1.5 text-[13px] text-label-2">
            Aún no has realizado este test. Elige un modo para empezar ({test.questions.length} preguntas).
          </p>
        )}

        {!showStats ? (
          <div className="mt-4 rounded-[10px] bg-fill overflow-hidden divide-y divide-sep">
            {modes.map(({ label, detail, color, Icon, onClick }, i) => (
              <button
                key={label}
                type="button"
                autoFocus={i === 0}
                onClick={onClick}
                className="w-full flex items-center gap-3 px-3.5 py-3 text-left hover:bg-fill-hover -outline-offset-4"
              >
                <span className={`tile w-8 h-8 ${color}`}>
                  <Icon className="w-[18px] h-[18px]" />
                </span>
                <span className="flex-1">
                  <span className="block font-medium">{label}</span>
                  <span className="block text-xs text-label-2 mt-0.5">{detail}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-label-2 shrink-0" />
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-[13px] font-semibold">Historial de intentos ({attempts.length})</h2>
              <button type="button" onClick={() => setShowStats(false)} className="tool !pl-1">
                <ChevronLeft className="w-4 h-4" /> Modos
              </button>
            </div>
            {attempts.length === 0 ? (
              <p className="text-[13px] text-label-2 py-8 text-center rounded-[10px] bg-fill">
                Todavía no hay intentos registrados para el Test {test.id}.
              </p>
            ) : (
              <div className="max-h-64 overflow-y-auto rounded-[10px] bg-fill px-3.5 divide-y divide-sep">
                {[...attempts].reverse().map((att, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
                    <div>
                      <div className="font-medium capitalize">{att.mode}</div>
                      <div className="text-xs text-label-2">
                        {new Date(att.date).toLocaleDateString('es-ES', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className={`font-medium ${STATUS_TEXT[statusFromErrors(att.errors)]}`}>
                        {att.errors} {att.errors === 1 ? 'error' : 'errores'}
                      </div>
                      <div className="text-xs text-label-2">
                        {Math.floor(att.durationSec / 60)} min {att.durationSec % 60} s
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end mt-4">
          <button type="button" className="btn" onClick={handleClose}>
            Cancelar
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
