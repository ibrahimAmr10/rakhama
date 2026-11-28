import { plan } from '../src/planner';
import { NAG_OFFSETS_SEC, MAX_PENDING, NATIVE_QUIET_SEC, INSTANCES_AHEAD } from '../src/config';
import { makeQuestion, isCorrect, normalizeNumber } from '../src/challenges';
import { expireOnce, nextOccurrence, occurrences, syncInstances } from '../src/alarms';
import { migrateAppointment } from '../src/migrate';
import { ALL_KINDS, type Appointment, type ChallengeKind, type RegularAlarm } from '../src/types';

let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const now = Date.now();
const mk = (id: string, minAhead: number, lead = 15): Appointment => ({
  id, title: id, description: '', at: now + minAhead * 60000, leadMin: lead,
  challenges: ['math'], tone: 'global', doneAt: null,
});

// ---- planner
ok(NAG_OFFSETS_SEC.length === 30, `30 offsets (got ${NAG_OFFSETS_SEC.length})`);
let p = plan([mk('a', 120)], now);
ok(p.length === 31, `single appt full plan = 31 (got ${p.length})`);
ok(p.every((x) => x.at > now), 'all in future');
ok(p[0].kind === 'pre', 'pre first');
const many = Array.from({ length: 30 }, (_, i) => mk(`m${i}`, 60 + i * 30));
p = plan(many, now);
ok(p.length <= MAX_PENDING, `cap respected (got ${p.length})`);
const ids = new Set(p.map((x) => x.apptId));
ok(ids.has('m0') && ids.has('m23') && !ids.has('m24'), 'base share reaches first 24 appts');
p = plan(Array.from({ length: 10 }, (_, i) => mk(`k${i}`, 60 + i * 30)), now);
ok(p.filter((x) => x.apptId === 'k0').length === 31, 'with 10 appts the nearest still gets the full 31');
const past = mk('p', -10);
p = plan([past], now);
ok(p.length > 0 && p.every((x) => x.at > now), `past-due appt keeps remaining nags (${p.length})`);
ok(plan([{ ...past, doneAt: now }], now).length === 0, 'done appt -> none');
ok(plan([mk('old', -200)], now).length === 0, 'expired appt -> none');
ok(plan([mk('nolead', 60, 0)], now)[0].kind === 'nag', 'no lead -> no pre');
p = plan([mk('n1', 60, 0)], now, { nativeIds: new Set(['n1']) });
ok(p.every((x) => x.at >= now + 60 * 60000 + NATIVE_QUIET_SEC * 1000), `native alarm -> nags start after ${NATIVE_QUIET_SEC}s`);
p = plan([{ ...mk('d', 60, 0), description: 'خد الكتب' }], now, { soundFor: () => 'bell_mid.wav' });
ok(p[0].body.includes('خد الكتب') && p[0].sound === 'bell_mid.wav', 'description + sound passed through');

// ---- alarms
const alarm = (over: Partial<RegularAlarm> = {}): RegularAlarm => ({
  id: 'al1', label: 'صحيان', description: 'د', hour: 7, minute: 0, days: [1, 2, 3, 4, 5, 6, 7],
  enabled: true, tone: 'global', gated: true, challenges: ['math'], onceAt: null, ...over,
});
const occ = occurrences(alarm(), now, INSTANCES_AHEAD);
ok(occ.length === INSTANCES_AHEAD && occ.every((t) => t > now), `daily alarm -> ${INSTANCES_AHEAD} future occurrences`);
ok(occ.every((t) => new Date(t).getHours() === 7 && new Date(t).getMinutes() === 0), 'occurrences at 07:00');
const wk = occurrences(alarm({ days: [6] }), now, 3); // سبت
ok(wk.length === 3 && wk.every((t) => new Date(t).getDay() === 6), 'weekly Saturday alarm lands on Saturdays');
ok(occurrences(alarm({ days: [] }), now, 3).length === 0, 'once alarm without onceAt -> none');
const n1 = nextOccurrence(7, 0, now);
ok(n1 > now && n1 - now <= 24 * 3600 * 1000 + 3000, 'nextOccurrence within 24h');
ok(occurrences(alarm({ days: [], onceAt: n1 }), now, 3).length === 1, 'once alarm -> single occurrence');

