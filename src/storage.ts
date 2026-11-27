import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Appointment } from './types';

const KEY = 'rakhama.appointments.v1';

export async function loadAppointments(): Promise<Appointment[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Appointment[]) : [];
  } catch {
    return [];
  }
}

export async function saveAppointments(list: Appointment[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // تجاهل: الحفظ الجاي هيحاول تاني
  }
}
