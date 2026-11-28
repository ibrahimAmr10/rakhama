import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AlarmRow } from './components/AlarmRow';
import { AppointmentRow } from './components/AppointmentRow';
import { CalendarGrid, type DayMark } from './components/CalendarGrid';
import { Glass } from './components/Glass';
import { formatDay, startOfDay } from './dates';
import { S } from './strings';
import { useColors } from './theme';
import type { Appointment, RegularAlarm } from './types';

export function ScreenHeader({ title, subtitle, onSettings }: { title: string; subtitle?: string; onSettings: () => void }) {
  const c = useColors();
  const s = useMemo(() => StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 14, direction: 'ltr' },
    gear: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
    titleBox: { flex: 1, gap: 2 },
    title: { fontSize: 36, fontWeight: '900', letterSpacing: -0.5 },
  }), []);
  return (
    <View style={s.row}>
      <Pressable onPress={onSettings} hitSlop={8}>
        <Glass interactive style={s.gear}><Text style={{ fontSize: 22, color: c.text }}>⚙︎</Text></Glass>
      </Pressable>
      <View style={s.titleBox}>
        <Text style={[s.title, { color: c.text }]}>{title}</Text>
        {subtitle ? <Text style={{ color: c.textDim, fontSize: 15 }}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

function Empty({ title, hint }: { title: string; hint: string }) {
  const c = useColors();
  return (
    <Glass style={{ borderRadius: 26, padding: 20, gap: 4 }}>
      <Text style={{ color: c.text, fontSize: 17, fontWeight: '700' }}>{title}</Text>
      <Text style={{ color: c.textDim, fontSize: 14 }}>{hint}</Text>
    </Glass>
  );
}

export function AlarmsScreen({ alarms, onEdit, onToggle }: {
  alarms: RegularAlarm[];
  onEdit: (a: RegularAlarm) => void;
  onToggle: (a: RegularAlarm, v: boolean) => void;
}) {
  const sorted = useMemo(() => [...alarms].sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute)), [alarms]);
  return (
    <View style={{ gap: 14 }}>
      {sorted.length === 0 ? <Empty title={S.alarmsEmpty} hint={S.alarmsEmptyHint} /> : null}
      {sorted.map((a) => <AlarmRow key={a.id} alarm={a} onPress={() => onEdit(a)} onToggle={(v) => onToggle(a, v)} />)}
    </View>
  );
}

interface CalendarScreenProps {
  year: number;
  month: number;
  selected: number;
  today: number;
  now: number;
  marks: Map<number, DayMark>;
  list: Appointment[];
  onSelect: (d: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onEdit: (a: Appointment) => void;
}

export function CalendarScreen(p: CalendarScreenProps) {
  const c = useColors();
  return (
    <View style={{ gap: 16 }}>
      <CalendarGrid year={p.year} month={p.month} selected={p.selected} today={p.today} marks={p.marks} onSelect={p.onSelect} onPrev={p.onPrev} onNext={p.onNext} />
      <Text style={{ color: c.text, fontSize: 20, fontWeight: '800', marginTop: 6 }}>{formatDay(p.selected)}</Text>
      {p.list.length === 0 ? <Empty title={S.empty} hint={S.emptyHint} /> : null}
      {p.list.map((a) => <AppointmentRow key={a.id} appt={a} now={p.now} onPress={() => p.onEdit(a)} />)}
    </View>
  );
}

export function AllScreen({ appts, now, onEdit }: { appts: Appointment[]; now: number; onEdit: (a: Appointment) => void }) {
  const c = useColors();
  const { upcoming, past } = useMemo(() => {
    const sorted = [...appts].sort((a, b) => a.at - b.at);
    const startToday = startOfDay(now);
    return {
      upcoming: sorted.filter((a) => !a.doneAt && a.at >= startToday),
      past: sorted.filter((a) => a.doneAt || a.at < startToday).reverse(),
    };
  }, [appts, now]);
  const head = (t: string) => <Text style={{ color: c.text, fontSize: 20, fontWeight: '800', marginTop: 8 }}>{t}</Text>;
  return (
    <View style={{ gap: 14 }}>
      {appts.length === 0 ? <Empty title={S.allEmpty} hint={S.emptyHint} /> : null}
      {upcoming.length ? head(S.upcoming) : null}
      {upcoming.map((a) => <AppointmentRow key={a.id} appt={a} now={now} showDay onPress={() => onEdit(a)} />)}
      {past.length ? head(S.past) : null}
      {past.map((a) => <AppointmentRow key={a.id} appt={a} now={now} showDay onPress={() => onEdit(a)} />)}
    </View>
  );
}
