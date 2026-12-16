import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  BackHandler,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import { ManualBlocks, RichText } from '../components/RichText';
import { Button, Card, Sheet, Txt } from '../components/ui';
import { ZoomImage } from '../components/ZoomImage';
import { getManual, imageSource } from '../lib/data';
import { EXAM_DURATION_SEC } from '../lib/exam';
import { gradeTest, isAnswered, isRight, type Answers } from '../lib/grading';
import { formatTime, sessionLabel } from '../lib/labels';
import { MAX_ERRORS } from '../lib/status';
import { SYS, useColors } from '../theme';
import type { Question, TestAttempt, TestMode } from '../types';
import { TestResult } from './TestResult';

interface TestRunnerProps {
  title: string;
  mode: TestMode;
  questions: Question[];
  initialIndex?: number;
  initialAnswers?: Answers;
  initialElapsedSec?: number;
  flaggedQuestions: number[];
  onToggleFlag: (questionId: number) => void;
  onSaveSession: (currentIndex: number, answers: Answers, elapsedSec: number) => void;
  onFinishTest: (attempt: TestAttempt, retoStreak?: number) => void;
  onExit: () => void;
  nextTestTitle?: string;
  onNextTest?: () => void;
}

/**
 * Segundos transcurridos, medidos con el reloj del móvil y no contando tics: Android congela
 * la app en segundo plano. El examen sigue corriendo, como en la realidad; lo demás se pausa.
 */
