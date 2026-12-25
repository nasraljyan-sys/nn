/**
 * مقاطع الصفحة الرئيسية: هذا هو الملف الوحيد الذي تعدّله لتبديلها.
 *
 * لتبديل مقطع: ضع رابط منشوره الجديد في `url`، واسم صاحب الحساب في `account`، ووصفاً قصيراً في `title`.
 * لإضافة مقطع: انسخ سطراً كاملاً وعدّله. ولحذف مقطع: احذف سطره. الترتيب هنا هو الترتيب في الصفحة.
 * بعد التعديل شغّل من مجلد platform: `npm run check:clips`
 * يفتح الأمر كل رابط على منصته، ويخبرك إن كان المقطع متاحاً ويسمح بالتضمين، وباسم الحساب كما تكتبه المنصة.
 *
 *   url      رابط المنشور: شورتس يوتيوب، أو فيديو تيك توك، أو ريلز إنستغرام (الرابط الكامل، لا المختصر).
 *   account  اسم صانع المحتوى كما يظهر على المنصة.
 *   title    عمّ يتحدث المقطع، في سطر واحد.
 *   topic    اختياري: 'sports' أو 'food' أو 'travel' أو 'business' أو 'tech'. به تختار بطاقات الحملات مقطعاً مشابهاً.
 *   ofEpisode اختياري: اكتب true إن كان المقطع من الحلقة المكتوبة في homepageEpisode أسفل الملف.
 *   cover    اختياري، ليوتيوب فقط: 1 أو 2 أو 3، وهي اللقطات الثلاث التي يوفرها يوتيوب من بداية المقطع ووسطه وآخره.
 *            اختر منها ما يظهر على البطاقة. بدونه تظهر الصورة التي اختارها صاحب المقطع.
 *   embed    اختياري: اكتب false إن كان صاحبه لا يسمح بالتضمين، فيظهر زر «شاهد المقطع على المنصة» بدل المشغّل.
 *
 * يوتيوب وتيك توك يعملان داخل الصفحة بمشغّلهما الرسمي. إنستغرام يفتح على منصته دائماً، لأن مشغّله
 * لا يناسب بطاقة طولية ولا يتيح صورة معاينة دون حساب مطوّر.
 *
 * هذه مقاطع منشورة لأصحابها، نعرضها أمثلةً على المقاطع القصيرة. لا تُكتب هنا على أنها من عمل لقطة
 * إلا إن كان التعاون موثقاً.
 */
export type ClipTopic = 'sports' | 'food' | 'travel' | 'business' | 'tech';

export interface HomepageClip {
  url: string;
  account: string;
  title: string;
  topic?: ClipTopic;
  ofEpisode?: true;
  cover?: 1 | 2 | 3;
  embed?: false;
}

export const homepageClips: readonly [HomepageClip, ...HomepageClip[]] = [
  { url: 'https://www.youtube.com/shorts/trzjlrYu-sI', account: 'إذاعة مختلف', title: 'كم تأخذ تطبيقات التوصيل من المطاعم؟', topic: 'food', ofEpisode: true, cover: 1 },
  { url: 'https://www.youtube.com/shorts/P6vvX0FOpgk', account: 'Jamal Almulla Network', title: 'مطبخ طيران الإمارات يجهّز 230 ألف وجبة في اليوم', topic: 'food', cover: 2 },
  { url: 'https://www.youtube.com/shorts/YuXFXK2JMFs', account: 'إذاعة مختلف', title: 'هل لاحظت أن جوالك يصبح أبطأ بعد كل تحديث؟', topic: 'tech', cover: 1 },
  { url: 'https://www.youtube.com/shorts/WvvQeusCoiY', account: 'إذاعة مختلف', title: 'سالم الدوسري من الفصل إلى الملاعب العالمية', topic: 'sports' },
  { url: 'https://www.youtube.com/shorts/3K3-pcvmoP4', account: 'إذاعة مختلف', title: 'لا تفكر تروح كراكاس!', topic: 'travel' },
  { url: 'https://www.youtube.com/shorts/4ts7keP2YWw', account: 'إذاعة مختلف', title: 'عندما يصبح اسمك هو البراند تبدأ المشكلة', topic: 'business', ofEpisode: true, cover: 1 },
  { url: 'https://www.youtube.com/shorts/mXr-Bk7bTTw', account: 'Jamal Almulla Network', title: 'لازم مطار.. تطلع من المزرعة ساعتين بالسيارة!', topic: 'travel', cover: 2 },
  { url: 'https://www.youtube.com/shorts/h0kspSOU9XI', account: 'إذاعة مختلف', title: 'هل سنستخدم الذكاء الاصطناعي أم نصنعه؟', topic: 'tech', cover: 1 },
  { url: 'https://www.youtube.com/shorts/MfO7iIjSZBQ', account: 'إذاعة مختلف', title: 'ثماني ساعات خلف الأبواب المغلقة', topic: 'travel', ofEpisode: true, cover: 1 },
  { url: 'https://www.youtube.com/shorts/uKjd0DFc2m4', account: 'بودكاست بدون ورق', title: 'ما علاقة النوم بالجوع؟', cover: 3 },
  { url: 'https://www.youtube.com/shorts/GLyhSB4fGI4', account: 'إذاعة مختلف', title: 'صدفة غيّرت مسار حياته بالكامل!', topic: 'business', cover: 1 },
  { url: 'https://www.youtube.com/shorts/nH6Jvm3WcrI', account: 'Jamal Almulla Network', title: 'كيف ابتديت من الصفر وأنت مولود في الإمارات؟', topic: 'business', cover: 2 },
  { url: 'https://www.youtube.com/shorts/qW1_Ls85ySM', account: 'إذاعة مختلف', title: 'لماذا اختفت كلمة فطور من اسم مطاعم فارس؟', topic: 'food', ofEpisode: true, cover: 1 },
  { url: 'https://www.youtube.com/shorts/yk8nRo4llhE', account: 'إذاعة مختلف', title: 'الكول سنتر بدون موظفين.. مكالمة لم يتوقعها', topic: 'tech', cover: 1 },
];

/**
 * حلقة كاملة حقيقية قُصّ منها عدد من المقاطع أعلاه. تظهر عند الضغط على «الحلقة الأصلية»، وفي رسم «مصدر واحد، مقاطع كثيرة».
 * اكتب null إن لم تكن هناك حلقة، فيختفي الزر ويعود الرسم التوضيحي.
 */
export const homepageEpisode: HomepageClip | null = {
  url: 'https://www.youtube.com/watch?v=HJEadljTr4A',
  account: 'إذاعة مختلف',
  title: 'لماذا غيرت اسم فطور فارس: 10 سنوات في إدارة المطاعم',
};
