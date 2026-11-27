import type { InterruptionLevel } from 'expo-notifications';

/** iOS بيحتفظ بأقرب 64 إشعار بس. سايبين هامش. */
export const MAX_PENDING = 60;

/** بعد الوقت ده من الموعد يتحسب "فاتك" والتطبيق مبيفرضش السؤال تاني. */
export const ALERT_WINDOW_MIN = 180;

/** عدد الإجابات الصح المتتالية المطلوبة. الغلطة بتصفّر العدّاد. */
export const SOLVE_STREAK = 3;

/**
 * مستوى مقاطعة الإشعار.
 * 'active' شغال مع أي توقيع.
 * 'timeSensitive' بيخترق وضع التركيز لكنه محتاج صلاحية Time Sensitive في التوقيع
 * (حساب مطوّرين مدفوع). غيّره بس لو التوقيع بيدعمها.
 */
export const INTERRUPTION_LEVEL: InterruptionLevel = 'active';

/**
 * توقيت الإلحاح: ثواني بعد ميعاد الموعد.
 * 0 = لحظة الموعد، بعدها كل 30 ث (5 دقايق)، بعدها كل دقيقة (10 دقايق)،
 * بعدها كل 5 دقايق لحد ساعة. المجموع 30 إشعار للموعد.
 */
export const NAG_OFFSETS_SEC: number[] = (() => {
  const out = [0];
  let t = 0;
  for (let i = 0; i < 10; i++) { t += 30; out.push(t); }
  for (let i = 0; i < 10; i++) { t += 60; out.push(t); }
  for (let i = 0; i < 9; i++) { t += 300; out.push(t); }
  return out;
})();

export const LEAD_OPTIONS = [0, 5, 15, 30, 60];
