import { ALERT_WINDOW_MIN, INSTANCES_AHEAD } from './config';
import { DAY_MS, isoWeekday, startOfDay } from './dates';
import { S } from './strings';
import type { Appointment, RegularAlarm } from './types';

/** ترتيب عرض الأيام: السبت الأول. القيمة = رقم اليوم بنظام ISO. */
export const DAY_OPTIONS: { iso: number; label: string }[] = [
  { iso: 6, label: 'سبت' },
  { iso: 7, label: 'أحد' },
  { iso: 1, label: 'إثنين' },
  { iso: 2, label: 'ثلاثاء' },
  { iso: 3, label: 'أربعاء' },
  { iso: 4, label: 'خميس' },
  { iso: 5, label: 'جمعة' },
];

export const instanceId = (a: RegularAlarm, at: number) => `${a.id}@${at}`;

/** أول وقت بعد `from` (بفارق 3 ثواني على الأقل) عند الساعة والدقيقة دول. */
export function nextOccurrence(hour: number, minute: number, from: number): number {
  for (let d = 0; d <= 1; d++) {
    const day = new Date(startOfDay(from));
    day.setDate(day.getDate() + d);
    day.setHours(hour, minute, 0, 0);
    if (day.getTime() > from + 3000) return day.getTime();
  }
  return from + DAY_MS;
}

/** الرنات الجاية للمنبه (بحد أقصى `count`). */
export function occurrences(a: RegularAlarm, from: number, count: number): number[] {
  if (a.days.length === 0) return a.onceAt && a.onceAt > from + 3000 ? [a.onceAt] : [];
  const out: number[] = [];
  for (let d = 0; d <= 14 && out.length < count; d++) {
    const day = new Date(startOfDay(from));
    day.setDate(day.getDate() + d);
    if (!a.days.includes(isoWeekday(day))) continue;
    day.setHours(a.hour, a.minute, 0, 0);
    if (day.getTime() > from + 3000) out.push(day.getTime());
  }
  return out;
}

export function describeDays(days: number[]): string {
  if (days.length === 0) return S.once;
  if (days.length === 7) return S.everyDay;
  return DAY_OPTIONS.filter((d) => days.includes(d.iso)).map((d) => d.label).join(' ');
}

/**
 * بيولّد/بيحدّث نسخ المواعيد من المنبهات العادية اللي ليها أسئلة تأكيد.
 * مواعيد المستخدم العادية بتفضل زي ما هي.
 */
export function syncInstances(
  appts: Appointment[],
  alarms: RegularAlarm[],
  now: number,
): { list: Appointment[]; changed: boolean } {
  const byId = new Map(appts.map((a) => [a.id, a]));
  const wanted = new Map<string, Appointment>();
  for (const al of alarms) {
    if (!al.enabled || !al.gated) continue;
    for (const at of occurrences(al, now, INSTANCES_AHEAD)) {
      const id = instanceId(al, at);
      wanted.set(id, {
        id,
        title: al.label || S.defaultAlarmTitle,
        description: al.description,
        at,
        leadMin: 0,
        challenges: al.challenges,
        tone: al.tone,
        doneAt: byId.get(id)?.doneAt ?? null,
        alarmId: al.id,
      });
    }
  }
  const keepPastMs = 2 * DAY_MS;
  const kept = appts.filter((a) => {
    if (!a.alarmId) return true;
    if (a.at <= now + 3000) return now - a.at < keepPastMs; // بترنّ دلوقتي أو فاتت
    return wanted.has(a.id);
  });
  const keptIds = new Set(kept.map((a) => a.id));
  // الرنات الجاية بتتحدّث بآخر بيانات المنبه
  const refreshed = kept.map((a) => (a.alarmId && a.at > now + 3000 ? wanted.get(a.id) ?? a : a));
  const added = [...wanted.values()].filter((w) => !keptIds.has(w.id));
  const list = [...refreshed, ...added];
  const changed = JSON.stringify(list) !== JSON.stringify(appts);
  return { list: changed ? list : appts, changed };
}

/** منبه لمرة واحدة عدّى وقته: يتقفل. بيرجع null لو مفيش تغيير. */
export function expireOnce(alarms: RegularAlarm[], now: number): RegularAlarm[] | null {
  let touched = false;
  const next = alarms.map((a) => {
    if (a.days.length === 0 && a.enabled && a.onceAt && now > a.onceAt + ALERT_WINDOW_MIN * 60000) {
      touched = true;
      return { ...a, enabled: false, onceAt: null };
    }
    return a;
  });
  return touched ? next : null;
}
