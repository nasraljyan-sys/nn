/**
 * مقاطع الصفحة الرئيسية: هذا هو الملف الوحيد الذي تعدّله لتبديلها أو إعادة ترتيبها.
 *
 * لتبديل مقطع: شغّل من مجلد platform الأمر التالي مع رابط المنشور الجديد، وانسخ ما يطبعه مكان المقطع القديم:
 *     npm run check:clips -- https://www.tiktok.com/@powr.esports/video/7716957172894141703
 * لتغيير الترتيب: غيّر `order`. الأرقام تقفز عشرة عشرة ليسهل وضع مقطع بين مقطعين (مثلاً 15). ولحذف مقطع: احذف سطوره.
 * بعد أي تعديل شغّل `npm run check:clips` وحده: يفتح كل رابط على منصته ويخبرك إن كان المقطع متاحاً ويسمح
 * بالتضمين، وهل يطابق اسم الحساب والمنصة والرقم، ثم يعدّ المقاطع حسب المجال والمنصة.
 *
 *   order      موضعه في الصفحة. أول خمسة هي ما يراه الزائر أولاً، فاجعلها من خمسة مجالات مختلفة.
 *   category   مجال المقطع، من القائمة clipCategories أسفل هذا الشرح. يظهر على البطاقة، ويأخذ صف «مقاطع كما يراها
 *              جمهورك» أول مقطع من كل مجال. أسماء المجالات في lib/i18n/messages/<اللغة>/home.json تحت fields.
 *   creator    اسم صانع المحتوى كما يظهر على المنصة.   handle: معرّف حسابه دون @.
 *   platform   'tiktok' أو 'instagram' أو 'youtube'.
 *   videoId    رقم المقطع على منصته، كما هو في الرابط.
 *   url        رابط المنشور الكامل، لا المختصر.
 *   title      ماذا يحدث في المقطع، في سطر واحد.   titleEn: الوصف نفسه لصفحة الإنجليزية.
 *   thumbnail  صورة البطاقة. 'official' هي الغلاف الذي اختاره صاحب المقطع، وهي المتاحة وحدها في تيك توك وإنستغرام،
 *              ونطلبها من المنصة كل ساعة ولا نخزّنها. في يوتيوب يمكنك اختيار 'start' أو 'middle' أو 'end' من المقطع.
 *   source     اختياري: رابط المحتوى الطويل الذي قُصّ منه، إن كان منشوراً. يظهر زراً في نافذة المقطع.
 *   embed      اختياري: اكتب false إن كان صاحبه لا يسمح بالتضمين، فيظهر زر «شاهد المقطع على المنصة» بدل المشغّل.
 *
 * كيف تعمل كل منصة داخل الصفحة (مشغّلاتها الرسمية وحدها):
 *   تيك توك وإنستغرام ويوتيوب تعمل كلها داخل الصفحة. تيك توك ويوتيوب يبدآن وحدهما دون صوت عند ظهور المقطع،
 *   وإنستغرام لا يبدأ إلا بضغطة، ولا يتيح غير ذلك.
 *
 * هذه مقاطع منشورة لأصحابها، نعرضها أمثلةً على أنواع المحتوى. لا يُكتب هنا ولا في الصفحة أن صاحب المقطع
 * عميل لقطة أو شريكها أو شارك في حملة لها، إلا إن كان ذلك موثقاً. لا تضع أكثر من مقطعين للحساب نفسه.
 */
export const clipCategories = ['streaming', 'gaming', 'challenges', 'entertainment', 'food', 'sports', 'cars', 'tech', 'travel', 'fashion', 'business', 'brands', 'podcast'] as const;
export type ClipCategory = (typeof clipCategories)[number];
export type ClipPlatform = 'tiktok' | 'instagram' | 'youtube';
export type ClipThumbnail = 'official' | 'start' | 'middle' | 'end';

export interface HomepageClip {
  order: number;
  category: ClipCategory;
  creator: string;
  handle: string;
  platform: ClipPlatform;
  videoId: string;
  url: string;
  title: string;
  titleEn: string;
  thumbnail: ClipThumbnail;
  source?: string;
  embed?: false;
}

