import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  RotateCcw,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import type { Question, TestAttempt, TestMode } from '../types';
import { statusFromErrors } from '../utils/status';
import { ModalDialog } from './ModalDialog';
import { SafeHtml } from './SafeHtml';

interface TestRunnerProps {
  testId: number | null;
  title: string;
  mode: TestMode;
  questions: Question[];
  initialIndex?: number;
  initialAnswers?: Record<number, number>;
  flaggedQuestions: number[];
  onToggleFlag: (questionId: number) => void;
  onSaveSession: (currentIndex: number, answers: Record<number, number>) => void;
  onFinishTest: (attempt: TestAttempt, wrongIds: number[], streak?: number) => void;
  onExit: () => void;
  nextTestTitle?: string;
  onNextTest?: () => void;
}

const MODE_LABELS: Record<TestMode, string> = {
  estudio: 'Estudio',
  examen: 'Examen DGT',
  repaso: 'Repaso',
  aleatorio: 'Aleatorio',
  errores: 'Test de errores',
  mas_fallados: 'Más fallados',
  reto: 'Modo Reto',
};

const EXAM_DURATION_SEC = 30 * 60;

export function TestRunner({
  title,
  mode,
  questions,
  initialIndex = 0,
  initialAnswers = {},
  flaggedQuestions,
  onToggleFlag,
  onSaveSession,
  onFinishTest,
  onExit,
  nextTestTitle,
  onNextTest,
}: TestRunnerProps) {
  const [currentIndex, setCurrentIndex] = useState(
    Math.min(initialIndex, Math.max(0, questions.length - 1))
  );
  const [answers, setAnswers] = useState<Record<number, number>>(initialAnswers);
  const [showExplanation, setShowExplanation] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [finished, setFinished] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('wrong');
  const [zoomOpen, setZoomOpen] = useState(false);

  const isImmediateMode = mode !== 'examen';
  const currentQuestion = questions[currentIndex];

  // Calculate current errors & streak for Reto mode
  const { errorsCount, streak } = useMemo(() => {
    let errs = 0;
    let currentStreak = 0;
    for (const q of questions) {
      const sel = answers[q.id];
      if (sel === undefined) continue;
      if (q.options[sel]?.isCorrect) {
        currentStreak++;
      } else {
        errs++;
      }
    }
    return { errorsCount: errs, streak: currentStreak };
  }, [questions, answers]);

  const finishNow = useCallback(() => {
    if (finished) return;
    setFinished(true);
    const wrongIds: number[] = [];
    for (const q of questions) {
      const sel = answers[q.id];
      if (sel === undefined || !q.options[sel]?.isCorrect) {
        wrongIds.push(q.id);
      }
    }
    const attempt: TestAttempt = {
      date: new Date().toISOString(),
      mode,
      errors: wrongIds.length,
      total: questions.length,
      durationSec: elapsedSec,
      wrongQuestionIds: wrongIds,
    };
    onFinishTest(attempt, wrongIds, mode === 'reto' ? streak : undefined);
  }, [finished, questions, answers, mode, elapsedSec, onFinishTest, streak]);

  // Timer
  useEffect(() => {
    if (finished) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if (mode === 'examen' && next >= EXAM_DURATION_SEC) {
          finishNow();
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [finished, mode, finishNow]);

  // Persist session progress
  useEffect(() => {
    if (!finished) {
      onSaveSession(currentIndex, answers);
    }
  }, [currentIndex, answers, finished, onSaveSession]);

  // Reset explanation panel when switching questions
  useEffect(() => {
    setShowExplanation(false);
  }, [currentIndex]);

  const handleSelectOption = useCallback(
    (optIndex: number) => {
      if (finished || !currentQuestion) return;
      if (isImmediateMode && answers[currentQuestion.id] !== undefined) return;

      const nextAnswers = { ...answers, [currentQuestion.id]: optIndex };
      setAnswers(nextAnswers);

      const isCorrect = currentQuestion.options[optIndex]?.isCorrect;
      if (isImmediateMode && !isCorrect && currentQuestion.explanationHtml) {
        setShowExplanation(true);
      }

      if (mode === 'reto' && !isCorrect) {
        let newErrors = 0;
        for (const q of questions) {
          const s = nextAnswers[q.id];
          if (s !== undefined && !q.options[s]?.isCorrect) newErrors++;
        }
        if (newErrors > 3) {
          // Game over on 4th error in Reto mode
          setTimeout(() => {
            setFinished(true);
            const wrongIds = questions
              .filter((q) => nextAnswers[q.id] !== undefined && !q.options[nextAnswers[q.id]]?.isCorrect)
              .map((q) => q.id);
            const correctCount = questions.filter(
              (q) => nextAnswers[q.id] !== undefined && q.options[nextAnswers[q.id]]?.isCorrect
            ).length;
            onFinishTest(
              {
                date: new Date().toISOString(),
                mode,
                errors: wrongIds.length,
                total: Object.keys(nextAnswers).length,
                durationSec: elapsedSec,
                wrongQuestionIds: wrongIds,
              },
              wrongIds,
              correctCount
            );
          }, 600);
        }
      }
    },
    [finished, currentQuestion, isImmediateMode, answers, mode, questions, elapsedSec, onFinishTest]
  );

  // Keyboard shortcuts
  useEffect(() => {
    if (finished || zoomOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (key === '1' || key === 'a') handleSelectOption(0);
      else if (key === '2' || key === 'b') handleSelectOption(1);
      else if (key === '3' || key === 'c') handleSelectOption(2);
      else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentIndex((i) => Math.max(0, i - 1));
      } else if (key === 'e') {
        setShowExplanation((s) => !s);
      } else if (key === 'f' && currentQuestion) {
        onToggleFlag(currentQuestion.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finished, zoomOpen, handleSelectOption, questions.length, currentQuestion, onToggleFlag]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (!currentQuestion) {
    return (
      <div className="max-w-3xl mx-auto p-8 text-center">
        <p className="text-label-2">No hay preguntas disponibles para este modo.</p>
        <button type="button" onClick={onExit} className="btn btn-primary mt-4">
          Volver a los tests
        </button>
      </div>
    );
  }

  if (finished) {
    const answeredTotal = mode === 'reto' ? Object.keys(answers).length : questions.length;
    const wrongList = questions.filter((q) => {
      const sel = answers[q.id];
      if (mode === 'reto' && sel === undefined) return false;
      return sel === undefined || !q.options[sel]?.isCorrect;
    });
    const passed = wrongList.length <= 3;
    const displayList =
      reviewFilter === 'wrong'
        ? wrongList
        : mode === 'reto'
          ? questions.filter((q) => answers[q.id] !== undefined)
          : questions;

    return (
      <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        <section className="card p-5 sm:p-6">
          <div className="flex items-center gap-4">
            <span className={`tile w-14 h-14 ${
                { perfect: 'bg-ok', passed: 'bg-sys-gray', failed: 'bg-bad', pending: '' }[
                  statusFromErrors(wrongList.length)
                ]
              }`}>
              {passed ? <CheckCircle2 className="w-8 h-8" /> : <XCircle className="w-8 h-8" />}
            </span>
            <div>
              <div className="text-[13px] text-label-2">
                {title}{title !== MODE_LABELS[mode] && `, ${MODE_LABELS[mode].toLowerCase()}`}
              </div>
              <h1 className="text-2xl font-bold tracking-tight">
                {mode === 'reto'
                  ? `Racha final: ${streak} aciertos`
                  : passed
                    ? 'Apto: examen aprobado'
                    : 'No apto: sigue practicando'}
              </h1>
              <p className="text-label-2 mt-0.5">
                {wrongList.length} {wrongList.length === 1 ? 'error' : 'errores'} de {answeredTotal}{' '}
                preguntas · Tiempo: {formatTime(elapsedSec)}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2 mt-5 pt-4 border-t border-sep">
            <button type="button" onClick={onExit} className="btn">
              Volver a los tests
            </button>
            <button
              type="button"
              onClick={() => {
                setAnswers({});
                setCurrentIndex(0);
                setElapsedSec(0);
                setFinished(false);
              }}
              className="btn"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Repetir
            </button>
            {onNextTest && (
              <button type="button" onClick={onNextTest} className="btn btn-primary">
                {nextTestTitle ? `Ir al ${nextTestTitle}` : 'Siguiente test'}
              </button>
            )}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Revisión de preguntas</h2>
          <div className="segmented">
            <button
              type="button"
              onClick={() => setReviewFilter('wrong')}
              aria-pressed={reviewFilter === 'wrong'}
            >
              Solo falladas ({wrongList.length})
            </button>
            <button
              type="button"
              onClick={() => setReviewFilter('all')}
              aria-pressed={reviewFilter === 'all'}
            >
              Todas ({answeredTotal})
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {displayList.length === 0 ? (
            <div className="card p-8 text-center text-label-2">¡No has fallado ninguna pregunta!</div>
          ) : (
            displayList.map((q) => {
              const sel = answers[q.id];
              const isOk = sel !== undefined && q.options[sel]?.isCorrect;
              return (
                <article key={q.id} className="card p-5 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className={`text-xs font-semibold mb-1 ${isOk ? 'text-ok-text' : 'text-bad-text'}`}>
                        Pregunta {q.index} · {isOk ? 'Correcta' : sel === undefined ? 'Sin responder' : 'Error'}
                      </div>
                      <SafeHtml html={q.questionHtml} className="font-semibold text-base" />
                    </div>
                    {q.image && (
                      <img
                        src={q.image}
                        alt=""
                        loading="lazy"
                        className="w-24 h-16 object-cover rounded-lg shadow-card shrink-0"
                      />
                    )}
                  </div>

                  <div className="space-y-1.5">
                    {q.options.map((opt, oIdx) => {
                      const chosen = sel === oIdx;
                      let cls = 'bg-fill';
                      if (opt.isCorrect) cls = 'bg-ok-soft text-ok-text font-medium';
                      else if (chosen) cls = 'bg-bad-soft text-bad-text font-medium';
                      return (
                        <div key={opt.label} className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg ${cls}`}>
                          <span className="font-semibold w-4">{opt.label}</span>
                          <SafeHtml html={opt.textHtml} className="flex-1" />
                          {opt.isCorrect && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                          {chosen && !opt.isCorrect && <XCircle className="w-4 h-4 shrink-0" />}
                        </div>
                      );
                    })}
                  </div>

                  {q.explanationHtml && (
                    <div className="pt-4 border-t border-sep aeol-explanation">
                      <div className="text-xs font-semibold text-label-2 mb-1.5">
                        Explicación ({q.refLibro || 'Manual'})
                      </div>
                      <SafeHtml html={q.explanationHtml} />
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </main>
    );
  }

  const selectedOpt = answers[currentQuestion.id];
  const hasAnswered = selectedOpt !== undefined;
  const isFlagged = flaggedQuestions.includes(currentQuestion.id);
  const answeredCount = Object.keys(answers).length;
  const displayTime =
    mode === 'examen' ? formatTime(Math.max(0, EXAM_DURATION_SEC - elapsedSec)) : formatTime(elapsedSec);
  const isTimeLow = mode === 'examen' && EXAM_DURATION_SEC - elapsedSec < 120;

  return (
    <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight leading-tight">{title}</h1>
          <p className="text-[13px] text-label-2">
            {title !== MODE_LABELS[mode] && `${MODE_LABELS[mode]} · `}
            {answeredCount} de {questions.length} respondidas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {mode === 'reto' && (
            <div className="flex items-center gap-4 text-[13px] font-medium">
              <span className="flex items-center gap-1 text-warn-text">
                <Flame className="w-4 h-4" /> Racha: {streak}
              </span>
              <span className="text-bad-text">Fallos: {errorsCount}/3</span>
            </div>
          )}
          <div
            className={`flex items-center gap-1.5 text-[15px] font-medium tabular-nums ${
              isTimeLow ? 'text-bad-text' : ''
            }`}
          >
            <Clock className="w-4 h-4" />
            {displayTime}
          </div>
          <button type="button" onClick={finishNow} className="btn">
            {mode === 'examen' ? 'Corregir examen' : 'Finalizar'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Imagen y referencia */}
        <div className="lg:col-span-5 space-y-5">
        <div className="card overflow-hidden">
          {currentQuestion.image ? (
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Ampliar imagen"
              className="relative group w-full bg-fill block -outline-offset-4"
            >
              <img
                src={currentQuestion.image}
                alt={`Imagen pregunta ${currentIndex + 1}`}
                className="w-full aspect-[4/3] object-contain"
              />
              <span className="absolute bottom-2.5 right-2.5 p-1.5 rounded-md bg-black/60 text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                <ZoomIn className="w-4 h-4" />
              </span>
            </button>
          ) : (
            <div className="w-full aspect-[4/3] bg-fill flex items-center justify-center text-label-2">
              Sin imagen
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-t border-sep">
            <div className="text-xs text-label-2">
              {currentQuestion.refLibro && <div>{currentQuestion.refLibro}</div>}
              <div>CP: {currentQuestion.id}</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleFlag(currentQuestion.id)}
                title="Marcar pregunta (F)"
                aria-pressed={isFlagged}
                className="btn"
              >
                <Bookmark className={`w-3.5 h-3.5 ${isFlagged ? 'fill-sys-orange text-sys-orange' : ''}`} />
                {isFlagged ? 'Marcada' : 'Marcar'}
              </button>
              {currentQuestion.explanationHtml && (isImmediateMode || hasAnswered) && (
                <button
                  type="button"
                  onClick={() => setShowExplanation((s) => !s)}
                  title="Mostrar u ocultar el manual (E)"
                  className="btn"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  {showExplanation ? 'Ocultar manual' : 'Ver manual'}
                </button>
              )}
            </div>
          </div>
        </div>

          {/* Navegador de preguntas */}
          {mode !== 'reto' && (
            <nav aria-label="Preguntas" className="grid grid-cols-[repeat(auto-fill,minmax(34px,1fr))] pointer-coarse:grid-cols-[repeat(auto-fill,minmax(42px,1fr))] gap-1.5">
              {questions.map((q, idx) => {
                const sel = answers[q.id];
                const isCurrent = idx === currentIndex;
                const flagged = flaggedQuestions.includes(q.id);

                let pillCls = 'bg-fill hover:bg-fill-hover';
                if (sel !== undefined) {
                  if (!isImmediateMode) pillCls = 'bg-accent text-white';
                  else pillCls = q.options[sel]?.isCorrect ? 'bg-ok text-white' : 'bg-bad text-white';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    aria-current={isCurrent ? 'true' : undefined}
                    aria-label={`Pregunta ${idx + 1}${flagged ? ', marcada' : ''}`}
                    className={`relative h-8 pointer-coarse:h-10 rounded-lg text-xs font-medium tabular-nums ${pillCls} ${
                      isCurrent ? 'ring-2 ring-accent-text ring-offset-2 ring-offset-window' : ''
                    }`}
                  >
                    {idx + 1}
                    {flagged && (
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-sys-orange border-[1.5px] border-window" />
                    )}
                  </button>
                );
              })}
            </nav>
          )}
        </div>

        {/* Pregunta, respuestas y explicación */}
        <div className="lg:col-span-7 space-y-4">
          <div className="card p-5 sm:p-6">
            <div className="text-[13px] text-label-2 mb-1.5">
              Pregunta {currentIndex + 1} de {questions.length}
            </div>
            <SafeHtml
              html={currentQuestion.questionHtml}
              className="text-lg sm:text-xl font-semibold leading-snug tracking-tight"
            />

            <div className="space-y-2 mt-5">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedOpt === idx;
                const revealResult = isImmediateMode && hasAnswered;

                let rowStyle = 'bg-fill hover:bg-fill-hover';
                let badgeStyle = 'bg-control text-label shadow-card';
                if (revealResult) {
                  if (opt.isCorrect) {
                    rowStyle = 'bg-ok-soft ring-[1.5px] ring-ok';
                    badgeStyle = 'bg-ok text-white';
                  } else if (isSelected) {
                    rowStyle = 'bg-bad-soft ring-[1.5px] ring-bad';
                    badgeStyle = 'bg-bad text-white';
                  } else {
                    rowStyle = 'bg-fill text-label-2';
                  }
                } else if (isSelected) {
                  rowStyle = 'bg-accent-soft ring-2 ring-accent';
                  badgeStyle = 'bg-accent text-white';
                }

                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => handleSelectOption(idx)}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-[10px] text-left transition-colors ${rowStyle}`}
                  >
                    <span
                      className={`w-7 h-7 rounded-full font-semibold text-[13px] flex items-center justify-center shrink-0 ${badgeStyle}`}
                    >
                      {opt.label}
                    </span>
                    <SafeHtml html={opt.textHtml} className="text-[15px] flex-1" />
                    {revealResult && opt.isCorrect && (
                      <CheckCircle2 aria-label="Correcta" className="w-5 h-5 text-ok-text shrink-0" />
                    )}
                    {revealResult && isSelected && !opt.isCorrect && (
                      <XCircle aria-label="Incorrecta" className="w-5 h-5 text-bad-text shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between mt-5 pt-4 border-t border-sep">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="btn"
              >
                <ArrowLeft className="w-4 h-4" /> Anterior
              </button>

              <span className="text-xs text-label-2 hidden sm:inline pointer-coarse:hidden">
                Usa las teclas A/B/C y ←/→
              </span>

              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                  className="btn btn-primary"
                >
                  Siguiente <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button type="button" onClick={finishNow} className="btn btn-primary">
                  Finalizar test
                </button>
              )}
            </div>
          </div>

          {showExplanation && currentQuestion.explanationHtml && (
            <div className="card p-5 aeol-explanation">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[13px] font-semibold flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-accent-text" />
                  Manual · {currentQuestion.refLibro || 'Referencia DGT'}
                </span>
                <button type="button" onClick={() => setShowExplanation(false)} className="tool">
                  Ocultar
                </button>
              </div>
              <SafeHtml html={currentQuestion.explanationHtml} />
            </div>
          )}
        </div>
      </div>

      <ModalDialog
        open={zoomOpen}
        onClose={() => setZoomOpen(false)}
        labelledBy="zoom-title"
        maxWidthClass="max-w-3xl"
      >
        <h1 id="zoom-title" className="sr-only">
          Imagen ampliada de la pregunta {currentIndex + 1}
        </h1>
        {currentQuestion.image && (
          <img
            src={currentQuestion.image}
            alt={`Imagen ampliada ${currentIndex + 1}`}
            className="w-full max-h-[80dvh] object-contain bg-black"
          />
        )}
        <div className="flex justify-end p-3">
          <button type="button" onClick={() => setZoomOpen(false)} className="btn">
            Cerrar
          </button>
        </div>
      </ModalDialog>
    </main>
  );
}
