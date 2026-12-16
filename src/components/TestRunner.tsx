import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  Flag,
  Flame,
  RotateCcw,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import type { Question, TestAttempt, TestMode } from '../types';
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
        <p className="text-slate-500">No hay preguntas disponibles para este modo.</p>
        <button
          type="button"
          onClick={onExit}
          className="mt-4 px-4 py-2 rounded-xl bg-sky-600 text-white font-semibold"
        >
          Volver al inicio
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
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <section
          className={`rounded-2xl p-6 sm:p-8 border shadow-sm ${
            passed
              ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60'
              : 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/60'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                  passed ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                }`}
              >
                {passed ? <CheckCircle2 className="w-8 h-8" /> : <XCircle className="w-8 h-8" />}
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider opacity-75">
                  {title} · {MODE_LABELS[mode]}
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold">
                  {mode === 'reto'
                    ? `Racha final: ${streak} aciertos`
                    : passed
                      ? '¡APTO! Examen aprobado'
                      : 'NO APTO · Sigue practicando'}
                </h1>
                <p className="text-sm opacity-85 mt-0.5">
                  {wrongList.length} {wrongList.length === 1 ? 'error' : 'errores'} de{' '}
                  {answeredTotal} preguntas · Tiempo: {formatTime(elapsedSec)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setAnswers({});
                  setCurrentIndex(0);
                  setElapsedSec(0);
                  setFinished(false);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <RotateCcw className="w-4 h-4" /> Repetir
              </button>
              {onNextTest && (
                <button
                  type="button"
                  onClick={onNextTest}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  {nextTestTitle ? `Ir al ${nextTestTitle}` : 'Siguiente test'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onExit}
                className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                Volver a inicio
              </button>
            </div>
          </div>
        </section>

        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Revisión de preguntas</h2>
          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setReviewFilter('wrong')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                reviewFilter === 'wrong'
                  ? 'bg-rose-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Solo falladas ({wrongList.length})
            </button>
            <button
              type="button"
              onClick={() => setReviewFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                reviewFilter === 'all'
                  ? 'bg-slate-900 dark:bg-sky-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Todas ({answeredTotal})
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {displayList.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-slate-500">
              ¡No has fallado ninguna pregunta!
            </div>
          ) : (
            displayList.map((q) => {
              const sel = answers[q.id];
              const isOk = sel !== undefined && q.options[sel]?.isCorrect;
              return (
                <article
                  key={q.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 ${
                          isOk
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300'
                        }`}
                      >
                        #{q.index} · {isOk ? 'Correcta' : sel === undefined ? 'Sin responder' : 'Error'}
                      </span>
                      <SafeHtml html={q.questionHtml} className="font-semibold text-base" />
                    </div>
                    {q.image && (
                      <img
                        src={q.image}
                        alt=""
                        className="w-24 h-16 object-cover rounded-lg border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    )}
                  </div>

                  <div className="grid gap-2">
                    {q.options.map((opt, oIdx) => {
                      const chosen = sel === oIdx;
                      let cls =
                        'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30';
                      if (opt.isCorrect) {
                        cls =
                          'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100';
                      } else if (chosen && !opt.isCorrect) {
                        cls =
                          'border-rose-400 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100';
                      }
                      return (
                        <div
                          key={opt.label}
                          className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-sm ${cls}`}
                        >
                          <span className="font-bold w-5">{opt.label}.</span>
                          <SafeHtml html={opt.textHtml} as="span" />
                        </div>
                      );
                    })}
                  </div>

                  {q.explanationHtml && (
                    <div className="p-3.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-800/50 text-sm text-slate-700 dark:text-slate-300 aeol-explanation">
                      <div className="font-bold text-xs uppercase tracking-wider text-sky-700 dark:text-sky-400 mb-1">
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

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5">
      {/* Top Runner Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="font-extrabold text-base sm:text-lg">{title}</span>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300">
            {MODE_LABELS[mode]}
          </span>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          {mode === 'reto' && (
            <div className="flex items-center gap-2 text-xs font-bold">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                <Flame className="w-3.5 h-3.5" /> Racha: {streak}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                Fallos: {errorsCount}/3
              </span>
            </div>
          )}

          <div
            className={`flex items-center gap-1.5 text-sm font-mono font-bold px-2.5 py-1 rounded-lg ${
              mode === 'examen' && EXAM_DURATION_SEC - elapsedSec < 120
                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Clock className="w-4 h-4" />
            {displayTime}
          </div>

          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 hidden sm:inline">
            {answeredCount}/{questions.length} respondidas
          </span>

          <button
            type="button"
            onClick={finishNow}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
          >
            <Flag className="w-3.5 h-3.5" />
            {mode === 'examen' ? 'Corregir examen' : 'Finalizar'}
          </button>
        </div>
      </div>

      {/* Main Question Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Image & Metadata */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3.5 shadow-sm">
          {currentQuestion.image ? (
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              className="relative group w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 block"
            >
              <img
                src={currentQuestion.image}
                alt={`Imagen pregunta ${currentIndex + 1}`}
                className="w-full aspect-[4/3] object-contain mx-auto"
              />
              <span className="absolute bottom-2 right-2 p-1.5 rounded-lg bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                <ZoomIn className="w-4 h-4" />
              </span>
            </button>
          ) : (
            <div className="w-full aspect-[4/3] rounded-xl bg-slate-100 dark:bg-slate-800/50 flex items-center justify-center text-sm text-slate-400">
              Sin imagen
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
            <div className="space-x-2">
              {currentQuestion.refLibro && (
                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono">
                  {currentQuestion.refLibro}
                </span>
              )}
              <span className="font-mono">CP:{currentQuestion.id}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onToggleFlag(currentQuestion.id)}
                title="Marcar pregunta (F)"
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors ${
                  isFlagged
                    ? 'bg-amber-50 border-amber-300 text-amber-700 dark:bg-amber-950/50 dark:border-amber-700 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isFlagged ? 'fill-current' : ''}`} />
                {isFlagged ? 'Marcada' : 'Marcar'}
              </button>

              {currentQuestion.explanationHtml && (isImmediateMode || hasAnswered) && (
                <button
                  type="button"
                  onClick={() => setShowExplanation((s) => !s)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 font-semibold hover:bg-sky-100 dark:hover:bg-sky-900/60 transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  {showExplanation ? 'Ocultar manual' : 'Ver manual'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Question, Options & Explanation */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex items-start gap-3">
              <span className="w-8 h-8 rounded-xl bg-sky-600 text-white font-extrabold text-sm flex items-center justify-center shrink-0 mt-0.5">
                {currentIndex + 1}
              </span>
              <SafeHtml
                html={currentQuestion.questionHtml}
                className="text-lg sm:text-xl font-bold leading-snug"
              />
            </div>

            <div className="space-y-3">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedOpt === idx;
                const revealResult = isImmediateMode && hasAnswered;

                let btnStyle =
                  'border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-500 hover:bg-sky-50/40 dark:hover:bg-sky-950/20';
                let badgeStyle =
                  'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700';

                if (revealResult) {
                  if (opt.isCorrect) {
                    btnStyle =
                      'border-emerald-500 bg-emerald-50/90 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100';
                    badgeStyle = 'bg-emerald-500 text-white border-emerald-500';
                  } else if (isSelected && !opt.isCorrect) {
                    btnStyle =
                      'border-rose-500 bg-rose-50/90 dark:bg-rose-950/40 text-rose-950 dark:text-rose-100';
                    badgeStyle = 'bg-rose-500 text-white border-rose-500';
                  } else {
                    btnStyle = 'border-slate-200 dark:border-slate-800 opacity-65';
                  }
                } else if (isSelected) {
                  btnStyle =
                    'border-sky-500 bg-sky-50/80 dark:bg-sky-950/40 ring-2 ring-sky-500/20';
                  badgeStyle = 'bg-sky-600 text-white border-sky-600';
                }

                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => handleSelectOption(idx)}
                    className={`w-full flex items-center gap-3.5 p-4 rounded-xl border text-left transition-all ${btnStyle}`}
                  >
                    <span
                      className={`w-8 h-8 rounded-lg border font-bold text-sm flex items-center justify-center shrink-0 transition-colors ${badgeStyle}`}
                    >
                      {opt.label}
                    </span>
                    <SafeHtml html={opt.textHtml} className="text-sm sm:text-base font-medium flex-1" />
                    {revealResult && opt.isCorrect && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                    {revealResult && isSelected && !opt.isCorrect && (
                      <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Prev / Next Navigation */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Anterior
              </button>

              <span className="text-xs text-slate-400 hidden sm:inline">
                Usa teclas A/B/C y ←/→
              </span>

              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-sky-600 text-white text-sm font-semibold hover:opacity-90 transition-opacity"
                >
                  Siguiente <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finishNow}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
                >
                  Finalizar test <CheckCircle2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Explanation Drawer */}
          {showExplanation && currentQuestion.explanationHtml && (
            <div className="rounded-2xl bg-sky-50/90 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/60 p-5 text-sm text-slate-800 dark:text-slate-200 aeol-explanation shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-xs uppercase tracking-wider text-sky-700 dark:text-sky-400 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4" />
                  Manual · {currentQuestion.refLibro || 'Referencia DGT'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowExplanation(false)}
                  className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  Ocultar
                </button>
              </div>
              <SafeHtml html={currentQuestion.explanationHtml} />
            </div>
          )}
        </div>
      </div>

      {/* Bottom Question Navigator */}
      {mode !== 'reto' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
          <div className="flex flex-wrap gap-1.5 justify-center">
            {questions.map((q, idx) => {
              const sel = answers[q.id];
              const isCurrent = idx === currentIndex;
              const flagged = flaggedQuestions.includes(q.id);

              let pillCls =
                'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent hover:border-slate-300 dark:hover:border-slate-600';
              if (sel !== undefined) {
                if (isImmediateMode) {
                  pillCls = q.options[sel]?.isCorrect
                    ? 'bg-emerald-500 text-white border-emerald-500'
                    : 'bg-rose-500 text-white border-rose-500';
                } else {
                  pillCls = 'bg-sky-600 text-white border-sky-600';
                }
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`relative w-9 h-9 rounded-lg border text-xs font-bold transition-all ${pillCls} ${
                    isCurrent ? 'ring-2 ring-sky-500 ring-offset-2 dark:ring-offset-slate-900 scale-105' : ''
                  }`}
                >
                  {idx + 1}
                  {flagged && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 border border-white dark:border-slate-900" />
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Image Zoom Dialog */}
      <ModalDialog
        open={zoomOpen}
        onClose={() => setZoomOpen(false)}
        labelledBy="zoom-title"
        maxWidthClass="max-w-3xl"
      >
        <div className="p-3 bg-slate-950 relative">
          <h1 id="zoom-title" className="sr-only">
            Imagen ampliada de la pregunta {currentIndex + 1}
          </h1>
          {currentQuestion.image && (
            <img
              src={currentQuestion.image}
              alt={`Imagen ampliada ${currentIndex + 1}`}
              className="w-full max-h-[80dvh] object-contain rounded-lg"
            />
          )}
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            className="mt-3 w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold"
          >
            Cerrar imagen
          </button>
        </div>
      </ModalDialog>
    </main>
  );
}
