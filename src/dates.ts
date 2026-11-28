import { S } from './strings';

export const DAY_MS = 86_400_000;

export const startOfDay = (ts: number | Date): number => {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/** شبكة الشهر. الأسبوع بيبدأ سبت. null = خانة فاضية. */
export function monthGrid(year: number, month: number): (number | null)[] {
  const first = new Date(year, month, 1).getDay(); // 0=أحد
  const lead = (first + 1) % 7; // السبت = 0
  const count = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= count; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function formatTime(ts: number): string {
  const d = new Date(ts);
  const h = d.getHours();
  const m = d.getMinutes().toString().padStart(2, '0');
  return `${h % 12 || 12}:${m} ${h >= 12 ? 'م' : 'ص'}`;
}

export function formatDay(ts: number): string {
  const d = new Date(ts);
  return `${S.weekdaysLong[d.getDay()]} ${d.getDate()} ${S.months[d.getMonth()]}`;
}

export function formatSpan(ms: number): string {
  const totalMin = Math.max(0, Math.floor(ms / 60000));
  const days = Math.floor(totalMin / 1440);
  const hours = Math.floor((totalMin % 1440) / 60);
  const mins = totalMin % 60;
  const parts: string[] = [];
  if (days) parts.push(`${days} يوم`);
  if (hours) parts.push(`${hours} ساعة`);
  if (mins || parts.length === 0) parts.push(`${mins} دقيقة`);
  return parts.slice(0, 2).join(' و ');
}

/** 1 = إثنين ... 7 = أحد */
export const isoWeekday = (d: Date): number => (d.getDay() === 0 ? 7 : d.getDay());

export function formatClock(hour: number, minute: number): string {
  return `${hour % 12 || 12}:${minute.toString().padStart(2, '0')} ${hour >= 12 ? 'م' : 'ص'}`;
}
