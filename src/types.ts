export type ChallengeKind = 'math' | 'binary' | 'trivia' | 'mix';

export interface Appointment {
  id: string;
  title: string;
  /** وقت الموعد (epoch ms) */
  at: number;
  /** تذكير مسبق بالدقايق. 0 = من غير تذكير */
  leadMin: number;
  challenge: ChallengeKind;
  /** وقت التأكيد بعد حل السؤال. null = لسه */
  doneAt: number | null;
}
