import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ALERT_WINDOW_MIN } from '../config';
import { formatTime } from '../dates';
import { S } from '../strings';
import { useColors } from '../theme';
import type { Appointment } from '../types';
import { Glass } from './Glass';

interface Props {
  appt: Appointment;
  now: number;
  showDay?: boolean;
  onPress: () => void;
}

export function AppointmentRow({ appt, now, showDay, onPress }: Props) {
  const c = useColors();
  const s = useMemo(() => StyleSheet.create({
    row: { borderRadius: 26, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 },
    time: { minWidth: 74, fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'], writingDirection: 'ltr' },
    body: { flex: 1, gap: 3 },
    title: { fontSize: 17, fontWeight: '700' },
    desc: { fontSize: 13 },
    badge: { fontSize: 14, fontWeight: '800' },
  }), []);
  const missed = !appt.doneAt && now >= appt.at + ALERT_WINDOW_MIN * 60000;
  const kinds = appt.challenges.map((k) => S.kinds[k]).join('، ');
  const d = new Date(appt.at);
  return (
    <Pressable onPress={onPress}>
      <Glass interactive style={[s.row, appt.doneAt ? { opacity: 0.6 } : null]}>
        <View>
          <Text style={[s.time, { color: c.accent }]}>{formatTime(appt.at)}</Text>
          {showDay ? <Text style={{ color: c.textFaint, fontSize: 12 }}>{`${d.getDate()} ${S.months[d.getMonth()]}`}</Text> : null}
        </View>
        <View style={s.body}>
          <Text style={[s.title, { color: c.text }]} numberOfLines={2}>{appt.title}</Text>
          {appt.description ? <Text style={[s.desc, { color: c.textDim }]} numberOfLines={2}>{appt.description}</Text> : null}
          <Text style={[s.desc, { color: c.textFaint }]}>{kinds}</Text>
        </View>
        {appt.doneAt ? <Text style={[s.badge, { color: c.ok }]}>{S.done}</Text> : null}
        {missed ? <Text style={[s.badge, { color: c.bad }]}>{S.missed}</Text> : null}
      </Glass>
    </Pressable>
  );
}
