import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Linking, ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { expireOnce, nextOccurrence, syncInstances } from './src/alarms';
import { AlarmSheet } from './src/components/AlarmSheet';
import { AppointmentSheet } from './src/components/AppointmentSheet';
import { Background } from './src/components/Background';
import type { DayMark } from './src/components/CalendarGrid';
import { ChallengeScreen } from './src/components/ChallengeScreen';
import { Glass, GlassButton } from './src/components/Glass';
import { SettingsSheet } from './src/components/SettingsSheet';
import { TabBar, type TabId } from './src/components/TabBar';
import { ALERT_WINDOW_MIN } from './src/config';
import { formatSpan, startOfDay } from './src/dates';
import { completeNative, nativeStatus, syncNative, type NativeStatus } from './src/nativeAlarm';
import { configureNotifications, ensurePermission, reschedule } from './src/notifications';
import { AllScreen, AlarmsScreen, CalendarScreen, ScreenHeader } from './src/screens';
import { loadAlarms, loadAppointments, loadSettings, saveAlarms, saveAppointments, saveSettings } from './src/storage';
import { S } from './src/strings';
import { ThemeProvider, buildColors } from './src/theme';
import { resolveTone, soundFile } from './src/toneNames';
import { DEFAULT_SETTINGS, type Appointment, type RegularAlarm, type Settings } from './src/types';

configureNotifications();

type Sheet =
  | { type: 'appt'; appt: Appointment | null }
  | { type: 'alarm'; alarm: RegularAlarm | null }
  | { type: 'settings' }
  | null;

export default function App() {
  return (
    <SafeAreaProvider>
      <Root />
    </SafeAreaProvider>
  );
}

