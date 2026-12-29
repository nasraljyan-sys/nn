import type { ClipPlatform, ClipThumbnail } from './homepage-clips';

/**
 * الحملات التجريبية التسع: هذا هو الملف الوحيد الذي تعدّله لتغييرها أو حذفها أو ترتيبها.
 *
 * ليست حملات حقيقية: أرقامها افتراضية، ولا علاقة لها بقاعدة البيانات ولا بحملات العملاء، ولا يُسجَّل
 * فيها مقطع ولا تُصرف منها مكافأة. تحمل كل واحدة `isDemo: true` ووسم «حملة تجريبية» أينما ظهرت.
 * أصحاب المحتوى المذكورون ليسوا عملاء لقطة ولا شركاءها، ولا يُكتب هنا ما يوحي بذلك. قبل الإطلاق تُستبدل
 * بحملات حقيقية، أو يُؤخذ إذن أصحابها.
 *
 * الترتيب في الملف هو ترتيبها في الموقع، وأول ست تظهر في الصفحة الرئيسية. ولإخفاء واحدة: احذف سطورها.
 * بعد أي تعديل شغّل `npm run check:clips`: يفتح كل رابط على منصته ويخبرك إن كان متاحاً.
 *
 *   slug          عنوان صفحتها: ‎/campaigns/<slug>. حروف إنجليزية صغيرة وشرطات.
 *   field         المجال، من القائمة campaignFields. حملة واحدة لكل مجال ترتبط بمعرض المجالات.
 *   creator       اسمه، ومعرّفه، وحساباته الرسمية.   avatar: رابط أي مقطع له في تيك توك، ومنه تؤخذ صورة حسابه.
 *                 أو لقطة من فيديو له في يوتيوب: { url, frame, focus }.
 *   rate          مكافأة كل 1,000 مشاهدة معتمدة.   total: ميزانية المكافآت.   remaining: المتبقي منها.
 *                 كلها بالهللات: 600 تعني 6 ريالات.
 *   platforms     أين تُنشر المقاطع: 'tiktok' أو 'instagram' (ريلز) أو 'youtube' (شورتس).
 *   cover         فيديو منشور على قناته في يوتيوب، ومنه الصورة. frame: 'official' غلافه، أو 'start' أو 'middle'
 *                 أو 'end' لقطة منه.   focus: النقطة التي تبقى ظاهرة عند القص، بالنسبة المئوية من اليسار ثم من الأعلى.
 *   clips         مقاطع منشورة على حساباته، أمثلةً على الإيقاع والطول. الأول منها يعمل عند المرور على البطاقة.
 *   seconds       الطول المقترح للمقطع بالثواني، من وإلى.
 */
export const campaignFields = ['streaming', 'gaming', 'entertainment', 'food', 'travel', 'tech', 'cars', 'sports', 'lifestyle'] as const;
export type CampaignField = (typeof campaignFields)[number];

/** نص بالعربية والإنجليزية. */
export interface Words {
  ar: string;
  en: string;
}
/** لقطة من فيديو في يوتيوب، والنقطة التي تبقى ظاهرة منها. */
export interface Still {
  url: string;
  frame: ClipThumbnail;
  focus: readonly [number, number];
  /** معرّف القناة التي نشرته، إن اختلفت عن قناة صاحب الحملة. */
  handle?: string;
}
/** مقطع حقيقي نشره صاحبه، ورابطه على منصته. */
export interface DemoClip {
  url: string;
  title: Words;
  /** معرّف الحساب الذي نشره، إن اختلف عن معرّف صاحب الحملة. */
  handle?: string;
  /** في يوتيوب: أي لقطة منه تكون غلافه. دون ذلك يؤخذ الغلاف الذي اختاره صاحبه. */
  frame?: ClipThumbnail;
  /** false إن كان صاحبه لا يسمح بالتضمين. */
  embed?: false;
}
export interface DemoCampaign {
  isDemo: true;
  id: string;
  slug: string;
  status: 'open';
  field: CampaignField;
  creator: {
    name: Words;
    handle: string;
    avatar: string | Still;
    accounts: readonly { platform: ClipPlatform; url: string; label: string }[];
    knownFor: Words;
  };
  title: Words;
  summary: Words;
  about: Words;
  rate: number;
  total: number;
  remaining: number;
  platforms: readonly ClipPlatform[];
  cover: Still;
  clips: readonly DemoClip[];
  moments: readonly Words[];
  requirements: readonly Words[];
  avoid: readonly Words[];
  publishing: readonly Words[];
  seconds: readonly [number, number];
  questions: readonly { q: Words; a: Words }[];
}

