import { plan } from '../src/planner';
import { NAG_OFFSETS_SEC, MAX_PENDING } from '../src/config';
import { makeQuestion, isCorrect, normalizeNumber } from '../src/challenges';
import type { Appointment } from '../src/types';

let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const now = Date.now();
const mk = (id: string, minAhead: number, lead = 15): Appointment => ({ id, title: id, at: now + minAhead * 60000, leadMin: lead, challenge: 'mix', doneAt: null });

ok(NAG_OFFSETS_SEC.length === 30, `30 offsets (got ${NAG_OFFSETS_SEC.length})`);
let p = plan([mk('a', 120)], now);
ok(p.length === 31, `single appt full plan = 31 (got ${p.length})`);
ok(p.every((x) => x.at > now), 'all in future');
ok(p[0].kind === 'pre', 'pre first');

const many = Array.from({ length: 30 }, (_, i) => mk(`m${i}`, 60 + i * 30));
p = plan(many, now);
ok(p.length <= MAX_PENDING, `cap respected (got ${p.length})`);
const ids = new Set(p.map((x) => x.apptId));
ok(ids.has('m0') && ids.has('m1') && ids.has('m23') && !ids.has('m24'), 'base share reaches first 24 appts');
ok(p.filter((x) => x.apptId === 'm0').length > 2, 'nearest appt gets extras');
p = plan(Array.from({ length: 10 }, (_, i) => mk(`k${i}`, 60 + i * 30)), now);
ok(p.filter((x) => x.apptId === 'k0').length === 31, 'with 10 appts the nearest still gets the full 31');

const past = mk('p', -10);
p = plan([past], now);
ok(p.length > 0 && p.every((x) => x.at > now), `past-due appt keeps remaining nags (${p.length})`);
ok(plan([{ ...past, doneAt: now }], now).length === 0, 'done appt -> none');
ok(plan([mk('old', -200)], now).length === 0, 'expired appt -> none');
ok(plan([mk('nolead', 60, 0)], now)[0].kind === 'nag', 'no lead -> no pre');

for (const kind of ['math', 'binary', 'trivia', 'mix'] as const) {
  const used = new Set<string>();
  let good = true;
  for (let i = 0; i < 500; i++) {
    const q = makeQuestion(kind, used);
    if (q.input === 'number') {
      if (!isCorrect(q, q.answer) || !isCorrect(q, '００'.length ? q.answer : '')) good = false;
      if (q.kind === 'math' && Number(q.answer) <= 0) good = false;
    } else {
      if (!isCorrect(q, q.correct) || q.choices.length !== 4 || new Set(q.choices).size !== 4) good = false;
    }
  }
  ok(good, `questions valid: ${kind}`);
}
ok(normalizeNumber('٠١٢') === '12', 'arabic-indic digits normalized');
ok(normalizeNumber('0010') === '10', 'leading zeros stripped');
process.exit(fails ? 1 : 0);
