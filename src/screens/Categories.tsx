import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../components/Icon';
import { Txt } from '../components/ui';
import { FAMILIES } from '../lib/data';
import { attemptKey } from '../lib/progress';
import { countByStatus, getStatus, type TestStatus } from '../lib/status';
import { SYS, useColors } from '../theme';
import type { UserProgress } from '../types';

const MARK_COLOR: Record<TestStatus, string> = {
  pending: 'rgba(255,255,255,0.17)',
  perfect: SYS.green,
  passed: '#b9b9c0',
  failed: SYS.red,
};

/** Un carril por categoría: cada línea pintada es un test, con el color de su resultado. */
function Lane({ statuses }: { statuses: TestStatus[] }) {
  const gap = statuses.length > 50 ? 1 : 2;
  return (
    <View style={[styles.lane, { gap }]} accessible={false} importantForAccessibility="no-hide-descendants">
      {statuses.map((status, i) => (
        <View key={i} style={[styles.mark, { backgroundColor: MARK_COLOR[status] }]} />
      ))}
    </View>
  );
}

interface CategoriesProps {
  attemptsByTest: UserProgress['attemptsByTest'];
  onSelect: (familyId: number) => void;
}

export function Categories({ attemptsByTest, onSelect }: CategoriesProps) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        {
          paddingLeft: insets.left + 16,
          paddingRight: insets.right + 16,
          paddingBottom: insets.bottom + 24,
        },
      ]}
    >
      <Txt size={32} weight="800" style={{ letterSpacing: -0.8 }}>
        Categorías
      </Txt>
      <Txt color={c.label2} style={{ marginTop: 6, lineHeight: 21 }}>
        Cada línea de la carretera es un test y toma el color de tu último resultado.
      </Txt>
      <View style={[styles.list, { borderColor: c.sep }]}>
        {FAMILIES.map((family, i) => {
          const statuses = family.tests.map((t) => getStatus(attemptsByTest[attemptKey(family.id, t.id)]));
          const counts = countByStatus(statuses);
          const total = family.tests.length;
          return (
            <Pressable
              key={family.id}
              accessibilityRole="button"
              onPress={() => onSelect(family.id)}
              style={({ pressed }) => [
                styles.family,
                { borderTopColor: c.sep, borderTopWidth: i ? StyleSheet.hairlineWidth : 0 },
                pressed && { backgroundColor: c.fill },
              ]}
            >
              <View style={styles.familyTop}>
                <View style={{ flex: 1 }}>
                  <Txt size={18} weight="600">
                    {family.name}
                  </Txt>
                  <Txt size={13} color={c.label2} style={{ marginTop: 2 }}>
                    {family.description}
                  </Txt>
                </View>
                <Icon name="right" size={18} color={c.label2} />
              </View>
              <View style={{ marginTop: 12 }}>
                <Lane statuses={statuses} />
              </View>
              <Txt size={13} color={c.label2} style={{ marginTop: 8 }}>
                {counts.perfect + counts.passed} de {total} {total === 1 ? 'aprobado' : 'aprobados'}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 20, width: '100%', maxWidth: 860, alignSelf: 'center' },
  list: { marginTop: 18, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth },
  family: { paddingVertical: 18 },
  familyTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  lane: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 7,
    backgroundColor: SYS.asphalt,
  },
  mark: { flex: 1, maxWidth: 40, height: 8, borderRadius: 1.5 },
});