let r = syncInstances([], [alarm()], now);
ok(r.changed && r.list.length === INSTANCES_AHEAD && r.list.every((a) => a.alarmId === 'al1'), 'syncInstances creates instances');
const r2 = syncInstances(r.list, [alarm()], now);
ok(!r2.changed, 'syncInstances is idempotent');
const r3 = syncInstances(r.list, [alarm({ enabled: false })], now);
ok(r3.list.length === 0, 'disabled alarm removes future instances');
const r4 = syncInstances(r.list, [alarm({ label: 'جديد' })], now);
ok(r4.list.every((a) => a.title === 'جديد'), 'edited alarm refreshes future instances');
const user = mk('u', 90);
ok(syncInstances([user], [], now).list.includes(user), 'user appointments untouched');
const doneInst = { ...r.list[0], doneAt: now };
const r5 = syncInstances([doneInst, ...r.list.slice(1)], [alarm()], now);
ok(r5.list.find((a) => a.id === doneInst.id)?.doneAt === now, 'done flag preserved on instance');
const ringing = { ...r.list[0], at: now - 5 * 60000 };
ok(syncInstances([ringing], [alarm({ enabled: false })], now).list.some((a) => a.id === ringing.id), 'ringing instance kept even if alarm disabled');
ok(syncInstances([{ ...ringing, at: now - 3 * 86400000 }], [], now).list.length === 0, 'old instances pruned after 2 days');
ok(expireOnce([alarm({ days: [], onceAt: now - 4 * 3600000 })], now)?.[0].enabled === false, 'old one-time alarm disabled');
ok(expireOnce([alarm()], now) === null, 'repeating alarm not expired');

// ---- challenges
const cases: ChallengeKind[][] = [...ALL_KINDS.map((k) => [k]), ALL_KINDS];
for (const kinds of cases) {
  const used = new Set<string>();
  let good = true;
  for (let i = 0; i < 400; i++) {
    const q = makeQuestion(kinds, used, { stepsAvailable: true });
    if (q.input === 'number') {
      if (!isCorrect(q, q.answer) || isCorrect(q, q.answer + '1')) good = false;
      if (q.kind === 'math' && Number(q.answer) <= 0) good = false;
      if (q.kind === 'memory' && (q.answer.length !== 5 || q.answer[0] === '0')) good = false;
    } else if (q.input === 'text') {
      if (!isCorrect(q, q.answer.toLowerCase()) || q.answer.length !== 7) good = false;
    } else if (q.input === 'choice') {
      if (!isCorrect(q, q.correct) || q.choices.length !== 4 || new Set(q.choices).size !== 4) good = false;
    } else if (q.input === 'tiles') {
      if (new Set(q.tiles).size !== 5) good = false;
    } else if (q.input === 'shake' || q.input === 'steps') {
      if (q.target <= 0) good = false;
    }
  }
  ok(good, `questions valid: ${kinds.join(',')}`);
}
ok(makeQuestion(['steps'], new Set(), { stepsAvailable: false }).kind === 'math', 'steps unavailable -> falls back');
ok(normalizeNumber('٠١٢') === '12' && normalizeNumber('0010') === '10', 'number normalization');

// ---- migration
const m1 = migrateAppointment({ id: 'x', title: 't', at: 1, leadMin: 5, challenge: 'mix', doneAt: null });
ok(m1.challenges.length === 3 && m1.tone === 'global' && m1.description === '', 'v1 mix migrated');
ok(migrateAppointment({ id: 'x', title: 't', at: 1, leadMin: 5, challenge: 'binary', doneAt: 9 }).challenges[0] === 'binary', 'v1 single kind migrated');
ok(migrateAppointment({ id: 'x', title: 't', at: 1, leadMin: 0, challenges: ['sort', 'bogus'], tone: 'bell' }).challenges.join() === 'sort', 'v2 kinds validated');

process.exit(fails ? 1 : 0);
