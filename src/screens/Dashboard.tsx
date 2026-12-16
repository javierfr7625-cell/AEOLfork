import { memo, useDeferredValue, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../components/Icon';
import { Button, Tile, Txt } from '../components/ui';
import { normalizeText, questionSearchText } from '../lib/data';
import { attemptKey } from '../lib/progress';
import { countByStatus, getStatus, plural, type TestStatus } from '../lib/status';
import { SYS, useColors, type Colors } from '../theme';
import type { Family, SpecialMode, TestItem, UserProgress } from '../types';

interface DashboardProps {
  /** Con un test abierto, esta pantalla sigue viva por debajo para no perder filtros ni posición */
  visible: boolean;
  family: Family;
  progress: UserProgress;
  /** Preguntas falladas y marcadas que pertenecen a esta categoría */
  errorCount: number;
  flaggedCount: number;
  onSelectTest: (test: TestItem) => void;
  onStartSpecial: (mode: SpecialMode) => void;
  onStartFlagged: () => void;
  onResumeSession: () => void;
}

type Filter = 'all' | TestStatus;

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'pending', label: 'Sin hacer' },
  { key: 'perfect', label: '0 fallos' },
  { key: 'passed', label: '1 a 3 fallos' },
  { key: 'failed', label: 'Suspensos' },
];

const tileColors = (c: Colors, status: TestStatus) =>
  ({
    pending: { background: 'transparent', text: c.label, detail: c.label2, border: c.edge },
    perfect: { background: SYS.ok, text: '#fff', detail: '#fff', border: SYS.ok },
    passed: { background: c.mid, text: c.label, detail: c.label, border: c.mid },
    failed: { background: SYS.bad, text: '#fff', detail: '#fff', border: SYS.bad },
  })[status];

/** «1. EL USO DE LAS VÍAS» → «1. El uso de las vías» */
const sentenceCase = (text: string) =>
  text.toLowerCase().replace(/[a-záéíóúüñ]/, (letter) => letter.toUpperCase());

const GAP = 8;

