import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../theme';
import { Button } from './ui';

interface HeaderProps {
  backLabel: string;
  onBack: () => void;
  children?: ReactNode;
}

export function Header({ backLabel, onBack, children }: HeaderProps) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bar,
        {
          paddingTop: insets.top + 4,
          paddingLeft: insets.left + 8,
          paddingRight: insets.right + 12,
          backgroundColor: c.window,
          borderBottomColor: c.sep,
        },
      ]}
    >
      <Button kind="plain" icon="left" label={backLabel} onPress={onBack} />
      <View style={styles.right}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  right: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
