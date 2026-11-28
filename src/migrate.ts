import { ALL_KINDS, type Appointment, type ChallengeKind } from './types';

function kindsFrom(raw: unknown, legacy?: unknown): ChallengeKind[] {
  if (Array.isArray(raw)) {
    const ok = raw.filter((k): k is ChallengeKind => ALL_KINDS.includes(k as ChallengeKind));
    if (ok.length) return ok;
  }
  // نسخة 1 كانت بتخزّن نوع واحد: math | binary | trivia | mix
  if (legacy === 'mix') return ['math', 'binary', 'trivia'];
  if (typeof legacy === 'string' && ALL_KINDS.includes(legacy as ChallengeKind)) return [legacy as ChallengeKind];
  return ['math', 'binary', 'trivia'];
}

/** بيقبل مواعيد النسخة 1 وبيكمّل الحقول الجديدة. */
export function migrateAppointment(r: Record<string, unknown>): Appointment {
  return {
    id: String(r.id),
    title: String(r.title ?? ''),
    description: typeof r.description === 'string' ? r.description : '',
    at: Number(r.at),
    leadMin: Number(r.leadMin ?? 0),
    challenges: kindsFrom(r.challenges, r.challenge),
    tone: typeof r.tone === 'string' ? (r.tone as Appointment['tone']) : 'global',
    doneAt: typeof r.doneAt === 'number' ? r.doneAt : null,
    alarmId: typeof r.alarmId === 'string' ? r.alarmId : undefined,
  };
}

