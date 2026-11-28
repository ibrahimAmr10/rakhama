import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { monthGrid, startOfDay } from '../dates';
import { S } from '../strings';
import { useColors } from '../theme';
import { Glass } from './Glass';

export interface DayMark {
  total: number;
  pending: number;
}

interface Props {
  year: number;
  month: number;
  selected: number;
  today: number;
  marks: Map<number, DayMark>;
  onSelect: (dayStart: number) => void;
  onPrev: () => void;
  onNext: () => void;
}

function CalendarGridBase({ year, month, selected, today, marks, onSelect, onPrev, onNext }: Props) {
  const c = useColors();
  const s = useMemo(() => StyleSheet.create({
    card: { borderRadius: 32, padding: 16 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, direction: 'ltr' },
    nav: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    navText: { fontSize: 30, lineHeight: 34 },
    month: { fontSize: 20, fontWeight: '800' },
    week: { flexDirection: 'row', direction: 'ltr', marginBottom: 4 },
    weekday: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '600' },
    grid: { flexDirection: 'row', flexWrap: 'wrap', direction: 'ltr' },
    cell: { width: `${100 / 7}%`, height: 50, alignItems: 'center', justifyContent: 'center' },
    day: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    dayText: { fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
    dot: { width: 5, height: 5, borderRadius: 3, marginTop: 1 },
  }), []);
  const cells = monthGrid(year, month);
  return (
    <Glass style={s.card}>
      <View style={s.header}>
        <Pressable onPress={onPrev} hitSlop={12} style={s.nav}><Text style={[s.navText, { color: c.text }]}>‹</Text></Pressable>
        <Text style={[s.month, { color: c.text }]}>{S.months[month]} {year}</Text>
        <Pressable onPress={onNext} hitSlop={12} style={s.nav}><Text style={[s.navText, { color: c.text }]}>›</Text></Pressable>
      </View>
      <View style={s.week}>
        {S.weekdays.map((w) => <Text key={w} style={[s.weekday, { color: c.textFaint }]}>{w}</Text>)}
      </View>
      <View style={s.grid}>
        {cells.map((day, i) => {
          if (day === null) return <View key={`e${i}`} style={s.cell} />;
          const ts = startOfDay(new Date(year, month, day));
          const mark = marks.get(ts);
          const isSel = ts === selected;
          const isToday = ts === today;
          return (
            <Pressable key={ts} style={s.cell} onPress={() => onSelect(ts)}>
              <View
                style={[
                  s.day,
                  isToday && !isSel && { borderWidth: 1.5, borderColor: c.accent },
                  isSel && { backgroundColor: c.accent },
                ]}
              >
                <Text style={[s.dayText, { color: isSel ? c.onAccent : c.text }, isSel && { fontWeight: '800' }]}>{day}</Text>
              </View>
              <View
                style={[
                  s.dot,
                  { backgroundColor: mark && mark.pending > 0 ? c.accent : c.textFaint },
                  !mark && { opacity: 0 },
                ]}
              />
            </Pressable>
          );
        })}
      </View>
    </Glass>
  );
}

export const CalendarGrid = React.memo(CalendarGridBase);
