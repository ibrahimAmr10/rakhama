import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useColors } from '../theme';

// الشرط الأول: التطبيق متبني بـ SDK بيدعم Liquid Glass. التاني: الـ API موجود فعلًا على الجهاز.
export const HAS_GLASS = isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

interface GlassProps {
  style?: StyleProp<ViewStyle>;
  tint?: string;
  interactive?: boolean;
  children?: React.ReactNode;
}

export function Glass({ style, tint, interactive, children }: GlassProps) {
  const c = useColors();
  if (HAS_GLASS) {
    return (
      <GlassView
        glassEffectStyle="regular"
        colorScheme={c.isDark ? 'dark' : 'light'}
        isInteractive={interactive}
        tintColor={tint}
        style={style}
      >
        {children}
      </GlassView>
    );
  }
  return (
    <View
      style={[
        { backgroundColor: tint ?? c.fallbackGlass, borderWidth: StyleSheet.hairlineWidth, borderColor: c.line },
        style,
      ]}
    >
      {children}
    </View>
  );
}

interface GlassButtonProps {
  label: string;
  onPress: () => void;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function GlassButton({ label, onPress, primary, danger, disabled, style }: GlassButtonProps) {
  const c = useColors();
  const s = useMemo(() => makeStyles(), []);
  const tint = primary ? c.accentTint : danger ? 'rgba(255,90,90,0.4)' : undefined;
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[{ opacity: disabled ? 0.4 : 1 }, style]}>
      <Glass interactive tint={tint} style={s.button}>
        <Text style={[s.buttonText, { color: c.text }]}>{label}</Text>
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
  const c = useColors();
  const s = useMemo(() => makeStyles(), []);
  return (
    <Pressable onPress={onPress}>
      <Glass interactive tint={active ? c.accentTint : undefined} style={s.chip}>
        <Text style={[s.chipText, { color: c.text }, active && { fontWeight: '800' }]}>{label}</Text>
      </Glass>
    </Pressable>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    button: { minHeight: 52, borderRadius: 26, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center' },
    buttonText: { fontSize: 17, fontWeight: '700' },
    chip: { minHeight: 40, borderRadius: 20, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
    chipText: { fontSize: 15, fontWeight: '600' },
  });
