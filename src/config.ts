import type { InterruptionLevel } from 'expo-notifications';

/** iOS بيحتفظ بأقرب 64 إشعار بس. سايبين هامش. */
export const MAX_PENDING = 60;

/** بعد الوقت ده من الموعد يتحسب "فاتك" والتطبيق مبيفرضش الأسئلة تاني. */
export const ALERT_WINDOW_MIN = 180;

/**
 * مستوى مقاطعة الإشعار.
 * 'active' شغال مع أي توقيع.
 * 'timeSensitive' محتاج صلاحية Time Sensitive في التوقيع (حساب مدفوع).
 */
export const INTERRUPTION_LEVEL: InterruptionLevel = 'active';

/** لما فيه منبه حقيقي للموعد، إشعارات الإلحاح بتبدأ بعد الثواني دي عشان متتداخلش مع رنة المنبه. */
export const NATIVE_QUIET_SEC = 120;

/** كام رنة جاية بنولّدها لكل منبه عادي بأسئلة */
export const INSTANCES_AHEAD = 4;

/** أقصى عدد منبهات حقيقية للمواعيد بنجدولها مرة واحدة */
export const MAX_NATIVE_APPTS = 40;

/**
 * توقيت الإلحاح بالإشعارات: ثواني بعد ميعاد الموعد.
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
