import React from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { colors } from '../theme';

// الشرط الأول: التطبيق متبني بـ SDK بيدعم Liquid Glass. التاني: الـ API موجود فعلًا على الجهاز.
const HAS_GLASS = isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

interface GlassProps {
  style?: StyleProp<ViewStyle>;
  tint?: string;
  interactive?: boolean;
  children?: React.ReactNode;
}

export function Glass({ style, tint, interactive, children }: GlassProps) {
  if (HAS_GLASS) {
    return (
      <GlassView glassEffectStyle="regular" isInteractive={interactive} tintColor={tint} style={style}>
        {children}
      </GlassView>
    );
  }
  return <View style={[styles.fallback, tint ? { backgroundColor: tint } : null, style]}>{children}</View>;
}

interface GlassButtonProps {
  label: string;
  onPress: () => void;
  tint?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function GlassButton({ label, onPress, tint, disabled, style }: GlassButtonProps) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[{ opacity: disabled ? 0.45 : 1 }, style]}>
      <Glass interactive tint={tint} style={styles.button}>
        <Text style={styles.buttonText}>{label}</Text>
      </Glass>
    </Pressable>
  );
}

interface ChipProps {
  label: string;
  active: boolean;
  onPress: () => void;
}

export function Chip({ label, active, onPress }: ChipProps) {
  return (
    <Pressable onPress={onPress}>
      <Glass interactive tint={active ? 'rgba(255,210,122,0.55)' : undefined} style={styles.chip}>
        <Text style={[styles.chipText, active && { color: '#1A1030', fontWeight: '800' }]}>{label}</Text>
      </Glass>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fallback: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  button: {
    minHeight: 52,
    borderRadius: 26,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: colors.text, fontSize: 17, fontWeight: '700' },
  chip: { minHeight: 40, borderRadius: 20, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  chipText: { color: colors.text, fontSize: 15, fontWeight: '600' },
});
