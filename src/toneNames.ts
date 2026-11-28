import type { Settings, ToneChoice, ToneId, ToneLevel } from './types';

export const TONE_IDS: ToneId[] = ['classic', 'rise', 'bell', 'digital', 'siren', 'calm'];
export const LEVELS: ToneLevel[] = ['low', 'mid', 'high'];

/** اسم ملف الصوت جوه الـ bundle بتاع التطبيق (لازم يطابق اللي في assets/sounds) */
export const soundFile = (tone: ToneId, level: ToneLevel): string => `${tone}_${level}.wav`;

export function resolveTone(choice: ToneChoice, settings: Pick<Settings, 'globalTone'>): ToneId {
  return choice === 'global' ? settings.globalTone : choice;
}

/** كل ملفات الصوت اللي لازم تتضاف للـ bundle */
export const ALL_SOUND_FILES: string[] = TONE_IDS.flatMap((t) => LEVELS.map((l) => soundFile(t, l)));