export const demoCampaigns: readonly DemoCampaign[] = [
  {
    isDemo: true, id: 'demo-01', slug: 'drb7h-stream-moments', status: 'open', field: 'streaming',
    creator: {
      name: { ar: 'دربحة', en: 'Drb7h' }, handle: 'drb7h',
      avatar: 'https://www.tiktok.com/@drb7h/video/7715437527724723464',
      accounts: [
        { platform: 'youtube', url: 'https://www.youtube.com/@drb7h', label: '@drb7h' },
        { platform: 'tiktok', url: 'https://www.tiktok.com/@drb7h', label: '@drb7h' },
        { platform: 'instagram', url: 'https://www.instagram.com/drb7h/', label: '@drb7h' },
      ],
      knownFor: { ar: 'يبث ألعاباً ومباريات وسوالف مع جمهوره، وينشر بثوثه كاملة على قناته الثانية.', en: 'He streams games, matches and chats with his audience, and posts full streams on his second channel.' },
    },
    title: { ar: 'أفضل لحظات بثوث دربحة', en: 'The best of Drb7h’s streams' },
    summary: { ar: 'ردّات فعل ومواقف مفاجئة من بثوث طويلة.', en: 'Reactions and surprises pulled out of long streams.' },
    about: {
      ar: 'البث يمتد ساعات، واللي ينتشر منه ثوانٍ. مهمتك تلقى الموقف اللي ضحّك الشات كله، وتقصّه بحيث يفهمه شخص ما شاف البث أبداً.',
      en: 'A stream runs for hours, and what spreads from it is seconds. Find the moment that had the whole chat laughing and cut it so that someone who never saw the stream gets it.',
    },
    rate: 600, total: 3_500_000, remaining: 2_350_000, platforms: ['tiktok', 'instagram', 'youtube'],
    cover: { url: 'https://www.youtube.com/watch?v=b3LcdIYLq3U', frame: 'start', focus: [54, 33], handle: 'bani_drb7h' },
    clips: [
      { url: 'https://www.tiktok.com/@drb7h/video/7715437527724723464', title: { ar: 'دربحة يعلن بداية سلسلة الكرفان', en: 'Drb7h introduces his caravan series' } },
      { url: 'https://www.youtube.com/shorts/gi-vUlqftXM', frame: 'start', title: { ar: 'دربحة حكم في تحدي بيت بوكس', en: 'Drb7h referees a beatbox contest' } },
      { url: 'https://www.youtube.com/shorts/WF6LrWdHJy0', frame: 'end', handle: 'bani_drb7h', title: { ar: 'دربحة يسوق سيارة حمراء في روبلوكس', en: 'Drb7h drives a red car in Roblox' } },
      { url: 'https://www.tiktok.com/@drb7h/video/7486188024569629960', title: { ar: 'دربحة يقيّم شباب فالكونز', en: 'Drb7h rates the Falcons crew' } },
      { url: 'https://www.tiktok.com/@drb7h/video/7433448337560309010', title: { ar: 'دربحة يلعب فلتر الطيارة الورقية', en: 'Drb7h plays the paper plane filter' } },
    ],
    moments: [
      { ar: 'ضحكة أو صدمة ما كانت محسوبة', en: 'A laugh or a shock nobody planned' },
      { ar: 'رد سريع على تعليق من الشات', en: 'A quick comeback to a chat message' },
      { ar: 'موقف داخل اللعبة انقلب فجأة', en: 'A moment in the game that suddenly flips' },
      { ar: 'سالفة قصيرة لها بداية ونهاية', en: 'A short story with a start and an end' },
    ],
    requirements: [
      { ar: 'ابدأ من قلب الموقف: أول ثانيتين تكفي عشان المشاهد يكمل.', en: 'Open on the moment itself: the first two seconds decide who stays.' },
      { ar: 'وجه دربحة واللعبة ظاهرين معاً إذا كان الموقف داخل اللعبة.', en: 'Show his face and the game together when the moment happens in the game.' },
      { ar: 'ترجمة عربية على الشاشة، لأن أغلب المشاهدة بدون صوت.', en: 'Arabic captions on screen, because most people watch without sound.' },
      { ar: 'اسم الحساب @drb7h في وصف المقطع.', en: 'Name the account @drb7h in the caption.' },
    ],
    avoid: [
      { ar: 'مشاهد العنف أو الألفاظ النابية من الألعاب.', en: 'Violent scenes or swearing from the games.' },
      { ar: 'قصّ الكلام بحيث يتغيّر معناه.', en: 'Cutting his words so that their meaning changes.' },
      { ar: 'أسماء المتابعين وحساباتهم الظاهرة في الشات.', en: 'Viewers’ names and accounts showing in the chat.' },
    ],
    publishing: [
      { ar: 'مقطع واحد لكل موقف. لا تنشر الموقف نفسه بأكثر من نسخة.', en: 'One clip per moment. Do not post the same moment in several versions.' },
      { ar: 'انشر خلال سبعة أيام من تاريخ البث.', en: 'Post within seven days of the stream.' },
    ],
    seconds: [15, 45],
    questions: [
      { q: { ar: 'من أي بث أقص؟', en: 'Which streams can I cut from?' }, a: { ar: 'من البثوث المنشورة كاملة على قناته الثانية في يوتيوب. البثوث المحذوفة أو الخاصة لا تُقبل.', en: 'From the full streams on his second YouTube channel. Deleted or private streams are not accepted.' } },
      { q: { ar: 'أقدر أضيف موسيقى أو مؤثرات؟', en: 'Can I add music or effects?' }, a: { ar: 'مؤثر خفيف يخدم الموقف مقبول. الموسيقى لا، لأن صوت البث هو الأساس.', en: 'A light effect that serves the moment is fine. Music is not: the sound of the stream comes first.' } },
      { q: { ar: 'لازم أشوف البث كامل؟', en: 'Do I have to watch the whole stream?' }, a: { ar: 'لا. ابدأ من أكثر الدقائق إعادةً في مؤشر يوتيوب، ومنها تلقى أغلب المواقف.', en: 'No. Start from the most replayed minutes on YouTube’s own bar; most of the moments are there.' } },
    ],
  },
  {
    isDemo: true, id: 'demo-02', slug: 'banderitax-gaming', status: 'open', field: 'gaming',
    creator: {
      name: { ar: 'بندريتا', en: 'BanderitaX' }, handle: 'banderitax',
      avatar: 'https://www.tiktok.com/@banderitax/video/7695396161611484424',
      accounts: [
        { platform: 'youtube', url: 'https://www.youtube.com/@BanderitaX', label: '@BanderitaX' },
        { platform: 'tiktok', url: 'https://www.tiktok.com/@banderitax', label: '@banderitax' },
        { platform: 'instagram', url: 'https://www.instagram.com/banderitax/', label: '@banderitax' },
      ],
      knownFor: { ar: 'يلعب ماين كرافت وروبلوكس وفورتنايت مع كاميرا على وجهه، ويجرّب شيئاً جديداً في كل فيديو.', en: 'He plays Minecraft, Roblox and Fortnite on camera and tries something new in every video.' },
    },
    title: { ar: 'أقوى لحظات بندريتا في الألعاب', en: 'BanderitaX’s biggest gaming moments' },
    summary: { ar: 'فوز، وخسارة مضحكة، وردّة فعل بعدها.', en: 'A win, a funny loss, and the reaction after it.' },
    about: {
      ar: 'اللعبة نفسها يلعبها الملايين، وردّة فعل بندريتا هي الفرق. خذ لحظة لعب مفهومة من أول نظرة، وخلّ وجهه يحكي الباقي.',
      en: 'Millions play the same game; his reaction is what sets the clip apart. Take a moment of play that reads at first glance, and let his face tell the rest.',
    },
    rate: 800, total: 5_000_000, remaining: 3_120_000, platforms: ['tiktok', 'youtube', 'instagram'],
    cover: { url: 'https://www.youtube.com/watch?v=0n5RqDZQnSg', frame: 'end', focus: [48, 34] },
    clips: [
      { url: 'https://www.youtube.com/shorts/iCAs6uhH2Z8', frame: 'end', title: { ar: 'بندريتا يجرّب منبّهات غريبة', en: 'BanderitaX tries out strange alarm clocks' } },
      { url: 'https://www.youtube.com/shorts/KK2Cwe5VErA', frame: 'start', title: { ar: 'بندريتا يشوف سيوف ماين كرافت بالواقع', en: 'BanderitaX watches Minecraft swords in real life' } },
      { url: 'https://www.youtube.com/shorts/LQR3vhdlS9M', title: { ar: 'بندريتا يتفاعل مع اختبار قوة كرة السلة', en: 'BanderitaX reacts to a basketball strength test' } },
      { url: 'https://www.youtube.com/shorts/_dw-S_Dndz0', title: { ar: 'بندريتا يتفاعل مع أمطار الكواكب', en: 'BanderitaX reacts to rain on other planets' } },
    ],
    moments: [
      { ar: 'خسارة مضحكة قبل النهاية بثانية', en: 'A funny loss one second before the end' },
      { ar: 'أول مرة يجرّب ماب أو طور جديد', en: 'His first try of a new map or mode' },
      { ar: 'تحدي مع صديق وعقاب للخاسر', en: 'A challenge with a friend and a forfeit' },
      { ar: 'لقطة لعب نظيفة تنعاد مرتين', en: 'A clean play worth watching twice' },
    ],
    requirements: [
      { ar: 'اللعبة واضحة من أول إطار: مشاهد ما يعرفها لازم يفهم وش يصير.', en: 'Make the game clear from the first frame: someone who has never played it should follow.' },
      { ar: 'قسّم الشاشة: اللعب في جهة، ووجه بندريتا في جهة.', en: 'Split the screen: the play on one side, his face on the other.' },
      { ar: 'أبقِ صوت اللعبة وصوته، ولا تغطِّ عليهما.', en: 'Keep the sound of the game and his voice, and cover neither.' },
      { ar: 'اكتب اسم اللعبة في الوصف مع @BanderitaX.', en: 'Write the game’s name in the caption with @BanderitaX.' },
    ],
    avoid: [
      { ar: 'ألعاب الرعب والألعاب المصنّفة للبالغين.', en: 'Horror games and games rated for adults.' },
      { ar: 'لقطات من قنوات ثانية تظهر داخل الفيديو.', en: 'Footage from other channels that appears inside the video.' },
      { ar: 'عناوين تعد بشيء ما يظهر في المقطع.', en: 'Titles that promise something the clip never shows.' },
    ],
    publishing: [
      { ar: 'مقطعان في اليوم كحد أعلى لكل كليبر.', en: 'Two clips a day at most for each clipper.' },
      { ar: 'لا تنشر نهاية الفيديو في أول 48 ساعة من نزوله.', en: 'Do not post a video’s ending in the first 48 hours after its release.' },
    ],
    seconds: [20, 50],
    questions: [
      { q: { ar: 'أقدر أجمع لحظات من أكثر من فيديو؟', en: 'Can I combine moments from several videos?' }, a: { ar: 'نعم إذا كانت من اللعبة نفسها وتجمعها فكرة واحدة، مثل «خمس خسارات في ماب واحد».', en: 'Yes, when they are from the same game and share one idea, like “five losses on one map”.' } },
      { q: { ar: 'هل فيديوهات ردّات الفعل مقبولة؟', en: 'Are reaction videos accepted?' }, a: { ar: 'المقبول هو لعبه هو. فيديوهات التفاعل مع مقاطع الآخرين خارج هذه الحملة، لأن حقوقها لأصحابها.', en: 'Only his own play is. Videos where he reacts to other people’s clips are outside this campaign, because those belong to their owners.' } },
      { q: { ar: 'هل يفيد أن أعلّق بصوتي؟', en: 'Does my own voice-over help?' }, a: { ar: 'اترك الكلام له. قوة المقطع في ردّة فعله بصوته هو.', en: 'Leave the talking to him. The strength of the clip is his reaction in his own voice.' } },
    ],
  },
  {
    isDemo: true, id: 'demo-03', slug: 'aboflah-challenges', status: 'open', field: 'entertainment',
    creator: {
      name: { ar: 'أبو فلة', en: 'AboFlah' }, handle: 'aboflah',
      avatar: 'https://www.tiktok.com/@aboflah/video/7427485142505032978',
      accounts: [
        { platform: 'youtube', url: 'https://www.youtube.com/@AboFlah', label: '@AboFlah' },
        { platform: 'tiktok', url: 'https://www.tiktok.com/@aboflah', label: '@aboflah' },
        { platform: 'instagram', url: 'https://www.instagram.com/aboflah/', label: '@aboflah' },
      ],
      knownFor: { ar: 'تحديات كبيرة بجوائز وضيوف، ومغامرات صوّرها حول العالم.', en: 'Big challenges with prizes and guests, and adventures filmed around the world.' },
    },
    title: { ar: 'تحديات أبو فلة التي لا تُنسى', en: 'AboFlah’s unforgettable challenges' },
    summary: { ar: 'التحدي، ولحظة الحسم، ووجوه الناس بعدها.', en: 'The dare, the deciding second, and the faces after it.' },
    about: {
      ar: 'كل تحدٍّ فيه سؤال واحد يخلي الناس تكمل: بينجح أو لا؟ اطرح السؤال في أول ثانية، ولا تعطِ الجواب إلا في الأخيرة.',
      en: 'Every challenge holds one question that keeps people watching: will he make it? Ask it in the first second, and answer it only in the last.',
    },
    rate: 1000, total: 10_000_000, remaining: 6_450_000, platforms: ['tiktok', 'instagram', 'youtube'],
    cover: { url: 'https://www.youtube.com/watch?v=fa9R-LFKbeU', frame: 'middle', focus: [48, 24] },
    clips: [
      { url: 'https://www.tiktok.com/@aboflah/video/7677284635646168338', title: { ar: 'أبو فلة يحاول إيقاف المؤقت بالضبط', en: 'AboFlah tries to stop the timer exactly' } },
      { url: 'https://www.youtube.com/shorts/Kgp1OeQDtO4', title: { ar: 'أبو فلة في تحدي مكاسرة الأيدي', en: 'AboFlah takes on an arm-wrestling challenge' } },
      { url: 'https://www.youtube.com/shorts/Pxu00loynWs', frame: 'start', title: { ar: 'أبو فلة يرمي كرات من رافعة', en: 'AboFlah drops balls from a lift' } },
      { url: 'https://www.tiktok.com/@aboflah/video/7427485142505032978', title: { ar: 'أبو فلة وصاحبه في تحدي الأعلام', en: 'AboFlah and a friend in a flags challenge' } },
    ],
    moments: [
      { ar: 'الثانية اللي قبل القفزة أو الحسم', en: 'The second before the jump or the decision' },
      { ar: 'مفاجأة جائزة وفرحة صاحبها', en: 'A surprise prize and the winner’s joy' },
      { ar: 'ضيف يخسر التحدي بطريقة ما توقعها أحد', en: 'A guest losing in a way no one expected' },
      { ar: 'أبو فلة وهو يتردد قبل ما يوافق', en: 'AboFlah hesitating before he says yes' },
    ],
    requirements: [
      { ar: 'اشرح التحدي بجملة واحدة على الشاشة في أول ثلاث ثوانٍ.', en: 'Explain the challenge in one line on screen within the first three seconds.' },
      { ar: 'أبقِ النتيجة للنهاية، ولا تكشفها في الغلاف.', en: 'Keep the result for the end, and do not give it away on the cover.' },
      { ar: 'أصوات الحضور وردود فعلهم جزء من المقطع، فلا تكتمها.', en: 'The crowd and its reactions are part of the clip, so do not mute them.' },
      { ar: 'اسم القناة @AboFlah على الشاشة أو في الوصف.', en: 'The channel’s name @AboFlah on screen or in the caption.' },
    ],
    avoid: [
      { ar: 'فيديوهات الأعمال الخيرية والقصص الإنسانية.', en: 'Videos about charity work and personal hardship.' },
      { ar: 'لقطات تظهر فيها وجوه الأطفال عن قرب.', en: 'Close shots of children’s faces.' },
      { ar: 'دعوة المشاهد لتقليد تحدٍّ خطر.', en: 'Inviting viewers to copy a dangerous challenge.' },
      { ar: 'وعود بجوائز أو سحوبات باسمه.', en: 'Promising prizes or giveaways in his name.' },
    ],
    publishing: [
      { ar: 'اكتب «المقطع من تحدي كذا» في الوصف مع رابط الفيديو الأصلي.', en: 'Name the challenge in the caption, with a link to the original video.' },
      { ar: 'حتى ثلاثة مقاطع من التحدي الواحد، كل مقطع بلحظة مختلفة.', en: 'Up to three clips from one challenge, each with a different moment.' },
    ],
    seconds: [25, 60],
    questions: [
      { q: { ar: 'ليش المكافأة أعلى من بقية الحملات؟', en: 'Why does it pay more than the others?' }, a: { ar: 'لأن المطلوب بناء قصة كاملة: سؤال وتصاعد ونتيجة، وهذا يأخذ وقت مونتاج أطول. والأرقام هنا افتراضية للتجربة.', en: 'Because it asks for a full story: a question, a rise and a result, which takes longer to edit. The figures here are invented for the demo.' } },
      { q: { ar: 'أقدر أستخدم تحدياً قديماً؟', en: 'Can I use an older challenge?' }, a: { ar: 'نعم، ما دام منشوراً على قناته. واختر تحدياً ما انقصّ منه كثير.', en: 'Yes, as long as it is on his channel. Pick one that has not been clipped much.' } },
      { q: { ar: 'كم مرة أقدر أعدّل المقطع بعد المراجعة؟', en: 'How often can I fix a clip after review?' }, a: { ar: 'إذا طلب المراجع تعديلاً، ترسل نسخة جديدة وتدخل المراجعة من جديد.', en: 'When the reviewer asks for a change, you send a new version and it is reviewed again.' } },
    ],
  },
  {
    isDemo: true, id: 'demo-04', slug: 'abu-julia-recipes', status: 'open', field: 'food',
    creator: {
      name: { ar: 'أبو جوليا', en: 'Abu Julia' }, handle: 'abu_julia_official',
      avatar: 'https://www.tiktok.com/@abu_julia_official/video/7716539085619252502',
      accounts: [
        { platform: 'youtube', url: 'https://www.youtube.com/@AbuJulia', label: '@AbuJulia' },
        { platform: 'tiktok', url: 'https://www.tiktok.com/@abu_julia_official', label: '@abu_julia_official' },
        { platform: 'instagram', url: 'https://www.instagram.com/abu_juliaa/', label: '@abu_juliaa' },
      ],
      knownFor: { ar: 'شيف وصانع محتوى يطبخ أكل البيت العربي بطريقته، ويجرّب أكل الشارع في رحلاته.', en: 'A chef and creator who cooks Arab home food his own way and tries street food on his travels.' },
    },
    title: { ar: 'ألذ وصفات وتجارب أبو جوليا', en: 'Abu Julia’s tastiest recipes and finds' },
    summary: { ar: 'من التحضير إلى أول لقمة، في أقل من دقيقة.', en: 'From the prep to the first bite in under a minute.' },
    about: {
      ar: 'المشاهد يقرر بعينه قبل ما يقرأ. ركّز على الصوت والملمس: قلي، وقرمشة، وجبنة تنمطّ، ثم وجه أبو جوليا مع أول لقمة.',
      en: 'People decide with their eyes before they read. Go for sound and texture: the sizzle, the crunch, the cheese pull, then his face at the first bite.',
    },
    rate: 500, total: 2_000_000, remaining: 1_275_000, platforms: ['tiktok', 'instagram'],
    cover: { url: 'https://www.youtube.com/watch?v=pIrqCpM270M', frame: 'end', focus: [57, 35] },
    clips: [
      { url: 'https://www.instagram.com/reel/DRHvUGxDXt9/', handle: 'abujuliajo', title: { ar: 'أبو جوليا يكلّم متابعيه من قدام مطعمه', en: 'Abu Julia talks to followers outside his restaurant' } },
      { url: 'https://www.tiktok.com/@abu_julia_official/video/7716539085619252502', title: { ar: 'أبو جوليا يصب مشروب ساخن في البرد', en: 'Abu Julia pours a hot winter drink' } },
      { url: 'https://www.youtube.com/shorts/NKNk_LjUx2o', handle: 'AbuJulia', title: { ar: 'أبو جوليا يجرب طرق لأكل البطيخ', en: 'Abu Julia tries different ways to eat watermelon' } },
      { url: 'https://www.youtube.com/shorts/Vt_OLhHAk08', handle: 'AbuJulia', frame: 'start', title: { ar: 'جبنة بالزعتر والليمون في برطمان', en: 'Cheese, thyme and lemon packed in a jar' } },
      { url: 'https://www.instagram.com/reel/DQt8rAdDd-S/', handle: 'abujuliajo', title: { ar: 'أبو جوليا يتغدى مع ضيوف مطعمه', en: 'Abu Julia shares lunch with restaurant guests' } },
    ],
    moments: [
      { ar: 'الطبق وهو يطلع من الفرن', en: 'The dish coming out of the oven' },
      { ar: 'خدعة تحضير توفر وقت المشاهد', en: 'A prep trick that saves the viewer time' },
      { ar: 'أول لقمة وتعليقه بعدها', en: 'The first bite and what he says after it' },
      { ar: 'أكلة شارع من مدينة زارها', en: 'Street food from a city he visited' },
    ],
    requirements: [
      { ar: 'ابدأ بالنتيجة: الطبق جاهز في أول إطار، ثم ارجع للخطوات.', en: 'Start with the result: the finished dish in the first frame, then the steps.' },
      { ar: 'المقادير الأساسية مكتوبة على الشاشة إذا كان المقطع وصفة.', en: 'Write the main ingredients on screen when the clip is a recipe.' },
      { ar: 'أبقِ أصوات الطبخ الطبيعية.', en: 'Keep the natural sounds of cooking.' },
      { ar: 'ألوان الأكل طبيعية، بلا فلاتر تغيّر شكله.', en: 'Leave the food its real colors, with no filter that changes them.' },
    ],
    avoid: [
      { ar: 'تغيير المقادير أو حذف خطوة تخرّب الوصفة.', en: 'Changing the ingredients or dropping a step the recipe needs.' },
      { ar: 'ادعاءات صحية ما قالها هو.', en: 'Health claims he did not make.' },
      { ar: 'فيديوهات لا علاقة لها بالأكل.', en: 'Videos that have nothing to do with food.' },
    ],
    publishing: [
      { ar: 'اسم الطبق في أول الوصف، لأن الناس تبحث به.', en: 'Put the dish’s name first in the caption, because people search for it.' },
      { ar: 'رابط الوصفة الكاملة في أول تعليق.', en: 'Link the full recipe in the first comment.' },
    ],
    seconds: [20, 60],
    questions: [
      { q: { ar: 'هل يوتيوب شورتس ضمن الحملة؟', en: 'Is YouTube Shorts part of this one?' }, a: { ar: 'لا، المشاهدات تُحتسب من تيك توك وريلز فقط.', en: 'No. Only views on TikTok and Reels count.' } },
      { q: { ar: 'أقدر أصوّر نفسي وأنا أطبخ وصفته؟', en: 'Can I film myself cooking his recipe?' }, a: { ar: 'هذه الحملة لمقاطع من محتواه هو. تصويرك الخاص محتوى مختلف ولا يُحتسب فيها.', en: 'This one is for clips of his own content. Your own filming is different content and does not count.' } },
      { q: { ar: 'هل فيديوهات رمضان مقبولة طول السنة؟', en: 'Are his Ramadan videos fine all year?' }, a: { ar: 'نعم، إلا إذا كان الكلام فيها مرتبطاً بيوم أو مناسبة انتهت.', en: 'Yes, unless what he says is tied to a day or an occasion that has passed.' } },
    ],
  },
  {
    isDemo: true, id: 'demo-05', slug: 'joe-hattab-travel', status: 'open', field: 'travel',
    creator: {
      name: { ar: 'جو حطاب', en: 'Joe Hattab' }, handle: 'joehattab',
      avatar: { url: 'https://www.youtube.com/watch?v=HuUfEF4JIpM', frame: 'start', focus: [38, 49] },
      accounts: [
        { platform: 'youtube', url: 'https://www.youtube.com/@JoeHattab', label: '@JoeHattab' },
        { platform: 'tiktok', url: 'https://www.tiktok.com/@joehattab', label: '@joehattab' },
        { platform: 'instagram', url: 'https://www.instagram.com/joe_hattab/', label: '@joe_hattab' },
      ],
      knownFor: { ar: 'أفلام وثائقية قصيرة عن الناس والأماكن، من البترا إلى صحاري كازاخستان.', en: 'Travel documentaries about people and places, from Petra to the deserts of Kazakhstan.' },
    },
    title: { ar: 'حول العالم مع جو حطاب', en: 'Around the world with Joe Hattab' },
    summary: { ar: 'مكان، ومعلومة، ومنظر يوقف الإصبع.', en: 'A place, a fact, and a view that stops the thumb.' },
    about: {
      ar: 'فيلم من نصف ساعة فيه عشر قصص. خذ واحدة منها: مكان ما يعرفه أغلب الناس، أو عادة غريبة، أو شخص قابله، وقدّمها كاملة في مقطع.',
      en: 'A half-hour film holds ten stories. Take one: a place most people have never heard of, an unusual custom, or someone he met, and tell it whole in one clip.',
    },
    rate: 700, total: 4_000_000, remaining: 2_840_000, platforms: ['tiktok', 'instagram', 'youtube'],
    cover: { url: 'https://www.youtube.com/watch?v=HuUfEF4JIpM', frame: 'middle', focus: [33, 33] },
    clips: [
      { url: 'https://www.instagram.com/reel/DgLi7mFOH2R/', handle: 'joe_hattab', title: { ar: 'جو حطاب تحت المطر في نيوزيلندا', en: 'Joe Hattab in the New Zealand rain' } },
      { url: 'https://www.tiktok.com/@joehattab/video/7643043535171685639', title: { ar: 'قافلة جمال على أرض الملح في إثيوبيا', en: 'Camel caravan crossing Ethiopia’s salt flats' } },
      { url: 'https://www.youtube.com/shorts/gfR4rQCltt4', handle: 'JoeHattab', title: { ar: 'صحراء في كازاخستان تشبه المريخ', en: 'A Kazakhstan desert that looks like Mars' } },
      { url: 'https://www.tiktok.com/@joehattab/video/7690286641180577032', title: { ar: 'جو حطاب بين أشجار سقطرى وكثبانها', en: 'Joe Hattab among Socotra’s trees and dunes' } },
      { url: 'https://www.instagram.com/reel/DhLr7x3I59f/', handle: 'joe_hattab', title: { ar: 'حيتان من فوق في بحر بنما', en: 'Whales seen from above off Panama' } },
      { url: 'https://www.youtube.com/shorts/gaBOhioWsqU', handle: 'JoeHattab', frame: 'end', title: { ar: 'مشاهد من فوق البترا في الأردن', en: 'Views from above Petra in Jordan' } },
    ],
    moments: [
      { ar: 'معلومة عن المكان تصدم اللي يسمعها', en: 'A fact about the place that surprises people' },
      { ar: 'حديثه مع أهل المكان', en: 'His talks with the people who live there' },
      { ar: 'المنظر من فوق مع صوته', en: 'The view from above with his voice over it' },
      { ar: 'موقف صعب في الطريق وكيف انحل', en: 'Trouble on the road and how it was solved' },
    ],
    requirements: [
      { ar: 'اسم الدولة والمكان على الشاشة في أول ثلاث ثوانٍ.', en: 'The country and the place on screen within the first three seconds.' },
      { ar: 'أنهِ المقطع بمعلومة كاملة، لا بجملة مقطوعة.', en: 'End on a complete fact, not in the middle of a sentence.' },
      { ar: 'احتفظ بجودة التصوير الأصلية، وقصّ بحيث يبقى المنظر واسعاً.', en: 'Keep the original picture quality, and crop so that the view stays wide.' },
      { ar: 'اسم الفيلم والقناة في الوصف.', en: 'The film’s name and the channel in the caption.' },
    ],
    avoid: [
      { ar: 'مواضيع السجون والحروب والجريمة من أفلامه.', en: 'The prison, war and crime subjects in his films.' },
      { ar: 'وصف شعب أو ثقافة بطريقة ساخرة.', en: 'Mocking a people or a culture.' },
      { ar: 'إضافة معلومات ما وردت في الفيلم.', en: 'Adding facts that are not in the film.' },
    ],
    publishing: [
      { ar: 'حدد الموقع الجغرافي للمكان في المنشور إن أتاحته المنصة.', en: 'Tag the place’s location where the platform allows it.' },
      { ar: 'مقطع واحد لكل مكان، ولا تكرر مكاناً نشره كليبر قبلك بالزاوية نفسها.', en: 'One clip per place, and not a place another clipper has posted from the same angle.' },
    ],
    seconds: [25, 75],
    questions: [
      { q: { ar: 'هل أستخدم تعليقي الصوتي؟', en: 'Can I use my own voice-over?' }, a: { ar: 'الأفضل صوته هو. وإذا كان المشهد بلا كلام، نص قصير على الشاشة يكفي.', en: 'His own voice is better. Where a scene has no words, a short line on screen is enough.' } },
      { q: { ar: 'المقطع بالإنجليزية مقبول؟', en: 'Is a clip in English accepted?' }, a: { ar: 'مقبول إذا كانت الترجمة على الشاشة صحيحة وكاملة، والصوت الأصلي باقٍ.', en: 'It is, when the captions are correct and complete and the original sound stays.' } },
      { q: { ar: 'وين ألقى الأفلام؟', en: 'Where do I find the films?' }, a: { ar: 'كلها منشورة على قناته في يوتيوب.', en: 'They are all on his YouTube channel.' } },
    ],
  },
  {
    isDemo: true, id: 'demo-06', slug: 'faisal-alsaif-tech', status: 'open', field: 'tech',
    creator: {
      name: { ar: 'فيصل السيف', en: 'Faisal Alsaif' }, handle: 'falsaif',
      avatar: 'https://www.tiktok.com/@falsaif/video/7684036161635093780',
      accounts: [
        { platform: 'youtube', url: 'https://www.youtube.com/@falsaif', label: '@falsaif' },
        { platform: 'tiktok', url: 'https://www.tiktok.com/@falsaif', label: '@falsaif' },
        { platform: 'instagram', url: 'https://www.instagram.com/faisalaalsaif/', label: '@faisalaalsaif' },
      ],
      knownFor: { ar: 'مراجعات وتجارب للأجهزة منذ 2009، وسلسلة «حلول وحركات» عن أدوات تفيدك كل يوم.', en: 'Device reviews and hands-on tests since 2009, and a series on small tools for every day.' },
    },
    title: { ar: 'أحدث التقنيات في أقل من دقيقة', en: 'The latest tech in under a minute' },
    summary: { ar: 'جواب واحد واضح لشخص بيشتري جهازاً.', en: 'One clear answer for someone about to buy.' },
    about: {
      ar: 'اللي يدوّر على جوال ما عنده عشرين دقيقة. خذ من المراجعة سؤالاً واحداً، مثل «يستاهل الترقية؟»، وأعطه جواب فيصل بلا مقدمات.',
      en: 'Someone shopping for a phone does not have twenty minutes. Take one question from the review, like “is the upgrade worth it?”, and give Faisal’s answer straight away.',
    },
    rate: 900, total: 3_000_000, remaining: 1_980_000, platforms: ['tiktok', 'instagram', 'youtube'],
    cover: { url: 'https://www.youtube.com/watch?v=TcLSZb72GqM', frame: 'middle', focus: [51, 36] },
    clips: [
      { url: 'https://www.tiktok.com/@falsaif/video/7684036161635093780', title: { ar: 'كفر لجوال آبل المطوي يصير حامل', en: 'A folding iPhone case that becomes a stand' } },
      { url: 'https://www.youtube.com/shorts/IYYqKgKdLvc', frame: 'end', title: { ar: 'مقارنة أجيال آيباد ميني جنب بعض', en: 'Comparing iPad mini models side by side' } },
      { url: 'https://www.youtube.com/shorts/lJ_Dh02-fgw', frame: 'start', title: { ar: 'فتح صندوق شاشة آبل للبيت الذكي', en: 'Unboxing Apple’s smart home display' } },
      { url: 'https://www.youtube.com/shorts/3LSo9l9cmg0', frame: 'middle', title: { ar: 'فيصل السيف يقارن نحافة جوالات آبل', en: 'Faisal Alsaif compares how thin iPhones are' } },
      { url: 'https://www.instagram.com/reel/DhJB6XsIw4l/', handle: 'faisalaalsaif', title: { ar: 'شاشة مكتب صغيرة فيها منافذ إضافية', en: 'A small desk screen with extra ports' } },
      { url: 'https://www.tiktok.com/@falsaif/video/7721831548273609990', title: { ar: 'قاعدة تركب الفلاتر والعدسات على الجوال', en: 'A mount for phone filters and lenses' } },
    ],
    moments: [
      { ar: 'أول تشغيل للجهاز وانطباعه', en: 'The first switch-on and his impression' },
      { ar: 'مقارنة جهازين جنب بعض', en: 'Two devices side by side' },
      { ar: 'ميزة ما ينتبه لها أغلب الناس', en: 'A feature most people miss' },
      { ar: 'نصيحة قبل الشراء', en: 'Advice before you buy' },
      { ar: 'عيب ذكره بصراحة', en: 'A flaw he names plainly' },
    ],
    requirements: [
      { ar: 'اسم الجهاز كاملاً على الشاشة، بلا اختصارات.', en: 'The device’s full name on screen, with no short forms.' },
      { ar: 'فكرة واحدة لكل مقطع: كاميرا، أو بطارية، أو سعر.', en: 'One idea per clip: the camera, the battery, or the price.' },
      { ar: 'رأي فيصل كما قاله، الميزة والعيب.', en: 'Faisal’s opinion as he said it, the good and the bad.' },
      { ar: 'الجهاز واضح وفي وسط الإطار العمودي.', en: 'The device clear and centered in the upright frame.' },
    ],
    avoid: [
      { ar: 'أسعار أو مواصفات تغيّرت بعد نشر المراجعة.', en: 'Prices or specs that changed after the review.' },
      { ar: 'روابط متاجر أو أكواد خصم خاصة بك.', en: 'Shop links or discount codes of your own.' },
      { ar: 'اقتطاع العيب وحده أو الميزة وحدها ليبدو الرأي مختلفاً.', en: 'Showing only the flaw or only the praise so that the verdict looks different.' },
    ],
    publishing: [
      { ar: 'انشر مقاطع الأجهزة الجديدة خلال أول أسبوعين من المراجعة.', en: 'Post clips of new devices within two weeks of the review.' },
      { ar: 'اكتب تاريخ المراجعة في الوصف.', en: 'Write the date of the review in the caption.' },
    ],
    seconds: [20, 59],
    questions: [
      { q: { ar: 'لازم أكون خبير تقنية؟', en: 'Do I need to be a tech expert?' }, a: { ar: 'لا. إذا فهمت الجواب أنت من أول مرة، بيفهمه غيرك.', en: 'No. If you got the answer the first time, others will too.' } },
      { q: { ar: 'هل أضيف صوراً للجهاز من الإنترنت؟', en: 'Can I add pictures of the device from the web?' }, a: { ar: 'اكتفِ بلقطات المراجعة نفسها. الصور من خارجها قد تكون لها حقوق.', en: 'Keep to the footage of the review itself. Pictures from elsewhere may belong to someone.' } },
      { q: { ar: 'ليش الحد 59 ثانية؟', en: 'Why the 59-second limit?' }, a: { ar: 'لأن وعد الحملة «أقل من دقيقة»، والمقطع الأقصر يكمله ناس أكثر.', en: 'Because the campaign promises “under a minute”, and more people finish a shorter clip.' } },
    ],
  },
  {
    isDemo: true, id: 'demo-07', slug: 'hassan-kutbi-cars', status: 'open', field: 'cars',
    creator: {
      name: { ar: 'حسن كتبي', en: 'Hassan Kutbi' }, handle: 'hasankutbi',
      avatar: 'https://www.tiktok.com/@hasan_kutbi/video/7723002969788108038',
      accounts: [
        { platform: 'youtube', url: 'https://www.youtube.com/@hasankutbi', label: '@hasankutbi' },
        { platform: 'instagram', url: 'https://www.instagram.com/hasan_kutbi/', label: '@hasan_kutbi' },
        { platform: 'tiktok', url: 'https://www.tiktok.com/@hasan_kutbi', label: '@hasan_kutbi' },
      ],
      knownFor: { ar: 'مراجعات سيارات مفصّلة من تحت الكبوت إلى الطريق، وشرح ميكانيكي يفهمه الجميع.', en: 'Detailed car reviews from under the bonnet to the road, and mechanics explained for everyone.' },
    },
    title: { ar: 'تجارب سيارات تستحق المشاهدة', en: 'Car reviews worth watching' },
    summary: { ar: 'الأداء، والتفاصيل، والرأي الصريح قبل الشراء.', en: 'Performance, details and a frank opinion before you buy.' },
    about: {
      ar: 'محب السيارات يوقف عند صوت المحرك، والمشتري يوقف عند العيوب. اختر واحداً منهما لكل مقطع، وخلّ حسن يشرحه والسيارة قدامه.',
      en: 'A car lover stops for the engine’s sound; a buyer stops for the flaws. Pick one of them for each clip, and let Hassan explain it with the car in front of him.',
    },
    rate: 800, total: 4_500_000, remaining: 3_600_000, platforms: ['tiktok', 'instagram', 'youtube'],
    cover: { url: 'https://www.youtube.com/watch?v=5MhXI_-pAus', frame: 'start', focus: [76, 30] },
    clips: [
      { url: 'https://www.youtube.com/shorts/I03ZFqglqwQ', frame: 'end', title: { ar: 'حسن يشرح تحسين فرامل باو 212', en: 'Hassan explains better brakes on a BAW 212' } },
      { url: 'https://www.youtube.com/shorts/NB5j-3gpx4M', title: { ar: 'جولة حول رينو 5 ديامانت الوردية', en: 'A walk around the pink Renault 5 Diamant' } },
      { url: 'https://www.youtube.com/shorts/yTW1FWNR01M', title: { ar: 'جولة حول سيارة رينو اختبارية خضراء', en: 'A walk around a green Renault concept car' } },
      { url: 'https://www.tiktok.com/@hasan_kutbi/video/7723002969788108038', handle: 'hasan_kutbi', title: { ar: 'جولة ليلية حول تانك 700', en: 'A night walk around the Tank 700' } },
    ],
    moments: [
      { ar: 'فتح الكبوت وشرح المحرك', en: 'The bonnet up and the engine explained' },
      { ar: 'أول دعسة على الطريق', en: 'The first press of the pedal on the road' },
      { ar: 'مقارنة فئتين من السيارة نفسها', en: 'Two trims of the same car compared' },
      { ar: 'تفصيلة في المقصورة ما تتوقعها', en: 'A cabin detail you would not expect' },
    ],
    requirements: [
      { ar: 'اسم السيارة وموديلها وفئتها في أول الشاشة.', en: 'The car’s name, year and trim at the start.' },
      { ar: 'لقطة للسيارة كاملة ولقطة للتفصيلة اللي يتكلم عنها.', en: 'One shot of the whole car and one of the detail he is talking about.' },
      { ar: 'صوت المحرك طبيعي بلا موسيقى فوقه.', en: 'The engine’s natural sound, with no music over it.' },
      { ar: 'أي رقم أداء يُكتب كما ذكره في المراجعة.', en: 'Any performance figure written as he gives it in the review.' },
    ],
    avoid: [
      { ar: 'لوحات السيارات الظاهرة: غطّها قبل النشر.', en: 'Readable number plates: cover them before posting.' },
      { ar: 'مشاهد التهور أو تجاوز السرعة.', en: 'Reckless driving or speeding.' },
      { ar: 'المقارنة بسيارة ما وردت في المراجعة.', en: 'Comparing with a car that is not in the review.' },
    ],
    publishing: [
      { ar: 'وسم باسم الشركة وموديل السيارة، ولا تزد على خمسة وسوم.', en: 'Tag the make and the model, with no more than five hashtags.' },
      { ar: 'ثلاثة مقاطع كحد أعلى من المراجعة الواحدة.', en: 'Three clips at most from one review.' },
    ],
    seconds: [20, 60],
    questions: [
      { q: { ar: 'أقدر أستخدم صوت محرك من فيديو ثانٍ؟', en: 'Can I use engine sound from another video?' }, a: { ar: 'لا. الصوت لازم يكون للسيارة نفسها ومن المراجعة نفسها.', en: 'No. The sound has to be of the same car and from the same review.' } },
      { q: { ar: 'السيارات القديمة تدخل في الحملة؟', en: 'Do older cars count?' }, a: { ar: 'نعم، قناته فيها آلاف الفيديوهات. السيارات الكلاسيكية تلقى جمهورها دائماً.', en: 'Yes. His channel holds thousands of videos, and classic cars always find their audience.' } },
      { q: { ar: 'هل أذكر سعر السيارة؟', en: 'Should I mention the price?' }, a: { ar: 'فقط إذا ذكره حسن، واكتب معه تاريخ المراجعة لأن الأسعار تتغير.', en: 'Only if Hassan does, and with the date of the review, because prices change.' } },
    ],
  },
  {
    isDemo: true, id: 'demo-08', slug: 'mohamed-adnan-football', status: 'open', field: 'sports',
    creator: {
      name: { ar: 'محمد عدنان', en: 'Mohamed Adnan' }, handle: 'mohdadnan23',
      avatar: 'https://www.tiktok.com/@mohdadnan23/video/7589998554748423445',
      accounts: [
        { platform: 'youtube', url: 'https://www.youtube.com/@mohdadnan23', label: '@mohdadnan23' },
        { platform: 'tiktok', url: 'https://www.tiktok.com/@mohdadnan23', label: '@mohdadnan23' },
        { platform: 'instagram', url: 'https://www.instagram.com/mohdadnan23/', label: '@mohdadnan23' },
      ],
      knownFor: { ar: 'يحكي تاريخ كرة القدم كقصص، ويحلّل ويتوقع ويتحدى، ويقابل أساطير اللعبة.', en: 'He tells football history as stories, analyses, predicts, takes dares, and meets legends of the game.' },
    },
    title: { ar: 'أغرب وأقوى قصص كرة القدم', en: 'Football’s strangest and strongest stories' },
    summary: { ar: 'قصة لاعب أو معلومة تخلي النقاش يشتعل.', en: 'A player’s story or a fact that starts an argument.' },
    about: {
      ar: 'مقاطع الأهداف في كل مكان. المطلوب هنا القصة اللي وراها: ليش انتقل، وكيف خسروا، ومين توقعها. رأي واضح يخلي الناس ترد في التعليقات.',
      en: 'Goals are everywhere. What we want is the story behind them: why he moved, how they lost, who saw it coming. A clear opinion that makes people answer in the comments.',
    },
    rate: 600, total: 2_500_000, remaining: 1_460_000, platforms: ['tiktok', 'instagram', 'youtube'],
    cover: { url: 'https://www.youtube.com/watch?v=5P6U_PWsAU4', frame: 'official', focus: [18, 38] },
    clips: [
      { url: 'https://www.tiktok.com/@mohdadnan23/video/7589998554748423445', title: { ar: 'محمد عدنان يلتقي زين الدين زيدان', en: 'Mohamed Adnan meets Zinedine Zidane' } },
      { url: 'https://www.youtube.com/shorts/t_x1HJx6BVw', title: { ar: 'محمد يحكي قصة ركلات ترجيح ألمانيا وفرنسا', en: 'Mohamed tells the Germany v France shoot-out story' } },
      { url: 'https://www.youtube.com/shorts/ZP3zWHtTyHM', frame: 'middle', title: { ar: 'روبرتو كارلوس يقيّم أقوى المسددين مع محمد', en: 'Roberto Carlos rates powerful shooters with Mohamed' } },
      { url: 'https://www.tiktok.com/@mohdadnan23/video/7722573933509102900', title: { ar: 'محمد يتكلم عن مانشستر سيتي وأرقام هالاند', en: 'Mohamed talks about Man City and Haaland’s numbers' } },
    ],
    moments: [
      { ar: 'معلومة كروية ما سمعها أغلب الجمهور', en: 'A football fact most fans have never heard' },
      { ar: 'توقع جريء قبل مباراة كبيرة', en: 'A bold prediction before a big match' },
      { ar: 'مقارنة لاعبين تقسم التعليقات', en: 'Two players compared, and the comments split' },
      { ar: 'لحظة من لقاء مع أسطورة', en: 'A moment from meeting a legend' },
    ],
    requirements: [
      { ar: 'السؤال أو المعلومة مكتوبة على الشاشة من أول ثانية.', en: 'The question or the fact on screen from the first second.' },
      { ar: 'أسماء اللاعبين والأندية صحيحة إملائياً.', en: 'Players’ and clubs’ names spelled correctly.' },
      { ar: 'القصة كاملة: بداية، ومفاجأة، وخلاصة.', en: 'A whole story: a start, a surprise, and a point.' },
      { ar: 'حساب @mohdadnan23 في الوصف.', en: 'The account @mohdadnan23 in the caption.' },
    ],
    avoid: [
      { ar: 'لقطات المباريات نفسها: حقوقها للناقل الرسمي.', en: 'Match footage: its rights belong to the broadcaster.' },
      { ar: 'أي مقطع يظهر فيه شعار مراهنات.', en: 'Any clip that shows a betting logo.' },
      { ar: 'الإساءة لجمهور أو لاعب أو نادٍ.', en: 'Insulting fans, a player or a club.' },
    ],
    publishing: [
      { ar: 'مقاطع التوقعات تُنشر قبل المباراة، لا بعدها.', en: 'Post predictions before the match, not after it.' },
      { ar: 'ثبّت تعليقاً يسأل المتابعين عن رأيهم.', en: 'Pin a comment that asks viewers for their opinion.' },
    ],
    seconds: [15, 60],
    questions: [
      { q: { ar: 'أقدر أضيف هدفاً من المباراة للتوضيح؟', en: 'Can I add a goal from the match to explain?' }, a: { ar: 'لا. لقطات المباريات محمية وتعرّض المقطع للحذف. رسم بسيط أو صورة من فيديو محمد تكفي.', en: 'No. Match footage is protected and gets clips taken down. A simple drawing or a still from Mohamed’s video is enough.' } },
      { q: { ar: 'هل المقاطع عن الدوري السعودي مطلوبة؟', en: 'Do you want clips about the Saudi league?' }, a: { ar: 'نعم، وأي بطولة يتكلم عنها محمد. اختر ما يهم جمهور حسابك.', en: 'Yes, and any competition Mohamed talks about. Choose what your own audience cares about.' } },
      { q: { ar: 'توقعه طلع خطأ، أحذف المقطع؟', en: 'His prediction was wrong. Should I delete the clip?' }, a: { ar: 'لا، اتركه. الحذف يوقف احتساب المشاهدات، والنقاش بعد المباراة يفيد المقطع.', en: 'No, leave it. Deleting it stops its views from counting, and the talk after the match helps the clip.' } },
    ],
  },
  {
    isDemo: true, id: 'demo-09', slug: 'noor-stars-moments', status: 'open', field: 'lifestyle',
    creator: {
      name: { ar: 'نور ستارز', en: 'Noor Stars' }, handle: 'noorstars',
      avatar: { url: 'https://www.youtube.com/watch?v=2xrOO4hvFhE', frame: 'start', focus: [50, 31] },
      accounts: [
        { platform: 'youtube', url: 'https://www.youtube.com/@noorstars', label: '@noorstars' },
        { platform: 'instagram', url: 'https://www.instagram.com/noorstars/', label: '@noorstars' },
        { platform: 'tiktok', url: 'https://www.tiktok.com/@noorstars', label: '@noorstars' },
      ],
      knownFor: { ar: 'تحديات وتخمينات مع العائلة والأصدقاء، ويوميات وسفر ومواقف مضحكة.', en: 'Challenges and guessing games with family and friends, daily life, travel and funny moments.' },
    },
    title: { ar: 'أبرز المواقف والتجارب مع نور ستارز', en: 'The best moments and tries with Noor Stars' },
    summary: { ar: 'تحديات، ومواقف مضحكة، ويوميات خفيفة.', en: 'Challenges, funny moments and light daily life.' },
    about: {
      ar: 'محتوى نور يمشي على العفوية: ضحكة، وعقاب، وردّ سريع بين الصديقات. اختر موقفاً يشبه حياة اللي يتابعها، وخلّه خفيفاً وسريعاً.',
      en: 'Noor’s videos run on spontaneity: a laugh, a forfeit, a quick comeback between friends. Pick a moment her viewers know from their own lives, and keep it light and fast.',
    },
    rate: 700, total: 3_500_000, remaining: 2_170_000, platforms: ['tiktok', 'instagram', 'youtube'],
    cover: { url: 'https://www.youtube.com/watch?v=2xrOO4hvFhE', frame: 'end', focus: [51, 35] },
    clips: [
      { url: 'https://www.youtube.com/shorts/ao4wzusS3_A', title: { ar: 'نور تسمّعنا صوت الجمهور المغربي في الملعب', en: 'Noor shares the sound of Moroccan fans' } },
      { url: 'https://www.youtube.com/shorts/4cXVnrVRJ3A', frame: 'end', title: { ar: 'نور تجرّب أداة تقطيع البطيخ', en: 'Noor tries out a watermelon slicer' } },
      { url: 'https://www.youtube.com/shorts/3ut0VhowHYI', frame: 'end', title: { ar: 'روتين نور الصباحي في الطيارة', en: 'Noor’s morning routine on a plane' } },
    ],
    moments: [
      { ar: 'عقاب الخاسر في التحدي', en: 'The loser’s forfeit in a challenge' },
      { ar: 'تخمين غلط قلب الجو ضحك', en: 'A wrong guess that made everyone laugh' },
      { ar: 'تجربة منتج أو فكرة لأول مرة', en: 'Trying a product or an idea for the first time' },
      { ar: 'موقف عائلي يشبه بيوتنا', en: 'A family moment that feels like home' },
    ],
    requirements: [
      { ar: 'إيقاع سريع: لقطة جديدة كل ثلاث ثوانٍ تقريباً.', en: 'A quick pace: a new shot about every three seconds.' },
      { ar: 'ألوان الفيديو الأصلية كما هي، بلا فلاتر على الوجه.', en: 'The video’s own colors, with no filters on faces.' },
      { ar: 'نص خفيف على الشاشة يشرح الموقف لمن دخل من النص.', en: 'A short line on screen for people who arrive midway.' },
      { ar: 'حساب @noorstars في الوصف.', en: 'The account @noorstars in the caption.' },
    ],
    avoid: [
      { ar: 'التعليق على شكل أي شخص أو لبسه.', en: 'Comments on anyone’s looks or clothes.' },
      { ar: 'التلميح إلى خلافات أو أخبار شخصية.', en: 'Hinting at disputes or private news.' },
      { ar: 'لقطات الأطفال دون ظهور أهلهم في المشهد نفسه.', en: 'Shots of children without their family in the same scene.' },
      { ar: 'الفيديوهات الإعلانية للعلامات التجارية.', en: 'Her sponsored videos for brands.' },
    ],
    publishing: [
      { ar: 'اختر غلافاً من المقطع نفسه، بلا سهام ولا وجوه مضافة.', en: 'Choose a cover from the clip itself, with no arrows or added faces.' },
      { ar: 'اترك يومين على الأقل بين مقطعين من الفيديو نفسه.', en: 'Leave at least two days between two clips of the same video.' },
    ],
    seconds: [15, 45],
    questions: [
      { q: { ar: 'هل الحملة للكليبرز من البنات فقط؟', en: 'Is this only for women clippers?' }, a: { ar: 'لا، مفتوحة للجميع. المهم أن يناسب المقطع جمهور حسابك.', en: 'No, it is open to everyone. What matters is that the clip suits your audience.' } },
      { q: { ar: 'أقدر أستخدم تيك توك فقط؟', en: 'Can I use TikTok only?' }, a: { ar: 'نعم، منصة واحدة تكفي. ونشر المقطع نفسه على أكثر من منصة يُسلَّم كل رابط وحده.', en: 'Yes, one platform is enough. If you post on several, hand in each link by itself.' } },
      { q: { ar: 'وش اللي يخلي المقطع ينرفض هنا؟', en: 'What gets a clip rejected here?' }, a: { ar: 'موقف مقصوص قبل ما يكتمل، أو عنوان يوحي بشيء ما صار.', en: 'A moment cut before it ends, or a title that hints at something that did not happen.' } },
    ],
  },
];
