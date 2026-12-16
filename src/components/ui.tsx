import type { ReactNode } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SYS, useColors } from '../theme';
import { Icon, type IconName } from './Icon';

interface TxtProps extends TextProps {
  size?: number;
  weight?: TextStyle['fontWeight'];
  color?: string;
}

/** Texto con el color del tema. */
export function Txt({ size = 15, weight, color, style, ...rest }: TxtProps) {
  const c = useColors();
  return <Text {...rest} style={[{ color: color ?? c.label, fontSize: size, fontWeight: weight }, style]} />;
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  kind?: 'normal' | 'primary' | 'danger' | 'plain';
  icon?: IconName;
  iconRight?: IconName;
  iconFilled?: boolean;
  iconColor?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function Button({
  label,
  onPress,
  kind = 'normal',
  icon,
  iconRight,
  iconFilled,
  iconColor,
  disabled,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const c = useColors();
  const solid = kind === 'primary' || kind === 'danger';
  const color = solid ? '#ffffff' : kind === 'plain' ? c.label2 : c.label;
  const background = { primary: c.accent, danger: SYS.bad, normal: c.control, plain: 'transparent' }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: background, borderColor: kind === 'normal' ? c.edge : 'transparent' },
        kind === 'plain' && { paddingHorizontal: 8 },
        kind === 'plain' && pressed && { backgroundColor: c.fillPressed },
        kind !== 'plain' && pressed && { opacity: 0.75 },
        disabled && { opacity: 0.4 },
        style,
      ]}
    >
      {icon && <Icon name={icon} size={17} color={iconColor ?? color} filled={iconFilled} />}
      <Txt size={14} weight="500" color={color} numberOfLines={1} style={{ flexShrink: 1 }}>
        {label}
      </Txt>
      {iconRight && <Icon name={iconRight} size={17} color={color} />}
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.sep }, style]}>{children}</View>
  );
}

/** Icono cuadrado de color. */
export function Tile({ name, color, size = 36 }: { name: IconName; color: string; size?: number }) {
  return (
    <View style={[styles.center, { width: size, height: size, borderRadius: size * 0.24, backgroundColor: color }]}>
      <Icon name={name} size={size * 0.55} color="#ffffff" />
    </View>
  );
}

/** Grupo de filas separadas por líneas, como en los Ajustes del sistema. */
export function Group({ children }: { children: ReactNode[] }) {
  const c = useColors();
  return (
    <View style={[styles.group, { backgroundColor: c.fill }]}>
      {children.map((child, i) => (
        <View key={i} style={i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.edge }}>
          {child}
        </View>
      ))}
    </View>
  );
}

interface SheetProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** Panel en la parte de abajo. Se cierra con Atrás o tocando fuera. */
export function Sheet({ open, onClose, children }: SheetProps) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={onClose}
    >
      <View style={styles.sheetArea}>
        <Pressable
          accessibilityLabel="Cerrar"
          accessibilityRole="button"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            styles.sheet,
            { backgroundColor: c.card, borderColor: c.edge, maxHeight: height - insets.top - 24 },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: c.edge }]} />
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 20 }}
          >
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  card: { borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  group: { borderRadius: 12, overflow: 'hidden' },
  sheetArea: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    width: '100%',
    maxWidth: 520,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
  },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginTop: 8 },
});
