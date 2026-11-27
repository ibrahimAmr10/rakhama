import type { ChallengeKind } from './types';

export type Question =
  | { kind: 'math' | 'binary'; prompt: string; expr?: string; input: 'number'; answer: string }
  | { kind: 'trivia'; prompt: string; input: 'choice'; choices: string[]; correct: number };

const rnd = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = <T,>(arr: readonly T[]): T => arr[rnd(0, arr.length - 1)];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rnd(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** بيحوّل الأرقام العربية-الهندية للغربية ويشيل الأصفار اللي في الأول. */
export function normalizeNumber(s: string): string {
  const western = s
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\s+/g, '');
  const stripped = western.replace(/^0+(?=\d)/, '');
  return stripped;
}

function mathQuestion(): Question {
  const type = rnd(0, 3);
  if (type === 0) {
    const a = rnd(12, 39), b = rnd(3, 9), c = rnd(10, 99);
    return { kind: 'math', prompt: 'احسب', expr: `${a} × ${b} + ${c}`, input: 'number', answer: String(a * b + c) };
  }
  if (type === 1) {
    const a = rnd(12, 39), b = rnd(3, 9);
    const c = rnd(10, Math.min(99, a * b - 1));
    return { kind: 'math', prompt: 'احسب', expr: `${a} × ${b} − ${c}`, input: 'number', answer: String(a * b - c) };
  }
  if (type === 2) {
    const a = rnd(21, 99), b = rnd(21, 99), c = rnd(21, 99);
    return { kind: 'math', prompt: 'احسب', expr: `${a} + ${b} + ${c}`, input: 'number', answer: String(a + b + c) };
  }
  const a = rnd(12, 29);
  return { kind: 'math', prompt: 'احسب مربع الرقم', expr: `${a}²`, input: 'number', answer: String(a * a) };
}

function binaryQuestion(): Question {
  const n = rnd(9, 127);
  if (Math.random() < 0.5) {
    return { kind: 'binary', prompt: 'حوّل من ثنائي لعشري', expr: n.toString(2), input: 'number', answer: String(n) };
  }
  return { kind: 'binary', prompt: 'حوّل من عشري لثنائي', expr: String(n), input: 'number', answer: n.toString(2) };
}

type Trivia = { q: string; right: string; wrong: [string, string, string] };

