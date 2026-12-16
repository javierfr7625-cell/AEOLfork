import { memo, useMemo, useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import { ManualBlocks, RichText } from '../components/RichText';
import { Button, Card, Tile, Txt } from '../components/ui';
import { ZoomImage } from '../components/ZoomImage';
import { getManual, imageSource } from '../lib/data';
import { gradeTest, isAnswered, isRight, type Answers } from '../lib/grading';
import { formatTime, sessionLabel } from '../lib/labels';
import { MAX_ERRORS, plural, statusFromErrors } from '../lib/status';
import { SYS, useColors } from '../theme';
import type { Question, TestMode } from '../types';

interface TestResultProps {
  title: string;
  mode: TestMode;
  questions: Question[];
  answers: Answers;
  elapsedSec: number;
  onExit: () => void;
  onRepeat: () => void;
  nextTestTitle?: string;
  onNextTest?: () => void;
}

export function TestResult({
  title,
  mode,
  questions,
  answers,
  elapsedSec,
  onExit,
  onRepeat,
  nextTestTitle,
  onNextTest,
}: TestResultProps) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<'wrong' | 'all'>('wrong');
  const [zoomed, setZoomed] = useState<number | null>(null);
  const grade = useMemo(() => gradeTest(questions, answers, mode), [questions, answers, mode]);
  const numberById = useMemo(() => new Map(questions.map((q, i) => [q.id, i + 1])), [questions]);

  const errors = grade.wrong.length;
  const passed = errors <= MAX_ERRORS;
  const tileColor = { perfect: SYS.ok, passed: SYS.gray, failed: SYS.bad, pending: SYS.gray }[
    statusFromErrors(errors)
  ];
  const heading =
    mode === 'reto'
      ? `Racha final: ${plural(grade.correct, 'acierto', 'aciertos')}`
      : passed
        ? 'Apto: examen aprobado'
        : 'No apto: sigue practicando';

  return (
    <View style={{ flex: 1 }}>
      <Header backLabel="Volver a los tests" onBack={onExit} />
      <FlatList
        data={filter === 'wrong' ? grade.wrong : grade.counted}
        keyExtractor={(q) => String(q.id)}
        initialNumToRender={3}
        maxToRenderPerBatch={3}
        windowSize={7}
        contentContainerStyle={[
          styles.content,
          {
            paddingLeft: insets.left + 16,
            paddingRight: insets.right + 16,
            paddingBottom: insets.bottom + 24,
          },
        ]}
        ListHeaderComponent={
          <View style={{ gap: 18 }}>
            <Card style={{ padding: 18, gap: 16 }}>
              <View style={styles.summary}>
                <Tile name={passed ? 'ok' : 'bad'} color={tileColor} size={54} />
                <View style={{ flex: 1 }}>
                  <Txt size={13} color={c.label2}>
                    {sessionLabel(title, mode)}
                  </Txt>
                  <Txt size={21} weight="700">
                    {heading}
                  </Txt>
                  <Txt size={14} color={c.label2} style={{ marginTop: 2 }}>
                    {plural(errors, 'error', 'errores')} de {plural(grade.counted.length, 'pregunta', 'preguntas')}{' '}
                    · Tiempo: {formatTime(elapsedSec)}
                  </Txt>
                </View>
              </View>
              <View style={styles.actions}>
                <Button icon="repeat" label="Repetir" onPress={onRepeat} style={styles.action} />
                {onNextTest && (
                  <Button
                    kind="primary"
                    label={`Ir al ${nextTestTitle}`}
                    onPress={onNextTest}
                    style={styles.action}
                  />
                )}
              </View>
            </Card>
            <Txt size={19} weight="700">
              Revisión de preguntas
            </Txt>
            <View style={[styles.segmented, { backgroundColor: c.fill }]}>
              {(
                [
                  ['wrong', `Falladas (${errors})`],
                  ['all', `Todas (${grade.counted.length})`],
                ] as const
              ).map(([key, label]) => (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: filter === key }}
                  onPress={() => setFilter(key)}
                  style={[styles.segment, filter === key && { backgroundColor: c.control }]}
                >
                  <Txt size={14} weight="500" color={filter === key ? c.label : c.label2}>
                    {label}
                  </Txt>
                </Pressable>
              ))}
            </View>
          </View>
        }
        ListEmptyComponent={
          <Card style={{ padding: 28 }}>
            <Txt color={c.label2} style={{ textAlign: 'center' }}>
              ¡No has fallado ninguna pregunta!
            </Txt>
          </Card>
        }
        renderItem={({ item }) => (
          <ReviewCard
            question={item}
            number={numberById.get(item.id)!}
            answers={answers}
            onZoom={setZoomed}
          />
        )}
      />
      {zoomed !== null && <ZoomImage source={zoomed} open onClose={() => setZoomed(null)} />}
    </View>
  );
}

interface ReviewCardProps {
  question: Question;
  number: number;
  answers: Answers;
  onZoom: (source: number) => void;
}

const ReviewCard = memo(function ReviewCard({ question, number, answers, onZoom }: ReviewCardProps) {
  const c = useColors();
  const ok = isRight(question, answers);
  const state = ok ? 'Correcta' : isAnswered(question, answers) ? 'Error' : 'Sin responder';
  const source = question.image ? imageSource(question.image) : undefined;
  return (
    <Card style={{ padding: 16, gap: 14 }}>
      <View style={styles.reviewTop}>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt size={13} weight="600" color={ok ? c.okText : c.badText}>
            Pregunta {number} · {state}
          </Txt>
          <RichText runs={question.text} style={styles.reviewText} />
        </View>
        {source !== undefined && (
          <Pressable accessibilityLabel="Ampliar imagen" accessibilityRole="imagebutton" onPress={() => onZoom(source)}>
            <Image source={source} style={styles.thumb} resizeMode="cover" />
          </Pressable>
        )}
      </View>
      <View style={{ gap: 6 }}>
        {question.options.map((option, i) => {
          const chosen = answers[question.id] === i;
          const wrong = chosen && !option.isCorrect;
          const color = option.isCorrect ? c.okText : wrong ? c.badText : c.label;
          return (
            <View
              key={option.label}
              style={[
                styles.option,
                { backgroundColor: option.isCorrect ? c.okSoft : wrong ? c.badSoft : c.fill },
              ]}
            >
              <Txt weight="600" color={color}>
                {option.label}
              </Txt>
              <RichText runs={option.text} style={[styles.optionText, { color }]} />
              {option.isCorrect && <Icon name="ok" size={17} color={color} />}
              {wrong && <Icon name="bad" size={17} color={color} />}
            </View>
          );
        })}
      </View>
      {question.hasManual && (
        <View style={[styles.manual, { borderTopColor: c.sep }]}>
          <Txt size={13} weight="600" color={c.label2}>
            Explicación ({question.ref || 'Manual'})
          </Txt>
          <ManualBlocks blocks={getManual(question.id)} />
        </View>
      )}
    </Card>
  );
});

const styles = StyleSheet.create({
  content: { gap: 14, paddingTop: 16, width: '100%', maxWidth: 860, alignSelf: 'center' },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  actions: { flexDirection: 'row', gap: 10 },
  action: { flex: 1 },
  segmented: { flexDirection: 'row', padding: 3, borderRadius: 12, marginBottom: 14 },
  segment: { flex: 1, minHeight: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  reviewTop: { flexDirection: 'row', gap: 12 },
  reviewText: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  thumb: { width: 92, height: 69, borderRadius: 8 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  optionText: { flex: 1, fontSize: 15, lineHeight: 20 },
  manual: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 14, gap: 10 },
});
