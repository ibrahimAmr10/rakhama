import { Platform } from 'react-native';
import type {
  AlarmScheduleInput, AlarmWeekday, ScheduledAlarm,
} from 'react-native-alarm-scheduler';
import { MAX_NATIVE_APPTS } from './config';
import { S } from './strings';
import { resolveTone, soundFile } from './toneNames';
import type { Appointment, RegularAlarm, Settings } from './types';

export type NativeStatus = 'authorized' | 'denied' | 'notDetermined' | 'unavailable';

type Mod = typeof import('react-native-alarm-scheduler').default;
let cached: Mod | null | undefined;

/** المكتبة native: مش موجودة في Expo Go، فنحمّلها بحذر. */
function mod(): Mod | null {
  if (Platform.OS !== 'ios') return null;
  if (cached !== undefined) return cached;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cached = require('react-native-alarm-scheduler').default as Mod;
  } catch {
    cached = null;
  }
  return cached;
}

export async function nativeStatus(request = false): Promise<NativeStatus> {
  const m = mod();
  if (!m) return 'unavailable';
  try {
    const r = request ? await m.requestPermissionsAsync() : await m.getPermissionsAsync();
    if (r.status === 'authorized' || r.status === 'denied' || r.status === 'notDetermined') return r.status;
    return 'unavailable';
  } catch {
    return 'unavailable';
  }
}

interface Want {
  key: string;
  sig: string;
  input: AlarmScheduleInput;
}

const apptKey = (id: string) => `appt:${id}`;
const regKey = (id: string) => `reg:${id}`;

function keyOf(e: ScheduledAlarm): string | null {
  const k = e.metadata?.key;
  return typeof k === 'string' ? k : null;
}

/**
 * بيزامن منبهات النظام (AlarmKit) مع المواعيد والمنبهات العادية.
 * - الموعد: منبه لمرة واحدة بدون زرار إيقاف، بيفتح التطبيق، وبيتعاد لو اتوقف من غير تأكيد.
 * - منبه عادي من غير أسئلة: منبه نظام متكرر بزرار إيقاف عادي.
 * بيرجّع ids المواعيد اللي ليها منبه حقيقي.
 */
export async function syncNative(
  appts: Appointment[],
  alarms: RegularAlarm[],
  settings: Settings,
  now: number,
): Promise<Set<string>> {
  const m = mod();
  const have = new Set<string>();
  const nativeIds = new Set<string>();
  if (!m || !settings.nativeAlarm) {
    await cancelAllOurs();
    return nativeIds;
  }
  try {
    if ((await m.getPermissionsAsync()).status !== 'authorized') return nativeIds;

    const wanted = new Map<string, Want>();
    const upcoming = appts
      .filter((a) => !a.doneAt && a.at > now + 3000)
      .sort((a, b) => a.at - b.at)
      .slice(0, MAX_NATIVE_APPTS);
    for (const a of upcoming) {
      const sound = soundFile(resolveTone(a.tone, settings), settings.toneLevel);
      const key = apptKey(a.id);
      const sig = `${a.at}|${a.title}|${a.description}|${sound}`;
      const d = new Date(a.at);
      wanted.set(key, {
        key,
        sig,
        input: {
          hour: d.getHours(),
          minute: d.getMinutes(),
          timestamp: a.at,
          title: a.title,
          ios: {
            metadata: { key, sig },
            alertTitle: a.title,
            alertActionMode: 'openAppOnly',
            secondaryButtonTitle: S.alarmOpenButton,
            secondaryButtonBehavior: 'openApp',
            stopIntentBehavior: 'rescheduleImmediate',
            soundName: sound,
          },
        },
      });
    }
    for (const al of alarms) {
      if (!al.enabled || al.gated) continue;
      const sound = soundFile(resolveTone(al.tone, settings), settings.toneLevel);
      const key = regKey(al.id);
      const sig = `${al.hour}:${al.minute}|${al.days.join('')}|${al.label}|${sound}|${al.onceAt ?? ''}`;
      const once = al.days.length === 0;
      if (once && (!al.onceAt || al.onceAt <= now + 3000)) continue;
      wanted.set(key, {
        key,
        sig,
        input: {
          hour: al.hour,
          minute: al.minute,
          title: al.label || S.defaultAlarmTitle,
          ...(once ? { timestamp: al.onceAt as number } : { weekdays: al.days as AlarmWeekday[] }),
          ios: {
            metadata: { key, sig },
            alertTitle: al.label || S.defaultAlarmTitle,
            alertActionMode: 'default',
            stopIntentBehavior: 'recordOnly',
            soundName: sound,
          },
        },
      });
    }

    // مواعيد بترنّ دلوقتي أو لسه ماتأكدتش: منلمسهاش
    const keep = new Set<string>();
    for (const a of appts) if (!a.doneAt && a.at <= now + 3000) keep.add(apptKey(a.id));

    const existing = await m.getScheduledAlarmsAsync();
    for (const e of existing) {
      const key = keyOf(e);
      if (!key) continue;
      const w = wanted.get(key);
      if ((w && e.metadata?.sig === w.sig) || keep.has(key)) {
        have.add(key);
        continue;
      }
      await m.cancelAlarmAsync(e.id).catch(() => false);
    }
    for (const w of wanted.values()) {
      if (have.has(w.key)) continue;
      try {
        await m.scheduleAlarmAsync(w.input);
        have.add(w.key);
      } catch {
        // لو جدولة واحدة فشلت نكمّل الباقي
      }
    }
    for (const a of appts) if (have.has(apptKey(a.id))) nativeIds.add(a.id);
  } catch {
    // أي فشل: نرجع على الإشعارات بس
  }
  return nativeIds;
}

async function cancelAllOurs(): Promise<void> {
  const m = mod();
  if (!m) return;
  try {
    const existing = await m.getScheduledAlarmsAsync();
    for (const e of existing) if (keyOf(e)) await m.cancelAlarmAsync(e.id).catch(() => false);
  } catch {
    // تجاهل
  }
}

async function idsFor(apptId: string): Promise<string[]> {
  const m = mod();
  if (!m) return [];
  const ids = new Set<string>();
  try {
    for (const e of await m.getScheduledAlarmsAsync()) if (keyOf(e) === apptKey(apptId)) ids.add(e.id);
    const ctx = await m.getCurrentAlarmContextAsync();
    if (ctx && ctx.metadata?.key === apptKey(apptId)) ids.add(ctx.id);
  } catch {
    // تجاهل
  }
  return [...ids];
}

/** بيسكّت رنة النظام لثواني وإحنا في شاشة الأسئلة (بتتجدد كل ~20 ثانية). */
export async function holdNative(apptId: string, seconds = 30): Promise<void> {
  const m = mod();
  if (!m) return;
  for (const id of await idsFor(apptId)) await m.holdRingAsync(id, { seconds }).catch(() => undefined);
}

/** بعد التأكيد: ينهي الرنة والنسخ الاحتياطية ويلغي المنبه. */
export async function completeNative(apptId: string): Promise<void> {
  const m = mod();
  if (!m) return;
  for (const id of await idsFor(apptId)) {
    await m.completeNativeAlarmAsync(id).catch(() => undefined);
    await m.cancelNativeAlarmBackupAsync(id).catch(() => false);
    await m.cancelAlarmAsync(id).catch(() => false);
  }
}
