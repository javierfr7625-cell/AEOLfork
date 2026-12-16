import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Polygon, Rect, Svg } from 'react-native-svg';
import { Button, Tile, Txt } from '../components/ui';
import { SYS, useColors } from '../theme';
import type { InProgressSession } from '../types';

/** Líneas del carril en perspectiva: más cortas y finas cuanto más lejos. */
const LANE_MARKS = [0.04, 0.1, 0.19, 0.32, 0.5, 0.74].map((start) => {
  const end = start * 1.28 + 0.012;
  const half = (t: number) => 1 + t * 15;
  const y = (t: number) => t * 400;
  return `${600 - half(start)},${y(start)} ${600 + half(start)},${y(start)} ${600 + half(end)},${y(end)} ${600 - half(end)},${y(end)}`;
});

function Road({ width, height }: { width: number; height: number }) {
  const c = useColors();
  return (
    <View style={styles.road} pointerEvents="none">
      <Svg width={width} height={height} viewBox="0 0 1200 400" preserveAspectRatio="xMidYMin slice">
        <Rect width="1200" height="400" fill={c.fill} />
        <Polygon points="588,0 612,0 1130,400 70,400" fill={SYS.asphalt} />
        <Polygon points="589,0 590,0 118,400 92,400" fill="#fff" opacity={0.75} />
        <Polygon points="610,0 611,0 1108,400 1082,400" fill="#fff" opacity={0.75} />
        {LANE_MARKS.map((points) => (
          <Polygon key={points} points={points} fill="#fff" opacity={0.9} />
        ))}
      </Svg>
    </View>
  );
}

interface WelcomeProps {
  lastSession: InProgressSession | null;
  onOpenCategories: () => void;
  onResume: () => void;
  onOpenSettings: () => void;
}

export function Welcome({ lastSession, onOpenCategories, onResume, onOpenSettings }: WelcomeProps) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isShort = height < 500;
  const roadHeight = isShort ? 0 : height * 0.36;
  return (
    <View style={styles.screen}>
      {!isShort && <Road width={width} height={roadHeight} />}
      <ScrollView
        style={{ marginBottom: roadHeight }}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
      >
        <Tile name="car" color={c.accent} size={80} />
        <Txt size={18} color={c.label2} style={{ marginTop: 22 }}>
          Te damos la bienvenida a
        </Txt>
        <Txt size={54} weight="800" style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
          AEOLfork
        </Txt>
        <Txt size={15} color={c.label2} style={styles.centered}>
          {'Tests para preparar el examen del permiso\u00a0B'}
        </Txt>
        <Button
          kind="primary"
          label="Categorías"
          onPress={onOpenCategories}
          style={{ marginTop: 28, minHeight: 50, paddingHorizontal: 40, borderRadius: 13 }}
        />
        {lastSession && (
          <Button
            kind="plain"
            icon="play"
            iconFilled
            label={`Seguir con ${lastSession.title}, pregunta ${lastSession.currentIndex + 1}`}
            onPress={onResume}
            style={{ marginTop: 10 }}
          />
        )}
        <Button
          kind="plain"
          icon="settings"
          label="Ajustes"
          onPress={onOpenSettings}
          style={{ marginTop: lastSession ? 0 : 10 }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  road: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { letterSpacing: -2, textAlign: 'center', marginVertical: 4 },
  centered: { textAlign: 'center' },
});
