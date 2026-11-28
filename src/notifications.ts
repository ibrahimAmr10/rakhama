import * as Notifications from 'expo-notifications';
import { AppState } from 'react-native';
import { INTERRUPTION_LEVEL } from './config';
import { plan, type PlanOptions } from './planner';
import type { Appointment } from './types';

export function configureNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async (n) => {
      // والتطبيق مفتوح، شاشة الأسئلة بترنّ بنفسها. نكتم الإلحاح ونسيب التذكير المسبق بس.
      const isPre = n.request.content.data?.kind === 'pre';
      const quiet = AppState.currentState === 'active' && !isPre;
      return {
        shouldShowBanner: !quiet,
        shouldShowList: !quiet,
        shouldPlaySound: !quiet,
        shouldSetBadge: false,
      };
    },
  });
}

export async function ensurePermission(): Promise<boolean> {
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  const req = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return req.granted;
}

let chain: Promise<void> = Promise.resolve();

/** بيمسح كل المجدول ويعيد بناءه. الطلبات بتتنفذ ورا بعض عشان متتداخلش. */
export function reschedule(appts: Appointment[], opts: PlanOptions = {}): Promise<void> {
  chain = chain
    .then(async () => {
      await Notifications.cancelAllScheduledNotificationsAsync();
      const items = plan(appts, Date.now(), opts);
      await Promise.all(
        items.map((p) =>
          Notifications.scheduleNotificationAsync({
            identifier: p.id,
            content: {
              title: p.title,
              body: p.body,
              sound: p.sound,
              interruptionLevel: INTERRUPTION_LEVEL,
              threadIdentifier: p.apptId,
              data: { apptId: p.apptId, kind: p.kind },
            },
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.at },
          }),
        ),
      );
    })
    .catch(() => {});
  return chain;
}
