import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppointmentRow } from './src/components/AppointmentRow';
import { AppointmentSheet } from './src/components/AppointmentSheet';
import { Background } from './src/components/Background';
import { CalendarGrid, type DayMark } from './src/components/CalendarGrid';
import { ChallengeScreen } from './src/components/ChallengeScreen';
import { Glass, GlassButton } from './src/components/Glass';
import { ALERT_WINDOW_MIN } from './src/config';
import { formatDay, formatSpan, startOfDay } from './src/dates';
import { configureNotifications, ensurePermission, reschedule } from './src/notifications';
import { loadAppointments, saveAppointments } from './src/storage';
import { S } from './src/strings';
import { colors } from './src/theme';
import type { Appointment } from './src/types';

configureNotifications();

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Root />
    </SafeAreaProvider>
  );
}

function Root() {
  const insets = useSafeAreaInsets();
  const [appts, setAppts] = useState<Appointment[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const [selected, setSelected] = useState(() => startOfDay(new Date()));
  const [sheet, setSheet] = useState<{ appt: Appointment | null } | null>(null);
  const [permOk, setPermOk] = useState(true);
  const apptsRef = useRef<Appointment[]>([]);
  apptsRef.current = appts;

  useEffect(() => {
    (async () => {
      setAppts(await loadAppointments());
      setLoaded(true);
      setPermOk(await ensurePermission());
    })();
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // كل تغيير في المواعيد: حفظ وإعادة جدولة
  useEffect(() => {
    if (!loaded) return;
    saveAppointments(appts);
    reschedule(appts);
  }, [appts, loaded]);

  // كل ما التطبيق يرجع للواجهة: تحديث الوقت وإعادة ملء الإشعارات
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      setNow(Date.now());
      reschedule(apptsRef.current);
      ensurePermission().then(setPermOk);
    });
    return () => sub.remove();
  }, []);

  const alerting = useMemo(
    () =>
      appts
        .filter((a) => !a.doneAt && now >= a.at && now < a.at + ALERT_WINDOW_MIN * 60000)
        .sort((a, b) => a.at - b.at)[0] ?? null,
    [appts, now],
  );

  // لو موعد دخل مرحلة الإلحاح، نقفل شاشة الإضافة
  useEffect(() => {
    if (alerting) setSheet(null);
  }, [alerting]);

  const today = startOfDay(now);
  const marks = useMemo(() => {
    const m = new Map<number, DayMark>();
    for (const a of appts) {
      const k = startOfDay(a.at);
      const cur = m.get(k) ?? { total: 0, pending: 0 };
      cur.total += 1;
      if (!a.doneAt) cur.pending += 1;
      m.set(k, cur);
    }
    return m;
  }, [appts]);

  const dayList = useMemo(
    () => appts.filter((a) => startOfDay(a.at) === selected).sort((a, b) => a.at - b.at),
    [appts, selected],
  );

  const next = useMemo(
    () => appts.filter((a) => !a.doneAt && a.at > now).sort((a, b) => a.at - b.at)[0] ?? null,
    [appts, now],
  );

  const shift = useCallback((delta: number) => {
    setCursor((c) => {
      const d = new Date(c.y, c.m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });
  }, []);
  const onPrev = useCallback(() => shift(-1), [shift]);
  const onNext = useCallback(() => shift(1), [shift]);

  const save = (a: Appointment) => {
    setAppts((prev) => (prev.some((p) => p.id === a.id) ? prev.map((p) => (p.id === a.id ? a : p)) : [...prev, a]));
    setSelected(startOfDay(a.at));
    setCursor({ y: new Date(a.at).getFullYear(), m: new Date(a.at).getMonth() });
    setSheet(null);
  };
  const remove = (id: string) => {
    setAppts((prev) => prev.filter((p) => p.id !== id));
    setSheet(null);
  };
  const solve = (id: string) => {
    setAppts((prev) => prev.map((p) => (p.id === id ? { ...p, doneAt: Date.now() } : p)));
  };

  return (
    <View style={styles.root}>
      <Background />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 18, paddingBottom: insets.bottom + 120, paddingHorizontal: 18, gap: 16 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ gap: 4 }}>
          <Text style={styles.title}>{S.appName}</Text>
          <Text style={styles.next}>{next ? `${S.nextIn} ${formatSpan(next.at - now)}` : S.nextNone}</Text>
        </View>

        {!permOk ? (
          <Glass style={styles.warn} tint="rgba(255,123,123,0.35)">
            <Text style={styles.warnText}>{S.permissionOff}</Text>
            <GlassButton label={S.openSettings} onPress={() => Linking.openSettings()} />
          </Glass>
        ) : null}

        <CalendarGrid
          year={cursor.y}
          month={cursor.m}
          selected={selected}
          today={today}
          marks={marks}
          onSelect={setSelected}
          onPrev={onPrev}
          onNext={onNext}
        />

        <Text style={styles.dayTitle}>{formatDay(selected)}</Text>
        {dayList.length === 0 ? (
          <Glass style={styles.empty}>
            <Text style={styles.emptyTitle}>{S.empty}</Text>
            <Text style={styles.emptyHint}>{S.emptyHint}</Text>
          </Glass>
        ) : (
          dayList.map((a) => <AppointmentRow key={a.id} appt={a} now={now} onPress={() => setSheet({ appt: a })} />)
        )}
      </ScrollView>

      <Pressable style={[styles.fab, { bottom: insets.bottom + 24 }]} onPress={() => setSheet({ appt: null })}>
        <Glass interactive tint="rgba(255,210,122,0.6)" style={styles.fabGlass}>
          <Text style={styles.fabText}>+</Text>
        </Glass>
      </Pressable>

      {sheet ? (
        <AppointmentSheet
          key={sheet.appt?.id ?? 'new'}
          initial={sheet.appt}
          day={selected}
          onSave={save}
          onDelete={remove}
          onClose={() => setSheet(null)}
        />
      ) : null}

      {alerting ? <ChallengeScreen key={alerting.id} appt={alerting} now={now} onSolved={() => solve(alerting.id)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.night },
  title: { color: colors.text, fontSize: 38, fontWeight: '900', letterSpacing: -0.5 },
  next: { color: colors.textDim, fontSize: 15 },
  dayTitle: { color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 6 },
  empty: { borderRadius: 26, padding: 20, gap: 4 },
  emptyTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
  emptyHint: { color: colors.textDim, fontSize: 14 },
  warn: { borderRadius: 26, padding: 18, gap: 12 },
  warnText: { color: colors.text, fontSize: 15, fontWeight: '600', lineHeight: 22 },
  fab: { position: 'absolute', right: 22 },
  fabGlass: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  fabText: { color: colors.text, fontSize: 36, fontWeight: '500', marginTop: -3 },
});