const TRIVIA: Trivia[] = [
  { q: 'أقرب كوكب للشمس؟', right: 'عطارد', wrong: ['الزهرة', 'المريخ', 'الأرض'] },
  { q: 'أكبر كوكب في المجموعة الشمسية؟', right: 'المشتري', wrong: ['زحل', 'نبتون', 'الأرض'] },
  { q: 'الكوكب الأحمر هو؟', right: 'المريخ', wrong: ['الزهرة', 'عطارد', 'أورانوس'] },
  { q: 'الرمز الكيميائي للذهب؟', right: 'Au', wrong: ['Ag', 'Gd', 'Go'] },
  { q: 'الرمز الكيميائي للصوديوم؟', right: 'Na', wrong: ['So', 'Sd', 'N'] },
  { q: 'الصيغة الكيميائية للماء؟', right: 'H2O', wrong: ['CO2', 'O2', 'H2O2'] },
  { q: 'الغاز اللي النبات بياخده في البناء الضوئي؟', right: 'ثاني أكسيد الكربون', wrong: ['الأكسجين', 'النيتروجين', 'الهيدروجين'] },
  { q: 'المعدن اللي بيبقى سائل في درجة حرارة الغرفة؟', right: 'الزئبق', wrong: ['الرصاص', 'القصدير', 'الحديد'] },
  { q: 'كام ثانية في الساعة؟', right: '3600', wrong: ['360', '6000', '1200'] },
  { q: 'كام يوم في السنة الكبيسة؟', right: '366', wrong: ['365', '364', '367'] },
  { q: 'كام لون في قوس قزح؟', right: '7', wrong: ['5', '6', '9'] },
  { q: 'جذر 144؟', right: '12', wrong: ['11', '14', '16'] },
  { q: 'أصغر عدد أولي؟', right: '2', wrong: ['0', '1', '3'] },
  { q: 'كام بت في البايت الواحد؟', right: '8', wrong: ['4', '16', '10'] },
  { q: 'مين اخترع الويب (WWW)؟', right: 'تيم بيرنرز لي', wrong: ['ستيف جوبز', 'بيل جيتس', 'لينوس تورفالدز'] },
  { q: 'أكبر محيط في العالم؟', right: 'الهادئ', wrong: ['الأطلسي', 'الهندي', 'المتجمد الشمالي'] },
  { q: 'أول رئيس لجمهورية مصر؟', right: 'محمد نجيب', wrong: ['جمال عبد الناصر', 'أنور السادات', 'حسني مبارك'] },
  { q: 'سنة افتتاح قناة السويس؟', right: '1869', wrong: ['1789', '1914', '1952'] },
  { q: 'مين كتب كتاب "الأيام"؟', right: 'طه حسين', wrong: ['نجيب محفوظ', 'توفيق الحكيم', 'عباس العقاد'] },
  { q: 'نجيب محفوظ خد جايزة نوبل في؟', right: 'الأدب', wrong: ['السلام', 'الفيزياء', 'الكيمياء'] },
  { q: 'أكبر هرم في الجيزة؟', right: 'خوفو', wrong: ['خفرع', 'منكاورع', 'زوسر'] },
  { q: 'أول إنسان مشي على القمر؟', right: 'نيل أرمسترونج', wrong: ['يوري جاجارين', 'باز ألدرين', 'جون جلين'] },
  { q: 'عاصمة اليابان؟', right: 'طوكيو', wrong: ['كيوتو', 'أوساكا', 'سول'] },
  { q: 'عاصمة السعودية؟', right: 'الرياض', wrong: ['جدة', 'مكة', 'الدمام'] },
  { q: 'أكبر عضو في جسم الإنسان؟', right: 'الجلد', wrong: ['الكبد', 'الرئة', 'القلب'] },
  { q: 'عدد حجرات القلب؟', right: '4', wrong: ['2', '3', '6'] },
  { q: 'الغدة اللي بتفرز الإنسولين؟', right: 'البنكرياس', wrong: ['الكبد', 'الغدة الدرقية', 'الكلى'] },
  { q: 'الفيتامين اللي الجسم بيصنعه بتأثير الشمس؟', right: 'فيتامين د', wrong: ['فيتامين ج', 'فيتامين ب12', 'فيتامين ك'] },
  { q: 'الهيموجلوبين موجود في؟', right: 'كرات الدم الحمراء', wrong: ['كرات الدم البيضاء', 'الصفائح الدموية', 'البلازما'] },
  { q: 'عدد عظام جسم الإنسان البالغ؟', right: '206', wrong: ['180', '250', '312'] },
  { q: 'جهاز قياس الزلازل اسمه؟', right: 'السيزموجراف', wrong: ['الباروميتر', 'الأنيمومتر', 'الثرمومتر'] },
];

function triviaQuestion(used: Set<string>): Question {
  let pool = TRIVIA.filter((t) => !used.has(t.q));
  if (pool.length === 0) {
    used.clear();
    pool = TRIVIA;
  }
  const t = pick(pool);
  used.add(t.q);
  const choices = shuffle([t.right, ...t.wrong]);
  return { kind: 'trivia', prompt: t.q, input: 'choice', choices, correct: choices.indexOf(t.right) };
}

export function makeQuestion(kind: ChallengeKind, usedTrivia: Set<string>): Question {
  const k = kind === 'mix' ? pick(['math', 'binary', 'trivia'] as const) : kind;
  if (k === 'math') return mathQuestion();
  if (k === 'binary') return binaryQuestion();
  return triviaQuestion(usedTrivia);
}

export function isCorrect(q: Question, given: string | number): boolean {
  if (q.input === 'choice') return given === q.correct;
  return normalizeNumber(String(given)) === q.answer;
}
