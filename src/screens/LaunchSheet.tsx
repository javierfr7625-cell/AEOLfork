import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, type IconName } from '../components/Icon';
import { Button, Group, Sheet, Tile, Txt } from '../components/ui';
import { MODE_LABELS } from '../lib/labels';
import { MAX_ERRORS, plural, statusFromErrors } from '../lib/status';
import { statusText, SYS, useColors } from '../theme';
import type { TestAttempt, TestItem, TestMode } from '../types';

interface LaunchSheetProps {
  familyName: string;
  test: TestItem | null;
  attempts: TestAttempt[];
  onClose: () => void;
  onStart: (test: TestItem, mode: TestMode) => void;
}

/** Elegir modo antes de empezar un test. */
export function LaunchSheet({ test, onClose, ...rest }: LaunchSheetProps) {
  return (
    <Sheet open={test !== null} onClose={onClose}>
      {test && <LaunchContent key={test.id} test={test} onClose={onClose} {...rest} />}
    </Sheet>
  );
}

function LaunchContent({
  familyName,
  test,
  attempts,
  onClose,
  onStart,
}: LaunchSheetProps & { test: TestItem }) {
  const c = useColors();
  const [showStats, setShowStats] = useState(false);
  const last = attempts[attempts.length - 1];
  const best = Math.min(...attempts.map((a) => a.errors));
  const lastWrong = last?.wrongQuestionIds.length ?? 0;

  const modes: { label: string; detail: string; icon: IconName; color: string; onPress: () => void }[] = [
    {
      label: 'Estudio',
      detail: 'Corrección tras cada pregunta, con la explicación del manual.',
      icon: 'book',
      color: SYS.blue,
      onPress: () => onStart(test, 'estudio'),
    },
    {
      label: 'Examen',
      detail: 'Como en la DGT: 30 minutos y nota al corregir (máx. 3 fallos).',
      icon: 'exam',
      color: SYS.purple,
      onPress: () => onStart(test, 'examen'),
    },
    {
      label: 'Repaso',
      detail:
        lastWrong === 0
          ? 'Vuelve a hacer las preguntas del test con su explicación.'
          : lastWrong === 1
            ? 'Repasa la pregunta que fallaste.'
            : `Repasa las ${lastWrong} preguntas que fallaste.`,
      icon: 'repeat',
      color: SYS.orange,
      onPress: () => onStart(test, 'repaso'),
    },
    {
      label: 'Estadísticas',
      detail:
        attempts.length > 0
          ? plural(attempts.length, 'intento registrado.', 'intentos registrados.')
          : 'Tu historial de resultados en este test.',
      icon: 'stats',
      color: SYS.green,
      onPress: () => setShowStats(true),
    },
  ];

  return (
    <View>
      <Txt size={13} weight="500" color={c.accentText}>
        {familyName}
      </Txt>
      <Txt size={24} weight="700">
        Test {test.id}
      </Txt>
      {test.subtema && (
        <Txt size={13} color={c.label2}>
          {test.subtema}
        </Txt>
      )}
      {last ? (
        <View style={styles.last}>
          <Icon
            name={last.errors <= MAX_ERRORS ? 'ok' : 'bad'}
            size={17}
            color={statusText(c, statusFromErrors(last.errors))}
          />
          <Txt size={14} color={statusText(c, statusFromErrors(last.errors))}>
            Último intento: {plural(last.errors, 'error', 'errores')} · Mejor: {best}
          </Txt>
        </View>
      ) : (
        <Txt size={14} color={c.label2} style={{ marginTop: 6 }}>
          Aún no has hecho este test ({test.questionIds.length} preguntas).
        </Txt>
      )}

      <View style={{ marginTop: 16 }}>
        {!showStats ? (
          <Group>
            {modes.map((mode) => (
              <Pressable
                key={mode.label}
                accessibilityRole="button"
                onPress={mode.onPress}
                style={({ pressed }) => [styles.mode, pressed && { backgroundColor: c.fillPressed }]}
              >
                <Tile name={mode.icon} color={mode.color} size={36} />
                <View style={{ flex: 1 }}>
                  <Txt size={16} weight="500">
                    {mode.label}
                  </Txt>
                  <Txt size={13} color={c.label2}>
                    {mode.detail}
                  </Txt>
                </View>
                <Icon name="right" size={17} color={c.label2} />
              </Pressable>
            ))}
          </Group>
        ) : attempts.length === 0 ? (
          <Txt color={c.label2} style={styles.noStats}>
            Todavía no hay intentos del Test {test.id}.
          </Txt>
        ) : (
          <Group>
            {[...attempts].reverse().map((attempt, i) => (
              <View key={i} style={styles.attempt}>
                <View>
                  <Txt weight="500">{MODE_LABELS[attempt.mode] ?? attempt.mode}</Txt>
                  <Txt size={13} color={c.label2}>
                    {formatDate(attempt.date)}
                  </Txt>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Txt weight="500" color={statusText(c, statusFromErrors(attempt.errors))}>
                    {plural(attempt.errors, 'error', 'errores')}
                  </Txt>
                  <Txt size={13} color={c.label2}>
                    {Math.floor(attempt.durationSec / 60)} min {attempt.durationSec % 60} s
                  </Txt>
                </View>
              </View>
            ))}
          </Group>
        )}
      </View>

      <Button
        label={showStats ? 'Volver a los modos' : 'Cancelar'}
        onPress={showStats ? () => setShowStats(false) : onClose}
        style={{ marginTop: 16 }}
      />
    </View>
  );
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const twoDigits = (n: number) => String(n).padStart(2, '0');

/** «16 dic 2026, 18:05». Hecho a mano para que salga igual en todos los móviles. */
function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${twoDigits(d.getHours())}:${twoDigits(d.getMinutes())}`;
}

const styles = StyleSheet.create({
  last: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  mode: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13 },
  noStats: { textAlign: 'center', paddingVertical: 28 },
  attempt: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingHorizontal: 14, paddingVertical: 11 },
});
