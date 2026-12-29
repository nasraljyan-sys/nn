import type { ClipPlatform } from './homepage-clips';
import type { Words } from './demo-campaigns';

/**
 * الحملة المثال: تظهر في خطوات الكليبر وفي حاسبة الأرباح حين لا توجد في الموقع حملة تجريبية ولا حملة
 * مفتوحة، حتى يفهم الزائر طريقة الحساب. ليست حملة، ولا صاحب محتوى لها، ولا صفحة. تحمل وسم «مثال توضيحي».
 *
 *   rate   مكافأة كل 1,000 مشاهدة بالهللات: 1000 تعني 10 ريالات. رقم للحساب فقط، وليس سعراً معتمداً.
 */
export const exampleCampaign: { title: Words; rate: number; platforms: readonly ClipPlatform[] } = {
  title: { ar: 'مقاطع من حلقة بودكاست', en: 'Clips from a podcast episode' },
  rate: 1000,
  platforms: ['tiktok', 'instagram', 'youtube'],
};