export const homepageClips: readonly [HomepageClip, ...HomepageClip[]] = [
  {
    order: 10, category: 'food', creator: 'أنس نيازي', handle: 'anas1ne',
    platform: 'tiktok', videoId: '7722128667232488756',
    url: 'https://www.tiktok.com/@anas1ne/video/7722128667232488756',
    title: 'تجربة مطعم فارسي في جدة',
    titleEn: 'Trying a Persian restaurant in Jeddah',
    thumbnail: 'official',
  },
  {
    order: 20, category: 'streaming', creator: 'SXB LIVE', handle: 'SXB-LIVE',
    platform: 'youtube', videoId: 'o7RJX-e08uk',
    url: 'https://www.youtube.com/shorts/o7RJX-e08uk',
    title: 'لحظة وصول شونق إلى 12 مليون مشترك على البث',
    titleEn: 'The moment ShongxBong reaches 12 million subscribers on stream',
    thumbnail: 'middle',
  },
  {
    order: 30, category: 'challenges', creator: 'Saud Brothers', handle: 'saud__brothers',
    platform: 'tiktok', videoId: '7623071778033716501',
    url: 'https://www.tiktok.com/@saud__brothers/video/7623071778033716501',
    title: 'تحدي التوازن: اللي يطيّح القطع يخسر',
    titleEn: 'The balance challenge: drop a block and you lose',
    thumbnail: 'official',
  },
  {
    order: 40, category: 'cars', creator: 'بروجكت', handle: 'project.1r',
    platform: 'instagram', videoId: 'DYpGV4jIAIe',
    url: 'https://www.instagram.com/reel/DYpGV4jIAIe/',
    title: 'بداية ترميم مرسيدس 600 موديل 1966',
    titleEn: 'The restoration of a 1966 Mercedes 600 begins',
    thumbnail: 'official',
  },
  {
    order: 50, category: 'gaming', creator: 'Twisted Minds', handle: 'twisminds',
    platform: 'tiktok', videoId: '7718896870793252103',
    url: 'https://www.tiktok.com/@twisminds/video/7718896870793252103',
    title: 'آخر الثواني في نهائي روكيت ليق',
    titleEn: 'The last seconds of a Rocket League final',
    thumbnail: 'official',
  },
  {
    order: 60, category: 'entertainment', creator: 'فراس المباركي', handle: 'fefn',
    platform: 'instagram', videoId: 'Df22LMJPq5Q',
    url: 'https://www.instagram.com/reel/Df22LMJPq5Q/',
    title: 'حركات صاحب القهوة',
    titleEn: 'How the coffee shop owner behaves',
    thumbnail: 'official',
  },
  {
    order: 70, category: 'sports', creator: 'AlNassr FC', handle: 'alnassr',
    platform: 'tiktok', videoId: '7722963125468663048',
    url: 'https://www.tiktok.com/@alnassr/video/7722963125468663048',
    title: 'رونالدو يحتفل مع لاعبي النصر',
    titleEn: 'Ronaldo celebrates with the Al Nassr players',
    thumbnail: 'official',
  },
  {
    order: 80, category: 'travel', creator: 'حسام', handle: '7som14',
    platform: 'instagram', videoId: 'DhBpn21P97D',
    url: 'https://www.instagram.com/reel/DhBpn21P97D/',
    title: 'بالسيارة بين صخور هضب النعام',
    titleEn: 'Driving among the rocks of Hadb Al Na’am',
    thumbnail: 'official',
  },
  {
    order: 90, category: 'tech', creator: 'بندر العتيبي', handle: 'ibandor',
    platform: 'tiktok', videoId: '7481481482985409808',
    url: 'https://www.tiktok.com/@ibandor/video/7481481482985409808',
    title: 'روبوت صغير في جيب الثوب',
    titleEn: 'A tiny robot in a thobe pocket',
    thumbnail: 'official',
  },
  {
    order: 100, category: 'fashion', creator: 'Dalal AlDoub', handle: 'dalalid',
    platform: 'instagram', videoId: 'DhQishwtTHw',
    url: 'https://www.instagram.com/reel/DhQishwtTHw/',
    title: 'أحمر الشفاه الذي تختاره أولاً',
    titleEn: 'The lipstick she picks first',
    thumbnail: 'official',
  },
  {
    order: 110, category: 'business', creator: 'محمد عمر', handle: 'm7omar.q',
    platform: 'tiktok', videoId: '7720625597227044148',
    url: 'https://www.tiktok.com/@m7omar.q/video/7720625597227044148',
    title: 'محمد عمر يعرض أحدث أقسام كيو',
    titleEn: 'Mohammed Omar shows the newest section of Q',
    thumbnail: 'official',
  },
  {
    order: 120, category: 'gaming', creator: 'BanderitaX', handle: 'BanderitaX',
    platform: 'youtube', videoId: 'bDBz8hgzZjk',
    url: 'https://www.youtube.com/shorts/bDBz8hgzZjk',
    title: 'بندريتا وردّة فعله وهو يلعب',
    titleEn: 'BanderitaX reacts as he plays',
    thumbnail: 'start',
  },
  {
    order: 130, category: 'fashion', creator: 'سلمان السميري', handle: 'salmanplus7',
    platform: 'tiktok', videoId: '7594506852277210376',
    url: 'https://www.tiktok.com/@salmanplus7/video/7594506852277210376',
    title: 'طريقة لبس الشماغ خطوة بخطوة',
    titleEn: 'How to wear the shemagh, step by step',
    thumbnail: 'official',
  },
  {
    order: 140, category: 'brands', creator: 'مكتبة جرير', handle: 'jarirbookstore',
    platform: 'instagram', videoId: 'DhXun3etTA_',
    url: 'https://www.instagram.com/reel/DhXun3etTA_/',
    title: 'باوربنك بمروحة وشاشة ذكية',
    titleEn: 'A power bank with a fan and a smart screen',
    thumbnail: 'official',
  },
  {
    order: 150, category: 'entertainment', creator: 'Dyler', handle: 'dyler',
    platform: 'tiktok', videoId: '7511047498232909057',
    url: 'https://www.tiktok.com/@dyler/video/7511047498232909057',
    title: 'دايلر يفتح صناديق لابوبو',
    titleEn: 'Dyler opens Labubu boxes',
    thumbnail: 'official',
  },
  {
    order: 160, category: 'podcast', creator: 'مايكس', handle: 'micspod',
    platform: 'instagram', videoId: 'DhVeZJAsCFl',
    url: 'https://www.instagram.com/reel/DhVeZJAsCFl/',
    title: 'لماذا أرسل الروس معلّماً إلى الفضاء؟',
    titleEn: 'Why did the Russians send a teacher to space?',
    thumbnail: 'official',
  },
  {
    order: 170, category: 'cars', creator: 'يزيد الراجحي', handle: 'yazeedracing',
    platform: 'tiktok', videoId: '7715608294517148948',
    url: 'https://www.tiktok.com/@yazeedracing/video/7715608294517148948',
    title: 'يزيد الراجحي بين الكثبان',
    titleEn: 'Yazeed Al-Rajhi races through the dunes',
    thumbnail: 'official',
  },
  {
    order: 180, category: 'challenges', creator: 'AboFlah', handle: 'AboFlah',
    platform: 'youtube', videoId: 'hKPLITnfRG8',
    url: 'https://www.youtube.com/shorts/hKPLITnfRG8',
    title: 'أبو فلة يسابق روبوتاً يركض',
    titleEn: 'AboFlah races a running robot',
    thumbnail: 'middle',
    source: 'https://www.youtube.com/watch?v=xAtyAR0aY0g',
  },
  {
    order: 190, category: 'streaming', creator: 'YZNSA', handle: 'yznsa',
    platform: 'tiktok', videoId: '7717329790713367828',
    url: 'https://www.tiktok.com/@yznsa/video/7717329790713367828',
    title: 'تحدٍّ من متابع وسط البث',
    titleEn: 'A viewer’s challenge in the middle of a stream',
    thumbnail: 'official',
  },
  {
    order: 200, category: 'food', creator: 'وجدان محمد', handle: 'wejdan_mohammad_1',
    platform: 'instagram', videoId: 'DgsFU-RN0Os',
    url: 'https://www.instagram.com/reel/DgsFU-RN0Os/',
    title: 'تجهيز استاكوزا عملاقة في المطبخ',
    titleEn: 'Preparing a giant lobster in the kitchen',
    thumbnail: 'official',
  },
  {
    order: 210, category: 'travel', creator: 'نايف الجراح', handle: 'naif_aljrah',
    platform: 'tiktok', videoId: '7521040027774684423',
    url: 'https://www.tiktok.com/@naif_aljrah/video/7521040027774684423',
    title: 'قرش يمر بجانب غوّاص',
    titleEn: 'A shark swims past a diver',
    thumbnail: 'official',
  },
  {
    order: 220, category: 'sports', creator: 'نادي البلد', handle: 'albaladfc',
    platform: 'instagram', videoId: 'DhVmC_7ILUG',
    url: 'https://www.instagram.com/reel/DhVmC_7ILUG/',
    title: 'حارس البلد يتحدى وهو معلّق في الشبكة',
    titleEn: 'Al Balad’s keeper takes on shots hanging from the net',
    thumbnail: 'official',
  },
  {
    order: 230, category: 'brands', creator: 'هنقرستيشن', handle: 'hungerstation',
    platform: 'tiktok', videoId: '7717674922818014484',
    url: 'https://www.tiktok.com/@hungerstation/video/7717674922818014484',
    title: 'سناكات من رفوف هنقرستيشن ماركت',
    titleEn: 'Snacks off the shelves of Hungerstation Market',
    thumbnail: 'official',
  },
  {
    order: 240, category: 'podcast', creator: 'ABtalks', handle: 'ABtalks',
    platform: 'youtube', videoId: 'N3i74SlVL6w',
    url: 'https://www.youtube.com/shorts/N3i74SlVL6w',
    title: 'أنس بوخش يحاور دنيا سمير غانم',
    titleEn: 'Anas Bukhash talks with Donia Samir Ghanem',
    thumbnail: 'middle',
    source: 'https://www.youtube.com/watch?v=KdoT1BSxza8',
  },
  {
    order: 250, category: 'challenges', creator: 'POWR', handle: 'powr.esports',
    platform: 'tiktok', videoId: '7716957172894141703',
    url: 'https://www.tiktok.com/@powr.esports/video/7716957172894141703',
    title: 'تحدي أسرع ردّة فعل',
    titleEn: 'The fastest reaction challenge',
    thumbnail: 'official',
  },
  {
    order: 260, category: 'food', creator: 'بدر الشايجي', handle: 'chefbjs',
    platform: 'youtube', videoId: '35gsBIq7m8A',
    url: 'https://www.youtube.com/shorts/35gsBIq7m8A',
    title: 'طبخ كبسة معرّق اللحم في قدر كبير',
    titleEn: 'Cooking mu’arraq meat kabsa in a big pot',
    thumbnail: 'start',
  },
  {
    order: 270, category: 'gaming', creator: 'W1llyv ويلي', handle: 'w1llyvv',
    platform: 'tiktok', videoId: '7718397269929774357',
    url: 'https://www.tiktok.com/@w1llyvv/video/7718397269929774357',
    title: 'ويلي يعلّق على بطولة روكيت ليق',
    titleEn: 'W1llyv on a Rocket League championship',
    thumbnail: 'official',
  },
  {
    order: 280, category: 'entertainment', creator: 'سعودي ريبورترز', handle: 'saudireporters',
    platform: 'instagram', videoId: 'DhAnlxbtlf8',
    url: 'https://www.instagram.com/reel/DhAnlxbtlf8/',
    title: 'سعودي ريبورترز يجرّبون عظمة عملاقة',
    titleEn: 'Saudi Reporters try a giant bone',
    thumbnail: 'official',
  },
  {
    order: 290, category: 'tech', creator: 'عبدالله السبع', handle: '7alsabe',
    platform: 'tiktok', videoId: '7699040001782287617',
    url: 'https://www.tiktok.com/@7alsabe/video/7699040001782287617',
    title: 'فتح صندوق آيفون القابل للطي',
    titleEn: 'Unboxing the folding iPhone',
    thumbnail: 'official',
  },
  {
    order: 300, category: 'sports', creator: 'أكاديمية أفق للباركور', handle: 'ofoqparkour',
    platform: 'instagram', videoId: 'Dg79K3LIY33',
    url: 'https://www.instagram.com/reel/Dg79K3LIY33/',
    title: 'حصة باركور: المدرب ثم المتدرب',
    titleEn: 'Parkour class: the coach, then the trainee',
    thumbnail: 'official',
  },
  {
    order: 310, category: 'business', creator: 'مناحل الحجاز', handle: 'hejaz.honey',
    platform: 'tiktok', videoId: '7545289777663282450',
    url: 'https://www.tiktok.com/@hejaz.honey/video/7545289777663282450',
    title: 'من محل العسل إلى خلايا النحل',
    titleEn: 'From the honey shop to the hives',
    thumbnail: 'official',
  },
  {
    order: 320, category: 'podcast', creator: 'إذاعة ثمانية', handle: 'thmanyahPodcasts',
    platform: 'youtube', videoId: 'phLosQrAekM',
    url: 'https://www.youtube.com/shorts/phLosQrAekM',
    title: 'هل تنافس اللهجة السعودية في الدبلجة؟',
    titleEn: 'Can the Saudi dialect compete in dubbing?',
    thumbnail: 'start',
    source: 'https://www.youtube.com/watch?v=_zJNOTy8N3g',
  },
];

/**
 * الفيديو الطويل الأصلي خلف واحد من المقاطع أعلاه، بالعرض لا بالطول. يظهر أول الصفحة عند الضغط على «الفيديو الأصلي».
 * اكتب null إن لم يوجد، فيختفي الزر.
 */
export const homepageOriginal: HomepageClip | null = {
  order: 0, category: 'challenges', creator: 'AboFlah', handle: 'AboFlah',
  platform: 'youtube', videoId: 'xAtyAR0aY0g',
  url: 'https://www.youtube.com/watch?v=xAtyAR0aY0g',
  title: 'هل الروبوت راح يدمر البشر؟ الفيديو الكامل',
  titleEn: 'Will robots destroy people? The full video',
  thumbnail: 'end',
};
