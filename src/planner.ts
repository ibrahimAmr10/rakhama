import { MAX_PENDING, NAG_OFFSETS_SEC, NATIVE_QUIET_SEC } from './config';
import type { Appointment } from './types';

export interface Planned {
  id: string;
  at: number;
  kind: 'pre' | 'nag';
  apptId: string;
  title: string;
  body: string;
  /** اسم ملف النغمة في الـ bundle */
  sound: string;
}

export interface PlanOptions {
  max?: number;
  /** مواعيد ليها منبه حقيقي من النظام: إشعارات الإلحاح بتبدأ متأخر شوية */
  nativeIds?: Set<string>;
  soundFor?: (a: Appointment) => string;
}

const MIN_AHEAD_MS = 3000;
/** أقل حصة مضمونة لكل موعد: تذكير + لحظة الموعد. بتتطبّق على أقرب 24 موعد. */
const BASE_SHARE = 2;
const BASE_LIMIT = 24;

function withDesc(text: string, desc: string): string {
  return desc.trim() ? `${text}\n${desc.trim()}` : text;
}

function nagBody(offsetSec: number): string {
  if (offsetSec === 0) return 'الموعد دلوقتي. افتح التطبيق وجاوب عشان التنبيه يقف.';
  if (offsetSec < 300) return 'لسه نايم؟ افتح التطبيق وجاوب.';
  return `فات ${Math.round(offsetSec / 60)} دقيقة على الموعد. التنبيه مش هيقف غير لما تجاوب.`;
}

/**
 * بيوزّع ميزانية الإشعارات المعلّقة على المواعيد الجاية.
 * المرحلة 1: أقرب مواعيد ياخدوا حصة أساسية بترتيب الوقت.
 * المرحلة 2: الباقي بيتوزّع بالأقرب فالأقرب لحد ما يخلص.
 */
export function plan(appts: Appointment[], now: number, opts: PlanOptions = {}): Planned[] {
  const max = opts.max ?? MAX_PENDING;
  const soundFor = opts.soundFor ?? (() => 'default');
  const lastOffsetMs = NAG_OFFSETS_SEC[NAG_OFFSETS_SEC.length - 1] * 1000;
  const live = appts
    .filter((a) => !a.doneAt && a.at + lastOffsetMs > now + MIN_AHEAD_MS)
    .sort((a, b) => a.at - b.at);

  const cands: Planned[][] = live.map((a) => {
    const list: Planned[] = [];
    const sound = soundFor(a);
    const preAt = a.at - a.leadMin * 60000;
    if (a.leadMin > 0 && preAt > now + MIN_AHEAD_MS) {
      list.push({
        id: `${a.id}:pre`,
        at: preAt,
        kind: 'pre',
        apptId: a.id,
        title: a.title,
        body: withDesc(`بعد ${a.leadMin} دقيقة. جهّز نفسك.`, a.description),
        sound,
      });
    }
    const quiet = opts.nativeIds?.has(a.id) ? NATIVE_QUIET_SEC : 0;
    NAG_OFFSETS_SEC.forEach((off, i) => {
      if (off < quiet) return;
      const t = a.at + off * 1000;
      if (t > now + MIN_AHEAD_MS) {
        list.push({
          id: `${a.id}:n${i}`,
          at: t,
          kind: 'nag',
          apptId: a.id,
          title: a.title,
          body: withDesc(nagBody(off), a.description),
          sound,
        });
      }
    });
    return list;
  });

  const taken = cands.map(() => 0);
  let remaining = max;
  for (let i = 0; i < Math.min(cands.length, BASE_LIMIT) && remaining > 0; i++) {
    const n = Math.min(BASE_SHARE, cands[i].length, remaining);
    taken[i] = n;
    remaining -= n;
  }
  for (let i = 0; i < cands.length && remaining > 0; i++) {
    const extra = Math.min(cands[i].length - taken[i], remaining);
    taken[i] += extra;
    remaining -= extra;
  }
  return cands.flatMap((c, i) => c.slice(0, taken[i]));
}
