import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ALERT_WINDOW_MIN } from '../config';
import { formatTime } from '../dates';
import { S } from '../strings';
import { colors } from '../theme';
import type { Appointment } from '../types';
import { Glass } from './Glass';

interface Props {
  appt: Appointment;
  now: number;
  onPress: () => void;
}

export function AppointmentRow({ appt, now, onPress }: Props) {
  const missed = !appt.doneAt && now >= appt.at + ALERT_WINDOW_MIN * 60000;
  const detail =
    appt.leadMin > 0
      ? `تذكير قبلها بـ ${appt.leadMin} دقيقة، وسؤال ${S.kinds[appt.challenge]}`
      : `من غير تذكير مسبق، وسؤال ${S.kinds[appt.challenge]}`;
  return (
    <Pressable onPress={onPress}>
      <Glass interactive style={[styles.row, appt.doneAt ? { opacity: 0.6 } : null]}>
        <View style={styles.timeBox}>
          <Text style={styles.time}>{formatTime(appt.at)}</Text>
        </View>
        <View style={styles.body}>
          <Text style={styles.title} numberOfLines={2}>
            {appt.title}
          </Text>
          <Text style={styles.detail}>{detail}</Text>
        </View>
        {appt.doneAt ? <Text style={[styles.badge, { color: colors.ok }]}>{S.done}</Text> : null}
        {missed ? <Text style={[styles.badge, { color: colors.bad }]}>{S.missed}</Text> : null}
      </Glass>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { borderRadius: 26, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 },
  timeBox: { minWidth: 74 },
  time: { color: colors.gold, fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'], writingDirection: 'ltr' },
  body: { flex: 1, gap: 3 },
  title: { color: colors.text, fontSize: 17, fontWeight: '700' },
  detail: { color: colors.textDim, fontSize: 13 },
  badge: { fontSize: 14, fontWeight: '800' },
});
