import { useMemo, useRef } from 'react';
import { Animated, Modal, PanResponder, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from './ui';

interface ZoomImageProps {
  source: number;
  open: boolean;
  onClose: () => void;
}

const MAX_SCALE = 5;
const DOUBLE_TAP_SCALE = 2.5;
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

/** Imagen a pantalla completa: se amplía con dos dedos o con doble toque, y se mueve con uno. */
export function ZoomImage({ source, open, onClose }: ZoomImageProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={open}
      animationType="fade"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Zoomable source={source} />
        <Button
          label="Cerrar"
          icon="close"
          onPress={onClose}
          style={[styles.close, { bottom: insets.bottom + 20 }]}
        />
      </View>
    </Modal>
  );
}

function Zoomable({ source }: { source: number }) {
  const { width, height } = useWindowDimensions();
  const scale = useRef(new Animated.Value(1)).current;
  const x = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(0)).current;

  const responder = useMemo(() => {
    // Posición actual y la que había al empezar el gesto
    const now = { scale: 1, x: 0, y: 0 };
    let start = { ...now };
    let pinch: { distance: number; scale: number } | null = null;
    let lastTap = 0;

    const apply = (next: typeof now) => {
      now.scale = Math.max(1, Math.min(MAX_SCALE, next.scale));
      now.x = clamp(next.x, (width * (now.scale - 1)) / 2);
      now.y = clamp(next.y, (height * (now.scale - 1)) / 2);
      scale.setValue(now.scale);
      x.setValue(now.x);
      y.setValue(now.y);
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        start = { ...now };
        pinch = null;
      },
      onPanResponderMove: (event, gesture) => {
        const [a, b] = event.nativeEvent.touches;
        if (a && b) {
          const distance = Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
          pinch ??= { distance, scale: now.scale };
          apply({ ...now, scale: (pinch.scale * distance) / pinch.distance });
          start = { ...now, x: now.x - gesture.dx, y: now.y - gesture.dy };
        } else {
          if (pinch) {
            // Se ha levantado un dedo: se sigue moviendo desde donde estaba, sin saltos
            pinch = null;
            start = { ...now, x: now.x - gesture.dx, y: now.y - gesture.dy };
          }
          apply({ scale: now.scale, x: start.x + gesture.dx, y: start.y + gesture.dy });
        }
      },
      onPanResponderRelease: (_, gesture) => {
        if (Math.abs(gesture.dx) > 8 || Math.abs(gesture.dy) > 8) return;
        const time = Date.now();
        if (time - lastTap < 300) {
          apply({ scale: now.scale > 1 ? 1 : DOUBLE_TAP_SCALE, x: 0, y: 0 });
          lastTap = 0;
        } else {
          lastTap = time;
        }
      },
    });
  }, [width, height, scale, x, y]);

  return (
    <View style={StyleSheet.absoluteFill} {...responder.panHandlers}>
      <Animated.Image
        source={source}
        resizeMode="contain"
        accessibilityLabel="Imagen ampliada"
        style={{ width, height, transform: [{ translateX: x }, { translateY: y }, { scale }] }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#000000' },
  close: { position: 'absolute', alignSelf: 'center' },
});
