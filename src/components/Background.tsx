import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../theme';

/** خلفية الفجر: سماء ليلية بتدفى لتحت، وشمس ذهبية نص طالعة. الزجاج بيكسر الضوء ده. */
export function Background() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={[colors.night, colors.indigo, colors.plum, '#C8505A']}
        locations={[0, 0.45, 0.8, 1]}
        start={{ x: 0.25, y: 0 }}
        end={{ x: 0.75, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.blob, { top: -110, right: -100, width: 330, height: 330, backgroundColor: colors.ember, opacity: 0.28 }]} />
      <View style={[styles.blob, { bottom: -230, alignSelf: 'center', width: 460, height: 460, backgroundColor: colors.gold, opacity: 0.8 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  blob: { position: 'absolute', borderRadius: 999 },
});
