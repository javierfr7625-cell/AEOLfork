import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, Group, Sheet, Tile, Txt } from '../components/ui';
import { exportProgressJson, parseImportedProgress } from '../lib/progress';
import { pickBackup, saveBackup, shareBackup } from '../lib/storage';
import { SYS, THEMES, useTheme, type ThemeName } from '../theme';
import type { UserProgress } from '../types';

const THEME_OPTIONS: { value: ThemeName; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
  { value: 'orange', label: 'Naranja' },
];

/** Pantalla en miniatura pintada con los colores reales del tema. */
function MiniScreen({ theme }: { theme: ThemeName }) {
  const t = THEMES[theme];
  return (
    <View style={[styles.mini, { backgroundColor: t.window }]}>
      <View style={[styles.miniBar, { backgroundColor: t.accent }]} />
      <View style={[styles.miniCard, { backgroundColor: t.card, borderColor: t.edge }]} />
      <View style={[styles.miniCard, { backgroundColor: t.card, borderColor: t.edge }]} />
    </View>
  );
}

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
  progress: UserProgress;
  onImportProgress: (progress: UserProgress) => void;
  onResetProgress: () => void;
}

export function SettingsSheet({ open, onClose, progress, onImportProgress, onResetProgress }: SettingsSheetProps) {
  const { name: theme, colors: c, setTheme } = useTheme();
  const [confirm, setConfirm] = useState<{ kind: 'reset' } | { kind: 'import'; data: UserProgress } | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (open) {
      setFeedback(null);
      setConfirm(null);
    }
  }, [open]);

  /** Ejecuta una acción con archivos y enseña el resultado o el error. */
  const run = async (action: () => Promise<string | null>) => {
    setFeedback(null);
    try {
      const text = await action();
      if (text) setFeedback({ ok: true, text });
    } catch (error) {
      setFeedback({ ok: false, text: error instanceof Error ? error.message : 'Algo ha fallado.' });
    }
  };

  const backupName = () => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `aeol-progreso-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
  };

  const handleSave = () =>
    run(async () =>
      (await saveBackup(backupName(), exportProgressJson(progress)))
        ? 'Copia guardada en la carpeta que has elegido.'
        : null
    );
  const handleShare = () =>
    run(async () => {
      await shareBackup(backupName(), exportProgressJson(progress));
      return null;
    });
  const handleImport = () =>
    run(async () => {
      const text = await pickBackup();
      if (text === null) return null;
      const data = parseImportedProgress(text);
      if (attemptCount > 0) {
        setConfirm({ kind: 'import', data });
        return null;
      }
      onImportProgress(data);
      return 'Datos importados correctamente.';
    });

  const attemptCount = Object.values(progress.attemptsByTest).reduce((sum, list) => sum + list.length, 0);
  const stats: [string, number][] = [
    ['Intentos registrados', attemptCount],
    ['Preguntas falladas', Object.values(progress.questionErrors).filter((n) => n > 0).length],
    ['Preguntas marcadas', progress.flaggedQuestions.length],
    ['Mejor racha en Reto', progress.bestRetoStreak],
  ];

  if (confirm) {
    const isReset = confirm.kind === 'reset';
    return (
      <Sheet open={open} onClose={() => setConfirm(null)}>
        <View style={{ alignItems: 'center' }}>
          <Tile name="alert" color={isReset ? SYS.red : SYS.orange} size={54} />
          <Txt size={19} weight="700" style={{ marginTop: 14 }}>
            {isReset ? '¿Borrar tu progreso?' : '¿Sustituir tu progreso?'}
          </Txt>
          <Txt color={c.label2} style={styles.confirmText}>
            {isReset
              ? 'Se borrarán tus resultados, estadísticas, errores guardados y preguntas marcadas en todas las categorías. No se puede deshacer.'
              : 'Los datos del archivo reemplazarán a los que tienes ahora en este móvil. No se puede deshacer.'}
          </Txt>
        </View>
        <View style={styles.row}>
          <Button label="Cancelar" onPress={() => setConfirm(null)} style={styles.half} />
          <Button
            kind={isReset ? 'danger' : 'primary'}
            label={isReset ? 'Borrar' : 'Sustituir'}
            style={styles.half}
            onPress={() => {
              if (confirm.kind === 'reset') onResetProgress();
              else onImportProgress(confirm.data);
              setFeedback({ ok: true, text: isReset ? 'Progreso borrado.' : 'Datos importados correctamente.' });
              setConfirm(null);
            }}
          />
        </View>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onClose={onClose}>
      <Txt size={22} weight="700">
        Ajustes
      </Txt>

      <Txt size={15} weight="600" style={styles.section}>
        Apariencia
      </Txt>
      <View style={styles.row}>
        {THEME_OPTIONS.map(({ value, label }) => {
          const active = theme === value;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityLabel={label}
              accessibilityState={{ checked: active }}
              onPress={() => setTheme(value)}
              style={styles.themeOption}
            >
              <View style={[styles.themeRing, { borderColor: active ? c.accent : c.edge }]}>
                <MiniScreen theme={value} />
              </View>
              <Txt size={13} weight={active ? '600' : '400'} color={active ? c.label : c.label2}>
                {label}
              </Txt>
            </Pressable>
          );
        })}
      </View>

      <Txt size={15} weight="600" style={styles.section}>
        Tus datos
      </Txt>
      <Txt size={14} color={c.label2} style={{ lineHeight: 20, marginBottom: 12 }}>
        La copia es la misma que usan la web y la app de Windows: puedes pasar tu progreso de una a otra.
      </Txt>
      <Group>
        {stats.map(([label, value]) => (
          <View key={label} style={styles.stat}>
            <Txt size={14} color={c.label2}>
              {label}
            </Txt>
            <Txt size={14} weight="600">
              {value}
            </Txt>
          </View>
        ))}
      </Group>

      {feedback && (
        <View style={[styles.feedback, { backgroundColor: feedback.ok ? c.okSoft : c.badSoft }]}>
          <Txt size={14} weight="500" color={feedback.ok ? c.okText : c.badText}>
            {feedback.text}
          </Txt>
        </View>
      )}

      <View style={{ gap: 10, marginTop: 14 }}>
        <Button kind="primary" icon="download" label="Exportar JSON" onPress={handleSave} />
        <View style={styles.row}>
          <Button icon="share" label="Compartir" onPress={handleShare} style={styles.half} />
          <Button icon="upload" label="Importar JSON" onPress={handleImport} style={styles.half} />
        </View>
      </View>

      <View style={[styles.bottom, { borderTopColor: c.sep }]}>
        <Pressable accessibilityRole="button" onPress={() => setConfirm({ kind: 'reset' })} style={styles.reset}>
          <Txt size={14} weight="500" color={c.badText}>
            Borrar mi progreso…
          </Txt>
        </Pressable>
        <Button label="Cerrar" onPress={onClose} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 22, marginBottom: 10 },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1, paddingHorizontal: 8 },
  themeOption: { flex: 1, alignItems: 'center', gap: 6 },
  themeRing: { width: '100%', height: 66, borderRadius: 13, borderWidth: 2.5, padding: 2 },
  mini: { flex: 1, borderRadius: 8, padding: 7, gap: 5 },
  miniBar: { width: '55%', height: 6, borderRadius: 3 },
  miniCard: { flex: 1, borderRadius: 4, borderWidth: StyleSheet.hairlineWidth },
  stat: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 10 },
  feedback: { marginTop: 12, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  reset: { minHeight: 44, justifyContent: 'center' },
  confirmText: { textAlign: 'center', lineHeight: 22, marginTop: 8, marginBottom: 20 },
});
