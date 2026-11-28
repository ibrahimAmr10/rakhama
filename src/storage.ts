import AsyncStorage from '@react-native-async-storage/async-storage';
import { migrateAppointment } from './migrate';
import { DEFAULT_SETTINGS, type Appointment, type RegularAlarm, type Settings } from './types';

const K_APPTS = 'rakhama.appointments.v1';
const K_ALARMS = 'rakhama.alarms.v1';
const K_SETTINGS = 'rakhama.settings.v1';

async function read<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function write(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // الحفظ الجاي هيحاول تاني
  }
}

export async function loadAppointments(): Promise<Appointment[]> {
  const raw = await read<Record<string, unknown>[]>(K_APPTS);
  return Array.isArray(raw) ? raw.map(migrateAppointment) : [];
}
export const saveAppointments = (v: Appointment[]) => write(K_APPTS, v);

export async function loadAlarms(): Promise<RegularAlarm[]> {
  const raw = await read<RegularAlarm[]>(K_ALARMS);
  return Array.isArray(raw) ? raw : [];
}
export const saveAlarms = (v: RegularAlarm[]) => write(K_ALARMS, v);

export async function loadSettings(): Promise<Settings> {
  const raw = await read<Partial<Settings>>(K_SETTINGS);
  return { ...DEFAULT_SETTINGS, ...(raw ?? {}) };
}
export const saveSettings = (v: Settings) => write(K_SETTINGS, v);
