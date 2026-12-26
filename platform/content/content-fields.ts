import type { ClipCategory } from './homepage-clips';
import type { DemoClip, Words } from './demo-campaigns';

/**
 * معرض «لكل من لديه محتوى يستحق أن يُشاهَد»: مقطع حقيقي واحد لكل مجال، بترتيب ظهوره في الصفحة.
 *
 * لتبديل مقطع: ضع رابط المنشور الجديد واسم صاحبه ومعرّفه ووصف ما يحدث فيه، ثم شغّل `npm run check:clips`.
 * لا يتكرر صانع محتوى في مجالين، ولا يظهر هنا أحد من أصحاب الحملات التجريبية.
 * focus: النقطة التي تبقى ظاهرة من الغلاف عند القص، بالنسبة المئوية من اليسار ثم من الأعلى.
 * slice: موضع الوجه أو الشيء المهم من يسار البطاقة المفتوحة، ليبقى ظاهراً وهي شريحة ضيقة (بين ١٤ و٨٦، والوسط ٥٠).
 */
export const contentFields = ['streaming', 'gaming', 'entertainment', 'food', 'sports', 'cars', 'travel', 'tech', 'podcast'] as const;
export type ContentField = (typeof contentFields)[number];
export interface FieldExample extends DemoClip {
  creator: Words;
  handle: string;
  category: ClipCategory;
  focus?: readonly [number, number];
  slice?: number;
}

export const fieldExamples: Record<ContentField, FieldExample> = {
  streaming: {
    url: 'https://www.youtube.com/shorts/GLX9chblo7U', frame: 'end', focus: [50, 8], handle: 'Aziz14', category: 'streaming',
    creator: { ar: 'عزيز', en: 'Aziz' },
    title: { ar: 'عزيز يخمّن اللاعبين من صور طفولتهم', en: 'Aziz guesses players from their childhood photos' },
  },
  gaming: {
    url: 'https://www.tiktok.com/@tmfaisal/video/7683594647049964821', slice: 80, handle: 'tmfaisal', category: 'gaming',
    creator: { ar: 'تي ام فيصل', en: 'TMFaisal' },
    title: { ar: 'تي ام فيصل مع كرت شاشة في الصحراء', en: 'TMFaisal with a graphics card in the desert' },
  },
  entertainment: {
    url: 'https://www.instagram.com/reel/DhSF-aOoEB9/', slice: 60, handle: 'omr94', category: 'entertainment',
    creator: { ar: 'عمر فاروق', en: 'Omar Farooq' },
    title: { ar: 'عمر فاروق يشرح كيف يصير الإنترنت', en: 'Omar Farooq shows how the internet reaches you' },
  },
  food: {
    url: 'https://www.tiktok.com/@abdulrahman.bakhsh/video/7722557014265679112', focus: [50, 12], handle: 'abdulrahman.bakhsh', category: 'food',
    creator: { ar: 'عبدالرحمن بخش', en: 'Abdulrahman Bakhsh' },
    title: { ar: 'عبدالرحمن بخش يجرّب كافيه في جدة', en: 'Abdulrahman Bakhsh tries a café in Jeddah' },
  },
  sports: {
    url: 'https://www.instagram.com/reel/DhVxa_aixcR/', focus: [50, 60], handle: 'alhilal', category: 'sports',
    creator: { ar: 'نادي الهلال', en: 'Al Hilal' },
    title: { ar: 'كواليس جلسة تصوير لاعبي الهلال', en: 'Behind the scenes of Al Hilal’s photo shoot' },
  },
  cars: {
    url: 'https://www.tiktok.com/@yazeedracing/video/7715606548336217396', slice: 62, handle: 'yazeedracing', category: 'cars',
    creator: { ar: 'فريق يزيد الراجحي', en: 'Yazeed Racing' },
    title: { ar: 'سيارة رالي تميل على جنبها في الرمل', en: 'A rally car tilts onto its side in the sand' },
  },
  travel: {
    url: 'https://www.instagram.com/reel/DhNhCBOhXg6/', focus: [50, 0], handle: 'khalidalameri', category: 'travel',
    creator: { ar: 'خالد العامري', en: 'Khalid Al Ameri' },
    title: { ar: 'خالد العامري يصعد برج أمبولواوا في سريلانكا', en: 'Khalid Al Ameri climbs Ambuluwawa Tower in Sri Lanka' },
  },
  tech: {
    url: 'https://www.tiktok.com/@7alsabe/video/7722422354600676616', slice: 70, handle: '7alsabe', category: 'tech',
    creator: { ar: 'عبدالله السبع', en: 'Abdullah Alsabe' },
    title: { ar: 'عبدالله السبع يجرّب لابتوب لينوفو يوغا الجديد', en: 'Abdullah Alsabe tries the new Lenovo Yoga laptop' },
  },
  podcast: {
    url: 'https://www.youtube.com/shorts/4_w6HWTceRk', frame: 'middle', focus: [50, 20], handle: 'thmanyahPodcasts', category: 'podcast',
    creator: { ar: 'بودكاست فنجان', en: 'Fnjan podcast' },
    title: { ar: 'كيف تحافظ على تركيزك؟ من بودكاست فنجان', en: 'How to keep your focus, from the Fnjan podcast' },
  },
};