function useElapsed(initial: number, running: boolean, keepInBackground: boolean) {
  const [elapsed, setElapsed] = useState(initial);
  const startedAt = useRef(Date.now() - initial * 1000);
  const read = useCallback(() => Math.max(0, Math.floor((Date.now() - startedAt.current) / 1000)), []);

  useEffect(() => {
    if (!running) return;
    let pausedAt: number | null = null;
    const tick = () => pausedAt === null && setElapsed(read());
    const timer = setInterval(tick, 1000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        if (!keepInBackground) pausedAt ??= Date.now();
      } else if (state === 'active') {
        if (pausedAt !== null) startedAt.current += Date.now() - pausedAt;
        pausedAt = null;
        tick();
      }
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [running, keepInBackground, read]);

  const reset = useCallback(() => {
    startedAt.current = Date.now();
    setElapsed(0);
  }, []);
  return { elapsed, read, reset };
}

export function TestRunner({
  title,
  mode,
  questions,
  initialIndex = 0,
  initialAnswers = {},
  initialElapsedSec = 0,
  flaggedQuestions,
  onToggleFlag,
  onSaveSession,
  onFinishTest,
  onExit,
  nextTestTitle,
  onNextTest,
}: TestRunnerProps) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(Math.min(initialIndex, questions.length - 1));
  const [answers, setAnswers] = useState<Answers>(initialAnswers);
  const [manualOpen, setManualOpen] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [finished, setFinished] = useState(false);
  const isExam = mode === 'examen';
  const { elapsed, read: readElapsed, reset: resetElapsed } = useElapsed(
    initialElapsedSec,
    !finished,
    isExam
  );

  const question = questions[index];
  const answeredCount = Object.keys(answers).length;
  const live = useMemo(() => gradeTest(questions, answers, 'reto'), [questions, answers]);
  const retoOver = mode === 'reto' && live.wrong.length > MAX_ERRORS;

  const finish = useCallback(() => {
    if (finished) return;
    setFinished(true);
    setConfirmOpen(false);
    setZoomOpen(false);
    const grade = gradeTest(questions, answers, mode);
    onFinishTest(
      {
        date: new Date().toISOString(),
        mode,
        errors: grade.wrong.length,
        total: grade.counted.length,
        durationSec: isExam ? Math.min(readElapsed(), EXAM_DURATION_SEC) : readElapsed(),
        wrongQuestionIds: grade.wrong.map((q) => q.id),
      },
      mode === 'reto' ? grade.correct : undefined
    );
  }, [finished, questions, answers, mode, isExam, readElapsed, onFinishTest]);

  // Al acabarse el tiempo, el examen se corrige solo
  useEffect(() => {
    if (isExam && elapsed >= EXAM_DURATION_SEC) finish();
  }, [isExam, elapsed, finish]);

  // Al cuarto fallo se acaba el Reto, con un momento para ver la respuesta correcta
  useEffect(() => {
    if (!retoOver || finished) return;
    const timer = setTimeout(finish, 900);
    return () => clearTimeout(timer);
  }, [retoOver, finished, finish]);

  const save = useCallback(() => {
    if (!finished) onSaveSession(index, answers, readElapsed());
  }, [finished, index, answers, readElapsed, onSaveSession]);
  useEffect(save, [save]);

  // Android puede cerrar la app en segundo plano sin avisar: se guarda al salir de ella
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') save();
    });
    return () => subscription.remove();
  }, [save]);

  const exit = useCallback(() => {
    save();
    onExit();
  }, [save, onExit]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      exit();
      return true;
    });
    return () => subscription.remove();
  }, [exit]);

  const scrollRef = useRef<ScrollView>(null);
  const goTo = useCallback((next: number) => {
    setIndex(next);
    setManualOpen(false);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, []);

  if (finished) {
    return (
      <TestResult
        title={title}
        mode={mode}
        questions={questions}
        answers={answers}
        elapsedSec={isExam ? Math.min(elapsed, EXAM_DURATION_SEC) : elapsed}
        onExit={onExit}
        onRepeat={() => {
          setAnswers({});
          resetElapsed();
          goTo(0);
          setFinished(false);
        }}
        nextTestTitle={nextTestTitle}
        onNextTest={onNextTest}
      />
    );
  }

  const selected: number | undefined = answers[question.id];
  const hasAnswered = selected !== undefined;
  const reveal = !isExam && hasAnswered;
  const isFlagged = flaggedQuestions.includes(question.id);
  const isLast = index === questions.length - 1;
  const blank = questions.length - answeredCount;

  const select = (option: number) => {
    if (retoOver || reveal) return;
    setAnswers({ ...answers, [question.id]: option });
    if (!isExam && !question.options[option].isCorrect && question.hasManual) setManualOpen(true);
  };

  const requestFinish = () => {
    // Un Reto sin contestar no es un intento: se sale sin más
    if (mode === 'reto') return answeredCount > 0 ? finish() : exit();
    if (answeredCount === questions.length) finish();
    else setConfirmOpen(true);
  };

  const remaining = Math.max(0, EXAM_DURATION_SEC - elapsed);
  const timeColor = isExam && remaining < 120 ? c.badText : c.label;
  const source = question.image ? imageSource(question.image) : undefined;

  const usableWidth = width - insets.left - insets.right;
  const twoColumns = usableWidth >= 700;
  const columnWidth = twoColumns ? (Math.min(usableWidth, 1100) - 48) * 0.45 : usableWidth - 32;
  const imageHeight = Math.min(columnWidth * 0.75, height * (twoColumns ? 0.6 : 0.29));

  const picture = (
    <View style={twoColumns && { width: columnWidth }}>
      <Card>
        {source !== undefined ? (
          <Pressable
            accessibilityRole="imagebutton"
            accessibilityLabel={`Ampliar la imagen de la pregunta ${index + 1}`}
            onPress={() => setZoomOpen(true)}
            style={{ backgroundColor: c.fill }}
          >
            <Image source={source} resizeMode="contain" style={{ width: '100%', height: imageHeight }} />
          </Pressable>
        ) : (
          <View style={[styles.noImage, { backgroundColor: c.fill }]}>
            <Txt size={14} color={c.label2}>
              Sin imagen
            </Txt>
          </View>
        )}
      </Card>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <Header backLabel="Salir" onBack={exit}>
        <View style={styles.inline} accessible accessibilityLabel={isExam ? 'Tiempo restante' : 'Tiempo'}>
          <Icon name="clock" size={16} color={timeColor} />
          <Txt size={15} weight="600" color={timeColor} style={styles.tabular}>
            {formatTime(isExam ? remaining : elapsed)}
          </Txt>
        </View>
        <Button label={isExam ? 'Corregir' : 'Finalizar'} onPress={requestFinish} />
      </Header>

      {mode === 'reto' ? (
        <View style={[styles.retoBar, { borderBottomColor: c.sep }]}>
          <View style={styles.inline}>
            <Icon name="flame" size={17} color={c.warnText} />
            <Txt size={15} weight="600" color={c.warnText}>
              Racha: {live.correct}
            </Txt>
          </View>
          <Txt size={15} weight="600" color={c.badText}>
            Fallos: {live.wrong.length} de {MAX_ERRORS}
          </Txt>
        </View>
      ) : (
        <QuestionStrip
          questions={questions}
          answers={answers}
          current={index}
          flagged={flaggedQuestions}
          showResult={!isExam}
          onSelect={goTo}
        />
      )}

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[
          styles.content,
          { paddingLeft: insets.left + 16, paddingRight: insets.right + 16 },
          twoColumns && { flexDirection: 'row', alignItems: 'flex-start', gap: 20 },
        ]}
      >
        {picture}
        <View style={[{ gap: 12 }, twoColumns && { flex: 1 }]}>
          <View>
            <View style={styles.questionTop}>
              <Txt size={13} color={c.label2} style={{ flex: 1 }}>
                {sessionLabel(title, mode)} · Pregunta {index + 1} de{' '}
                {questions.length}
              </Txt>
              <Button
                kind="plain"
                icon="bookmark"
                iconFilled={isFlagged}
                iconColor={isFlagged ? SYS.orange : undefined}
                label={isFlagged ? 'Marcada' : 'Marcar'}
                onPress={() => onToggleFlag(question.id)}
                style={{ marginRight: -8 }}
              />
            </View>
            <RichText runs={question.text} style={styles.question} />
          </View>

          <View style={{ gap: 9 }}>
            {question.options.map((option, i) => {
              const isSelected = selected === i;
              const good = reveal && option.isCorrect;
              const wrong = reveal && isSelected && !option.isCorrect;
              const active = !reveal && isSelected;
              const border = good ? SYS.ok : wrong ? SYS.bad : active ? c.accent : 'transparent';
              const badge = good ? SYS.ok : wrong ? SYS.bad : active ? c.accent : c.control;
              const background = good ? c.okSoft : wrong ? c.badSoft : active ? c.accentSoft : c.fill;
              return (
                <Pressable
                  key={option.label}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => select(i)}
                  style={({ pressed }) => [
                    styles.option,
                    { backgroundColor: background, borderColor: border },
                    pressed && !reveal && { backgroundColor: c.fillPressed },
                  ]}
                >
                  <View style={[styles.badge, { backgroundColor: badge }]}>
                    <Txt size={14} weight="600" color={good || wrong || active ? '#fff' : c.label}>
                      {option.label}
                    </Txt>
                  </View>
                  <RichText
                    runs={option.text}
                    onPress={reveal ? undefined : () => select(i)}
                    style={styles.optionText}
                  />
                  {good && <Icon name="ok" size={21} color={c.okText} />}
                  {wrong && <Icon name="bad" size={21} color={c.badText} />}
                </Pressable>
              );
            })}
          </View>

          {question.hasManual && !isExam && (
            <Button
              icon="book"
              label={manualOpen ? 'Ocultar manual' : 'Ver manual'}
              onPress={() => setManualOpen((open) => !open)}
            />
          )}
          {manualOpen && (
            <Card style={{ padding: 16, gap: 12 }}>
              <Txt size={13} weight="600" color={c.label2}>
                Manual · {question.ref || 'Referencia DGT'}
              </Txt>
              <ManualBlocks blocks={getManual(question.id)} />
            </Card>
          )}
          <Txt size={12} color={c.label2}>
            {question.ref !== '' && `${question.ref} · `}CP: {question.id}
          </Txt>
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: insets.bottom + 10,
            paddingLeft: insets.left + 16,
            paddingRight: insets.right + 16,
            borderTopColor: c.sep,
          },
        ]}
      >
        <Button
          icon="prev"
          label="Anterior"
          disabled={index === 0}
          onPress={() => goTo(index - 1)}
          style={styles.footerButton}
        />
        {isLast ? (
          <Button kind="primary" label="Finalizar test" onPress={requestFinish} style={styles.footerButton} />
        ) : (
          <Button
            kind="primary"
            label="Siguiente"
            iconRight="next"
            onPress={() => goTo(index + 1)}
            style={styles.footerButton}
          />
        )}
      </View>

      {source !== undefined && (
        <ZoomImage source={source} open={zoomOpen} onClose={() => setZoomOpen(false)} />
      )}

      <Sheet open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <Txt size={20} weight="700">
          {isExam ? '¿Corregir ya el examen?' : '¿Finalizar el test?'}
        </Txt>
        <Txt color={c.label2} style={{ marginTop: 6, lineHeight: 22 }}>
          {blank === 1
            ? 'Te queda 1 pregunta sin contestar. Contará como fallo.'
            : `Te quedan ${blank} preguntas sin contestar. Contarán como fallos.`}
        </Txt>
        <View style={styles.confirm}>
          <Button label="Seguir con el test" onPress={() => setConfirmOpen(false)} style={styles.footerButton} />
          <Button
            kind="primary"
            label={isExam ? 'Corregir' : 'Finalizar'}
            onPress={finish}
            style={styles.footerButton}
          />
        </View>
      </Sheet>
    </View>
  );
}

