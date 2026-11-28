import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { describeDays } from '../alarms';
import { formatClock } from '../dates';
import { S } from '../strings';
import { useColors } from '../theme';
import type { RegularAlarm } from '../types';
import { Glass } from './Glass';

interface Props {
  alarm: RegularAlarm;
  onPress: () => void;
  onToggle: (v: boolean) => void;
}

export function AlarmRow({ alarm, onPress, onToggle }: Props) {
  const c = useColors();
  const s = useMemo(() => StyleSheet.create({
    row: { borderRadius: 28, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14 },
    time: { fontSize: 34, fontWeight: '800', fontVariant: ['tabular-nums'], writingDirection: 'ltr' },
    body: { flex: 1, gap: 3 },
    label: { fontSize: 16, fontWeight: '700' },
    meta: { fontSize: 13 },
  }), []);
  return (
    <Pressable onPress={onPress}>
      <Glass interactive style={[s.row, alarm.enabled ? null : { opacity: 0.55 }]}>
        <Text style={[s.time, { color: alarm.enabled ? c.accent : c.textDim }]}>{formatClock(alarm.hour, alarm.minute)}</Text>
        <View style={s.body}>
          <Text style={[s.label, { color: c.text }]} numberOfLines={1}>{alarm.label || S.defaultAlarmTitle}</Text>
          <Text style={[s.meta, { color: c.textDim }]}>
            {describeDays(alarm.days)}{alarm.gated ? '، بأسئلة' : ''}
          </Text>
          {alarm.description ? <Text style={[s.meta, { color: c.textFaint }]} numberOfLines={2}>{alarm.description}</Text> : null}
        </View>
        <Switch value={alarm.enabled} onValueChange={onToggle} trackColor={{ true: c.accent }} />
      </Glass>
    </Pressable>
  );
}
