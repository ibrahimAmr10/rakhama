export type ChallengeKind =
  | 'math' | 'binary' | 'trivia' | 'typing' | 'memory' | 'sort' | 'shake' | 'steps';

export const ALL_KINDS: ChallengeKind[] = [
  'math', 'binary', 'trivia', 'typing', 'memory', 'sort', 'shake', 'steps',
];

export type ToneId = 'classic' | 'rise' | 'bell' | 'digital' | 'siren' | 'calm';
export type ToneChoice = ToneId | 'global';
export type ToneLevel = 'low' | 'mid' | 'high';
export type ThemeId = 'dawn' | 'black' | 'white' | 'neon';

export interface Appointment {
  id: string;
  title: string;
  description: string;
  /** وقت الموعد (epoch ms) */
  at: number;
  /** تذكير مسبق بالدقايق. 0 = من غير تذكير */
  leadMin: number;
  challenges: ChallengeKind[];
  tone: ToneChoice;
  /** وقت التأكيد بعد حل الأسئلة. null = لسه */
  doneAt: number | null;
  /** لو الموعد ده نسخة متولّدة من منبه عادي، ده id المنبه */
  alarmId?: string;
}

export interface RegularAlarm {
  id: string;
  label: string;
  description: string;
  hour: number;
  minute: number;
  /** أيام الأسبوع بنظام ISO: 1 = إثنين ... 7 = أحد. فاضية = مرة واحدة. */
  days: number[];
  enabled: boolean;
  tone: ToneChoice;
  /** true = لازم أسئلة تأكيد عشان يقف. false = منبه عادي بزرار إيقاف. */
  gated: boolean;
  challenges: ChallengeKind[];
  /** للمنبه لمرة واحدة: وقت الرنة الجاية */
  onceAt: number | null;
}

export interface Settings {
  theme: ThemeId;
  accent: string;
  globalTone: ToneId;
  toneLevel: ToneLevel;
  nativeAlarm: boolean;
  inAppRing: boolean;
  requiredCorrect: number;
  maxAttempts: number;
  cooldownSec: number;
  defaultLead: number;
  defaultChallenges: ChallengeKind[];
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'dawn',
  accent: '#FFD27A',
  globalTone: 'classic',
  toneLevel: 'high',
  nativeAlarm: true,
  inAppRing: true,
  requiredCorrect: 1,
  maxAttempts: 3,
  cooldownSec: 30,
  defaultLead: 15,
  defaultChallenges: ['math', 'binary', 'trivia'],
};
