import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { monthGrid, startOfDay } from '../dates';
import { S } from '../strings';
import { colors } from '../theme';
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
  const cells = monthGrid(year, month);
  return (
    <Glass style={styles.card}>
      <View style={styles.header}>
        <Pressable onPress={onPrev} hitSlop={12} style={styles.nav}>
          <Text style={styles.navText}>‹</Text>
        </Pressable>
        <Text style={styles.month}>
          {S.months[month]} {year}
        </Text>
        <Pressable onPress={onNext} hitSlop={12} style={styles.nav}>
          <Text style={styles.navText}>›</Text>
        </Pressable>
      </View>
      <View style={styles.week}>
        {S.weekdays.map((w) => (
          <Text key={w} style={styles.weekday}>
            {w}
          </Text>
        ))}
      </View>
      <View style={styles.grid}>
        {cells.map((day, i) => {
          if (day === null) return <View key={`e${i}`} style={styles.cell} />;
          const ts = startOfDay(new Date(year, month, day));
          const mark = marks.get(ts);
          const isSel = ts === selected;
          const isToday = ts === today;
          return (
            <Pressable key={ts} style={styles.cell} onPress={() => onSelect(ts)}>
              <View
                style={[
                  styles.day,
                  isToday && !isSel && styles.today,
                  isSel && styles.selected,
                ]}
              >
                <Text style={[styles.dayText, isSel && styles.dayTextSel]}>{day}</Text>
              </View>
              <View
                style={[
                  styles.dot,
                  !mark && { opacity: 0 },
                  mark && mark.pending > 0 && { backgroundColor: colors.gold },
                  mark && mark.pending === 0 && { backgroundColor: colors.textFaint },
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

const styles = StyleSheet.create({
  card: { borderRadius: 32, padding: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, direction: 'ltr' },
  nav: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  navText: { color: colors.text, fontSize: 30, lineHeight: 34 },
  month: { color: colors.text, fontSize: 20, fontWeight: '800' },
  week: { flexDirection: 'row', direction: 'ltr', marginBottom: 4 },
  weekday: { flex: 1, textAlign: 'center', color: colors.textFaint, fontSize: 12, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', direction: 'ltr' },
  cell: { width: `${100 / 7}%`, height: 50, alignItems: 'center', justifyContent: 'center' },
  day: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  today: { borderWidth: 1.5, borderColor: colors.gold },
  selected: { backgroundColor: colors.gold },
  dayText: { color: colors.text, fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
  dayTextSel: { color: '#1A1030', fontWeight: '800' },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 1 },
});