function Root() {
  const insets = useSafeAreaInsets();
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [appts, setAppts] = useState<Appointment[]>([]);
  const [alarms, setAlarms] = useState<RegularAlarm[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [tab, setTab] = useState<TabId>('calendar');
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const [selected, setSelected] = useState(() => startOfDay(new Date()));
  const [sheet, setSheet] = useState<Sheet>(null);
  const [permOk, setPermOk] = useState(true);
  const [nativeSt, setNativeSt] = useState<NativeStatus>('unavailable');

  const colors = useMemo(() => buildColors(settings.theme, settings.accent), [settings.theme, settings.accent]);
  const latest = useRef({ appts, alarms, settings });
  latest.current = { appts, alarms, settings };

  // تحميل كل حاجة مرة واحدة
  useEffect(() => {
    (async () => {
      const [a, al, s] = await Promise.all([loadAppointments(), loadAlarms(), loadSettings()]);
      setSettings(s);
      setAlarms(al);
      setAppts(a);
      setLoaded(true);
      setPermOk(await ensurePermission());
      setNativeSt(await nativeStatus(s.nativeAlarm));
    })();
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // توليد رنات المنبهات العادية اللي بأسئلة، وقفل المنبهات لمرة واحدة اللي عدّت
  const minuteKey = Math.floor(now / 60000);
  useEffect(() => {
    if (!loaded) return;
    const exp = expireOnce(alarms, Date.now());
    if (exp) {
      setAlarms(exp);
      return;
    }
    const r = syncInstances(appts, alarms, Date.now());
    if (r.changed) setAppts(r.list);
  }, [loaded, alarms, appts, minuteKey]);

  useEffect(() => { if (loaded) saveAppointments(appts); }, [appts, loaded]);
  useEffect(() => { if (loaded) saveAlarms(alarms); }, [alarms, loaded]);
  useEffect(() => { if (loaded) saveSettings(settings); }, [settings, loaded]);

  // مزامنة منبهات النظام والإشعارات. بتتنفذ ورا بعض.
  const syncChain = useRef<Promise<void>>(Promise.resolve());
  const runSync = useCallback(() => {
    syncChain.current = syncChain.current
      .then(async () => {
        const { appts: a, alarms: al, settings: s } = latest.current;
        const nativeIds = await syncNative(a, al, s, Date.now());
        await reschedule(a, {
          nativeIds,
          soundFor: (x) => soundFile(resolveTone(x.tone, s), s.toneLevel),
        });
        setNativeSt(await nativeStatus(false));
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (loaded) runSync();
  }, [appts, alarms, settings.nativeAlarm, settings.globalTone, settings.toneLevel, loaded, runSync]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      setNow(Date.now());
      runSync();
      ensurePermission().then(setPermOk);
    });
    return () => sub.remove();
  }, [runSync]);

  const alerting = useMemo(
    () =>
      appts
        .filter((a) => !a.doneAt && now >= a.at && now < a.at + ALERT_WINDOW_MIN * 60000)
        .sort((a, b) => a.at - b.at)[0] ?? null,
    [appts, now],
  );

  useEffect(() => {
    if (alerting) setSheet(null);
  }, [alerting]);

  const userAppts = useMemo(() => appts.filter((a) => !a.alarmId), [appts]);
  const today = startOfDay(now);
  const marks = useMemo(() => {
    const m = new Map<number, DayMark>();
    for (const a of userAppts) {
      const k = startOfDay(a.at);
      const cur = m.get(k) ?? { total: 0, pending: 0 };
      cur.total += 1;
      if (!a.doneAt) cur.pending += 1;
      m.set(k, cur);
    }
    return m;
  }, [userAppts]);
  const dayList = useMemo(
    () => userAppts.filter((a) => startOfDay(a.at) === selected).sort((a, b) => a.at - b.at),
    [userAppts, selected],
  );
  const next = useMemo(
    () => appts.filter((a) => !a.doneAt && a.at > now).sort((a, b) => a.at - b.at)[0] ?? null,
    [appts, now],
  );
  const subtitle = next ? `${S.nextIn} ${formatSpan(next.at - now)}` : S.nextNone;

  const shift = useCallback((delta: number) => {
    setCursor((c) => {
      const d = new Date(c.y, c.m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });
  }, []);
  const onPrev = useCallback(() => shift(-1), [shift]);
  const onNext = useCallback(() => shift(1), [shift]);

  const saveAppt = (a: Appointment) => {
    setAppts((prev) => (prev.some((p) => p.id === a.id) ? prev.map((p) => (p.id === a.id ? a : p)) : [...prev, a]));
    setSelected(startOfDay(a.at));
    setCursor({ y: new Date(a.at).getFullYear(), m: new Date(a.at).getMonth() });
    setSheet(null);
  };
  const removeAppt = (id: string) => {
    setAppts((prev) => prev.filter((p) => p.id !== id));
    setSheet(null);
  };
  const saveAlarm = (a: RegularAlarm) => {
    setAlarms((prev) => (prev.some((p) => p.id === a.id) ? prev.map((p) => (p.id === a.id ? a : p)) : [...prev, a]));
    setSheet(null);
  };
  const removeAlarm = (id: string) => {
    setAlarms((prev) => prev.filter((p) => p.id !== id));
    setSheet(null);
  };
  const toggleAlarm = (a: RegularAlarm, enabled: boolean) => {
    setAlarms((prev) =>
      prev.map((p) =>
        p.id !== a.id
          ? p
          : {
              ...p,
              enabled,
              onceAt: p.days.length === 0 ? (enabled ? nextOccurrence(p.hour, p.minute, Date.now()) : null) : null,
            },
      ),
    );
  };

  const solve = async (id: string) => {
    await completeNative(id);
    const appt = latest.current.appts.find((p) => p.id === id);
    setAppts((prev) => prev.map((p) => (p.id === id ? { ...p, doneAt: Date.now() } : p)));
    if (appt?.alarmId) {
      setAlarms((prev) =>
        prev.map((al) => (al.id === appt.alarmId && al.days.length === 0 ? { ...al, enabled: false, onceAt: null } : al)),
      );
    }
  };

  const addTest = () => {
    const a: Appointment = {
      id: `test${Date.now().toString(36)}`,
      title: S.testTitle,
      description: '',
      at: Date.now() + 30_000,
      leadMin: 0,
      challenges: settings.defaultChallenges,
      tone: 'global',
      doneAt: null,
    };
    setAppts((prev) => [...prev, a]);
    setSheet(null);
  };

  const requestNative = async () => {
    setNativeSt(await nativeStatus(true));
    runSync();
  };

  const fabPress = () =>
    setSheet(tab === 'alarms' ? { type: 'alarm', alarm: null } : { type: 'appt', appt: null });

  const title = tab === 'alarms' ? S.tabs.alarms : tab === 'all' ? S.tabs.all : S.appName;

  return (
    <ThemeProvider theme={settings.theme} accent={settings.accent}>
      <StatusBar style={colors.isDark ? 'light' : 'dark'} />
      <View style={[styles.root, { backgroundColor: colors.gradient[0] }]}>
        <Background />
        <ScrollView
          contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: insets.bottom + 190, paddingHorizontal: 18, gap: 18 }}
          showsVerticalScrollIndicator={false}
        >
          <ScreenHeader title={title} subtitle={subtitle} onSettings={() => setSheet({ type: 'settings' })} />

          {!permOk ? (
            <Glass style={styles.warn} tint="rgba(255,123,123,0.35)">
              <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600', lineHeight: 22 }}>{S.permissionOff}</Text>
              <GlassButton label={S.openSettings} onPress={() => Linking.openSettings()} />
            </Glass>
          ) : null}

          {tab === 'alarms' ? (
            <AlarmsScreen alarms={alarms} onEdit={(a) => setSheet({ type: 'alarm', alarm: a })} onToggle={toggleAlarm} />
          ) : null}
          {tab === 'calendar' ? (
            <CalendarScreen
              year={cursor.y} month={cursor.m} selected={selected} today={today} now={now}
              marks={marks} list={dayList} onSelect={setSelected} onPrev={onPrev} onNext={onNext}
              onEdit={(a) => setSheet({ type: 'appt', appt: a })}
            />
          ) : null}
          {tab === 'all' ? <AllScreen appts={userAppts} now={now} onEdit={(a) => setSheet({ type: 'appt', appt: a })} /> : null}
        </ScrollView>

        <TabBar tab={tab} onChange={setTab} />
        <Pressable style={[styles.fab, { bottom: insets.bottom + 92 }]} onPress={fabPress}>
          <Glass interactive tint={colors.accentTint} style={styles.fabGlass}>
            <Text style={[styles.fabText, { color: colors.text }]}>+</Text>
          </Glass>
        </Pressable>

        {sheet?.type === 'appt' ? (
          <AppointmentSheet
            key={sheet.appt?.id ?? 'new-appt'}
            initial={sheet.appt}
            day={selected}
            settings={settings}
            onSave={saveAppt}
            onDelete={removeAppt}
            onClose={() => setSheet(null)}
          />
        ) : null}
        {sheet?.type === 'alarm' ? (
          <AlarmSheet
            key={sheet.alarm?.id ?? 'new-alarm'}
            initial={sheet.alarm}
            settings={settings}
            onSave={saveAlarm}
            onDelete={removeAlarm}
            onClose={() => setSheet(null)}
          />
        ) : null}
        {sheet?.type === 'settings' ? (
          <SettingsSheet
            settings={settings}
            nativeStatus={nativeSt}
            onChange={(patch) => setSettings((s) => ({ ...s, ...patch }))}
            onRequestNative={requestNative}
            onTest={addTest}
            onClose={() => setSheet(null)}
          />
        ) : null}

        {alerting ? (
          <ChallengeScreen key={alerting.id} appt={alerting} now={now} settings={settings} onSolved={() => solve(alerting.id)} />
        ) : null}
      </View>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  warn: { borderRadius: 26, padding: 18, gap: 12 },
  fab: { position: 'absolute', right: 22 },
  fabGlass: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  fabText: { fontSize: 36, fontWeight: '500', marginTop: -3 },
});
