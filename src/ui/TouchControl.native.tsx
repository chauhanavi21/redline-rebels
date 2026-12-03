import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { TouchControlProps } from './TouchControl';
import { color } from './theme';

export default function TouchControl({ label, caption, primary, accent, setPressed }: TouchControlProps) {
  const [active, setActive] = useState(false);
  function change(pressed: boolean) {
    setActive(pressed);
    setPressed(pressed);
  }

  return (
    <View
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      onTouchStart={() => change(true)}
      onTouchEnd={() => change(false)}
      onTouchCancel={() => change(false)}
      style={[styles.button, primary && styles.primary, accent && { borderColor: accent }, active && styles.active]}
    >
      <Text style={[styles.caption, caption.length === 1 && styles.arrow]}>{caption}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: { minWidth: 48, height: 48, paddingHorizontal: 5, borderRadius: 6, borderWidth: 1, borderColor: '#e6c9ae80',
    backgroundColor: '#211b24e8', alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: '#a83a2bea' },
  active: { backgroundColor: '#d94530' },
  caption: { color: color.text, fontSize: 10, fontWeight: '700' },
  arrow: { fontSize: 18 },
});
