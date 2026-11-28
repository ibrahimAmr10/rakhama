import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import type { ToneId, ToneLevel } from './types';

/** نسخة "عالي" من كل نغمة. التحكم في القوة بيتم بـ player.volume. */
const SOURCES: Record<ToneId, number> = {
  classic: require('../assets/sounds/classic_high.wav'),
  rise: require('../assets/sounds/rise_high.wav'),
  bell: require('../assets/sounds/bell_high.wav'),
  digital: require('../assets/sounds/digital_high.wav'),
  siren: require('../assets/sounds/siren_high.wav'),
  calm: require('../assets/sounds/calm_high.wav'),
};

const LEVEL_VOLUME: Record<ToneLevel, number> = { low: 0.3, mid: 0.6, high: 1 };

let player: AudioPlayer | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;

export function stopTone(): void {
  if (timer) clearTimeout(timer);
  timer = null;
  try {
    player?.pause();
    player?.remove();
  } catch {
    // تجاهل
  }
  player = null;
}

export async function playTone(tone: ToneId, level: ToneLevel, opts: { loop?: boolean; ms?: number } = {}): Promise<void> {
  stopTone();
  try {
    await setAudioModeAsync({ playsInSilentMode: true });
    const p = createAudioPlayer(SOURCES[tone]);
    p.loop = opts.loop ?? false;
    p.volume = LEVEL_VOLUME[level];
    p.play();
    player = p;
    if (opts.ms) timer = setTimeout(stopTone, opts.ms);
  } catch {
    // الصوت مش حاجة تكسر التطبيق
  }
}