const PILL = 40;
const PILL_GAP = 6;

interface QuestionStripProps {
  questions: Question[];
  answers: Answers;
  current: number;
  flagged: number[];
  showResult: boolean;
  onSelect: (index: number) => void;
}

/** Números de las preguntas. La actual se mantiene centrada. */
function QuestionStrip({ questions, answers, current, flagged, showResult, onSelect }: QuestionStripProps) {
  const c = useColors();
  const { width } = useWindowDimensions();
  const ref = useRef<ScrollView>(null);

  const center = useCallback(
    (animated: boolean) =>
      ref.current?.scrollTo({
        x: Math.max(0, 16 + current * (PILL + PILL_GAP) + PILL / 2 - width / 2),
        animated,
      }),
    [current, width]
  );
  useEffect(() => {
    center(true);
  }, [center]);

  return (
    <ScrollView
      ref={ref}
      horizontal
      showsHorizontalScrollIndicator={false}
      onContentSizeChange={() => center(false)}
      style={[styles.strip, { borderBottomColor: c.sep }]}
      contentContainerStyle={styles.stripContent}
    >
      {questions.map((q, i) => {
        const answered = isAnswered(q, answers);
        const background = !answered
          ? c.fill
          : !showResult
            ? c.accent
            : isRight(q, answers)
              ? SYS.ok
              : SYS.bad;
        const isFlagged = flagged.includes(q.id);
        return (
          <Pressable
            key={q.id}
            accessibilityRole="button"
            accessibilityLabel={`Pregunta ${i + 1}${isFlagged ? ', marcada' : ''}`}
            accessibilityState={{ selected: i === current }}
            onPress={() => onSelect(i)}
            style={[styles.pillRing, { borderColor: i === current ? c.accentText : 'transparent' }]}
          >
            <View style={[styles.pill, { backgroundColor: background }]}>
              <Txt size={14} weight="600" color={answered ? '#fff' : c.label}>
                {i + 1}
              </Txt>
            </View>
            {isFlagged && <View style={[styles.flagDot, { borderColor: c.window }]} />}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tabular: { fontVariant: ['tabular-nums'] },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  content: { gap: 8, paddingVertical: 12, width: '100%', maxWidth: 1100, alignSelf: 'center' },
  noImage: { height: 72, alignItems: 'center', justifyContent: 'center' },
  questionTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  question: { fontSize: 19, lineHeight: 26, fontWeight: '600' },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 54,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 13,
    borderWidth: 2,
  },
  optionText: { flex: 1, fontSize: 16, lineHeight: 22 },
  badge: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  footer: { flexDirection: 'row', gap: 10, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  footerButton: { flex: 1, minHeight: 48 },
  confirm: { flexDirection: 'row', gap: 10, marginTop: 22 },
  retoBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 28,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  strip: { flexGrow: 0, flexShrink: 0, borderBottomWidth: StyleSheet.hairlineWidth },
  stripContent: { gap: PILL_GAP, paddingHorizontal: 16, paddingVertical: 8 },
  pillRing: { width: PILL, height: PILL, padding: 1, borderWidth: 2, borderRadius: 11 },
  pill: { flex: 1, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  flagDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    backgroundColor: SYS.orange,
  },
});
