import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useColors } from '../theme';

/** خلفية حسب الثيم. الزجاج بيكسر الألوان دي. */
export function Background() {
  const c = useColors();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={c.gradient as [string, string, ...string[]]}
        locations={c.locations as [number, number, ...number[]]}
        start={c.start}
        end={c.end}
        style={StyleSheet.absoluteFill}
      />
      {c.blobs.map((b, i) => (
        <View
          key={i}
          style={[styles.blob, b.style as ViewStyle, { backgroundColor: b.color, opacity: b.opacity }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  blob: { position: 'absolute', borderRadius: 999 },
});