export const Dashboard = memo(
  function Dashboard({
    family,
    progress,
    errorCount,
    flaggedCount,
    onSelectTest,
    onStartSpecial,
    onStartFlagged,
    onResumeSession,
  }: DashboardProps) {
    const c = useColors();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const [filter, setFilter] = useState<Filter>('all');
    const [search, setSearch] = useState('');
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});
    const { tests, isThematic } = family;
    const { attemptsByTest } = progress;

    const statusById = useMemo(
      () => new Map(tests.map((t) => [t.id, getStatus(attemptsByTest[attemptKey(family.id, t.id)])])),
      [tests, attemptsByTest, family.id]
    );
    const counts = useMemo(() => countByStatus([...statusById.values()]), [statusById]);
    const session = progress.lastSession?.familyId === family.id ? progress.lastSession : null;

    const query = useDeferredValue(normalizeText(search.trim()));
    const filteredTests = useMemo(
      () =>
        tests.filter((t) => {
          if (filter !== 'all' && statusById.get(t.id) !== filter) return false;
          if (!query || `test ${t.id}`.includes(query)) return true;
          if (normalizeText(`${t.tema ?? ''} ${t.subtema ?? ''}`).includes(query)) return true;
          return t.questionIds.some((id) => questionSearchText(id).includes(query));
        }),
      [tests, statusById, filter, query]
    );

    const groups = useMemo(() => {
      if (!isThematic) return [];
      const temas = new Map<string, Map<string, TestItem[]>>();
      for (const t of filteredTests) {
        const tema = t.tema ?? 'Otros';
        const subtema = t.subtema ?? 'General';
        if (!temas.has(tema)) temas.set(tema, new Map());
        const subtemas = temas.get(tema)!;
        subtemas.set(subtema, [...(subtemas.get(subtema) ?? []), t]);
      }
      return [...temas].map(([tema, subtemas]) => ({ tema, subtemas: [...subtemas] }));
    }, [isThematic, filteredTests]);

    const isFiltering = filter !== 'all' || query !== '';
    const allExpanded = groups.length > 0 && groups.every((g) => expanded[g.tema]);

    // Tantas columnas como quepan con casillas de 74 puntos o más
    const contentWidth = Math.min(width - insets.left - insets.right - 32, 1000);
    const columns = Math.max(3, Math.floor((contentWidth + GAP) / (74 + GAP)));
    const tileWidth = Math.floor((contentWidth - GAP * (columns - 1)) / columns);

    const renderTests = (items: TestItem[]) => (
      <View style={styles.grid}>
        {items.map((test) => {
          const colors = tileColors(c, statusById.get(test.id)!);
          const attempts = attemptsByTest[attemptKey(family.id, test.id)];
          const errors = attempts?.[attempts.length - 1]?.errors;
          let detail = `${test.questionIds.length} preg.`;
          if (session?.testId === test.id) detail = 'A medias';
          else if (errors !== undefined) detail = plural(errors, 'fallo', 'fallos');
          return (
            <Pressable
              key={test.id}
              accessibilityRole="button"
              accessibilityLabel={`Test ${test.id}, ${detail}`}
              onPress={() => onSelectTest(test)}
              style={({ pressed }) => [
                styles.tile,
                { width: tileWidth, backgroundColor: colors.background, borderColor: colors.border },
                pressed && { opacity: 0.6 },
              ]}
            >
              <Txt size={20} weight="600" color={colors.text} numberOfLines={1} adjustsFontSizeToFit>
                {test.id}
              </Txt>
              <Txt size={11} color={colors.detail} numberOfLines={1} style={{ marginTop: 3 }}>
                {detail}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    );

    const practice: {
      label: string;
      detail: string;
      icon: IconName;
      color: string;
      disabled?: boolean;
      onPress: () => void;
    }[] = [
      {
        label: 'Simulacro de examen',
        detail: 'Como en la DGT',
        icon: 'exam',
        color: c.accent,
        onPress: () => onStartSpecial('examen'),
      },
      {
        label: 'Aleatorio',
        detail: '30 preguntas al azar',
        icon: 'shuffle',
        color: SYS.gray,
        onPress: () => onStartSpecial('aleatorio'),
      },
      {
        label: 'Reto',
        detail: progress.bestRetoStreak > 0 ? `Tu récord: ${progress.bestRetoStreak}` : 'Hasta 3 fallos',
        icon: 'flame',
        color: SYS.gray,
        onPress: () => onStartSpecial('reto'),
      },
      {
        label: 'Más fallados',
        detail: errorCount > 0 ? plural(errorCount, 'pregunta', 'preguntas') : 'Aún no tienes fallos',
        icon: 'alert',
        color: SYS.gray,
        disabled: errorCount === 0,
        onPress: () => onStartSpecial('mas_fallados'),
      },
      {
        label: 'Test de errores',
        detail: errorCount > 0 ? 'Tus fallos, mezclados' : 'Aún no tienes fallos',
        icon: 'repeat',
        color: SYS.gray,
        disabled: errorCount === 0,
        onPress: () => onStartSpecial('errores'),
      },
      {
        label: 'Marcadas',
        detail: flaggedCount > 0 ? plural(flaggedCount, 'pregunta', 'preguntas') : 'Ninguna todavía',
        icon: 'bookmark',
        color: SYS.gray,
        disabled: flaggedCount === 0,
        onPress: onStartFlagged,
      },
    ];
    const practiceColumns = contentWidth >= 640 ? 3 : 2;

    return (
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          width: contentWidth,
          marginLeft: insets.left + (width - insets.left - insets.right - contentWidth) / 2,
          paddingTop: 20,
          paddingBottom: insets.bottom + 24,
        }}
      >
        <Txt size={30} weight="800" style={{ letterSpacing: -0.8 }}>
          {family.name}
        </Txt>
        <Txt color={c.label2} style={{ marginTop: 4 }}>
          {counts.perfect + counts.passed} de {tests.length}{' '}
          {tests.length === 1 ? 'test aprobado' : 'tests aprobados'}
        </Txt>

        {session && (
          <View style={[styles.session, { backgroundColor: c.accent }]}>
            <View style={{ flex: 1 }}>
              <Txt size={16} weight="600" color="#fff">
                {session.title}
              </Txt>
              <Txt size={13} color="#fff" style={{ marginTop: 2 }}>
                Lo dejaste en la pregunta {session.currentIndex + 1} de {session.questionIds.length}
              </Txt>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={onResumeSession}
              style={({ pressed }) => [styles.resume, pressed && { opacity: 0.75 }]}
            >
              <Icon name="play" size={14} color="#1d1d1f" filled />
              <Txt size={14} weight="600" color="#1d1d1f">
                Seguir
              </Txt>
            </Pressable>
          </View>
        )}

        <Txt size={18} weight="700" style={styles.sectionTitle}>
          Practicar
        </Txt>
        <View style={styles.practice}>
          {practice.map((item) => (
            <Pressable
              key={item.label}
              accessibilityRole="button"
              accessibilityState={{ disabled: item.disabled }}
              disabled={item.disabled}
              onPress={item.onPress}
              style={({ pressed }) => [
                styles.practiceItem,
                {
                  width: (contentWidth - GAP * (practiceColumns - 1)) / practiceColumns - 0.5,
                  backgroundColor: pressed ? c.fillPressed : c.fill,
                },
                item.disabled && { opacity: 0.5 },
              ]}
            >
              <Tile name={item.icon} color={item.color} size={32} />
              <View style={{ flex: 1 }}>
                <Txt size={14} weight="500">
                  {item.label}
                </Txt>
                <Txt size={12} color={c.label2}>
                  {item.detail}
                </Txt>
              </View>
            </Pressable>
          ))}
        </View>

        <Txt size={18} weight="700" style={styles.sectionTitle}>
          Tests
        </Txt>
        <View style={[styles.search, { backgroundColor: c.fill, borderColor: c.sep }]}>
          <Icon name="search" size={17} color={c.label2} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar test, tema o palabra"
            placeholderTextColor={c.label2}
            accessibilityLabel="Buscar test por número, tema o palabra"
            returnKeyType="search"
            autoCorrect={false}
            style={[styles.searchInput, { color: c.label }]}
          />
          {search !== '' && (
            <Pressable accessibilityLabel="Borrar búsqueda" hitSlop={12} onPress={() => setSearch('')}>
              <Icon name="close" size={17} color={c.label2} />
            </Pressable>
          )}
        </View>

        <View style={styles.filters}>
          {FILTERS.map(({ key, label }) => {
            const active = filter === key;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setFilter(key)}
                style={[
                  styles.filter,
                  { backgroundColor: active ? c.fillPressed : 'transparent', borderColor: c.sep },
                ]}
              >
                {key !== 'all' && (
                  <View
                    style={[
                      styles.swatch,
                      {
                        backgroundColor: tileColors(c, key).background,
                        borderColor: key === 'pending' ? c.label2 : 'transparent',
                      },
                    ]}
                  />
                )}
                <Txt size={13} weight="500" color={active ? c.label : c.label2}>
                  {label} {key === 'all' ? tests.length : counts[key]}
                </Txt>
              </Pressable>
            );
          })}
        </View>

        {!isThematic && renderTests(filteredTests)}

        {isThematic && !isFiltering && (
          <Button
            kind="plain"
            label={allExpanded ? 'Cerrar todos los temas' : 'Abrir todos los temas'}
            onPress={() => setExpanded(Object.fromEntries(groups.map((g) => [g.tema, !allExpanded])))}
            style={{ alignSelf: 'flex-start', marginLeft: -8 }}
          />
        )}
        {groups.map(({ tema, subtemas }) => {
          const isOpen = isFiltering || Boolean(expanded[tema]);
          const temaTests = subtemas.flatMap(([, items]) => items);
          const approved = temaTests.filter((t) => {
            const status = statusById.get(t.id);
            return status === 'perfect' || status === 'passed';
          }).length;
          return (
            <View key={tema} style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.sep }}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                onPress={() => setExpanded((prev) => ({ ...prev, [tema]: !isOpen }))}
                style={styles.tema}
              >
                <Icon name={isOpen ? 'down' : 'right'} size={18} color={c.label2} />
                <Txt size={16} weight="600" style={{ flex: 1 }}>
                  {sentenceCase(tema)}
                </Txt>
                <Txt size={13} color={c.label2}>
                  {approved} de {temaTests.length}
                </Txt>
              </Pressable>
              {isOpen && (
                <View style={{ paddingBottom: 20, gap: 16 }}>
                  {subtemas.map(([subtema, items]) => (
                    <View key={subtema}>
                      <Txt size={13} color={c.label2} style={{ marginBottom: 8 }}>
                        {subtema}
                      </Txt>
                      {renderTests(items)}
                    </View>
                  ))}
                </View>
              )}
            </View>
          );
        })}

        {filteredTests.length === 0 && (
          <View style={styles.empty}>
            <Txt color={c.label2}>Ningún test coincide con lo que buscas.</Txt>
            <Button
              label="Ver todos los tests"
              onPress={() => {
                setFilter('all');
                setSearch('');
              }}
            />
          </View>
        )}
      </ScrollView>
    );
  },
  // Mientras hay un test abierto no se repinta nada aquí debajo
  (_, next) => !next.visible
);

const styles = StyleSheet.create({
  sectionTitle: { marginTop: 26, marginBottom: 10 },
  session: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 18,
    padding: 16,
    borderRadius: 14,
  },
  resume: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#ffffff',
  },
  practice: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  practiceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    minHeight: 62,
    borderRadius: 12,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
  },
  searchInput: { flex: 1, height: 46, fontSize: 16, padding: 0 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10, marginBottom: 14 },
  filter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 11,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  swatch: { width: 12, height: 12, borderRadius: 3, borderWidth: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  tile: {
    height: 68,
    paddingHorizontal: 4,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tema: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingVertical: 10 },
  empty: { alignItems: 'center', gap: 16, paddingVertical: 48 },
});
