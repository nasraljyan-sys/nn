import { useApp } from '@/app/state';
import { Head, Rail, Section } from './base';

/** Who a clip campaign suits: six kinds of long content, each with a picture of it. */
export function Audience() {
  const { t } = useApp();
  const kinds: { img: string; alt: string; title: string; text: string }[] = [
    { img: 'wide', alt: t('مذيع وضيف في استوديو بودكاست', 'A host and a guest in a podcast studio'), title: t('بودكاست وبرامج', 'Podcasts and shows'), text: t('أقوى لحظات الحلقة تصل مقاطع قصيرة إلى من لم يسمع بالبرنامج بعد.', 'The strongest moments of an episode reach people who have not heard of the show yet.') },
    { img: 'w-studio', alt: t('صانع محتوى يحاور ضيفه أمام الكاميرا', 'A creator talking with a guest in front of a camera'), title: t('مشاهير وصنّاع محتوى', 'Public figures and creators'), text: t('بثوثك ولقاءاتك تُنشر مقاطع على حسابات كثيرة غير حسابك.', 'Your streams and interviews are posted as clips on many accounts besides your own.') },
    { img: 'w-burger', alt: t('برجر على طبق خشبي مع بطاطس ومشروب', 'A burger on a wooden plate with fries and a drink'), title: t('مطاعم ومقاهٍ', 'Restaurants and cafés'), text: t('افتتاح فرع أو طبق جديد، يُعرض كما يراه الزائر في أول مرة.', 'A new branch or a new dish, shown the way a first-time visitor sees it.') },
    { img: 'w-football', alt: t('كرة في الهواء باتجاه المرمى في ملعب مضاء', 'A ball in the air near the goal in a floodlit stadium'), title: t('رياضة وفعاليات', 'Sport and events'), text: t('هدف، وموقف طريف، ولحظة تتويج: كل واحدة منها مقطع قائم بذاته.', 'A goal, a funny moment, a trophy lifted: each one stands as a clip of its own.') },
    { img: 'w-desert', alt: t('سيارة دفع رباعي على الكثبان عند الغروب', 'An off-road car on the dunes at sunset'), title: t('سياحة ورحلات', 'Travel and trips'), text: t('مشاهد المكان والطريق إليه، تجعل المتابع يسأل: أين هذا؟', 'The place and the road to it, in scenes that make people ask where this is.') },
    { img: 'w-phone', alt: t('هاتف على منصة مضيئة يعرض رسماً بيانياً', 'A phone on a lit stand showing a chart'), title: t('تقنية وتطبيقات', 'Tech and apps'), text: t('ميزة واحدة في كل مقطع، تُجرَّب أمام المشاهد بدل أن تُقرأ عليه.', 'One feature per clip, tried in front of the viewer rather than read out.') },
  ];
  return (
    <Section id="audience">
      {(h) => (
        <div className="shell">
          <Head id={h} badge={t('لمن؟', 'Who it is for')} title={t('لكل من لديه محتوى يستحق أن يُشاهَد', 'For anyone with something worth watching')} sub={<span className="block text-balance">{t('يكفي تسجيل طويل تملك حقوقه. وهذه ست فئات يناسبها هذا الأسلوب.', 'All it takes is a long recording that you hold the rights to. These six kinds suit it best.')}</span>} />
          <Rail className="mt-10 lg:mt-14" grid="lg:grid-cols-3 lg:gap-x-6 lg:gap-y-6" label={t('الفئات', 'Kinds of content')} items={kinds.map((x, i) => (
            <article key={x.title} data-reveal className="flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface">
              <div className="grid flex-1 content-start px-5 pt-5 pb-6 md:px-6 md:pt-6">
                <span aria-hidden="true" dir="ltr" className="justify-self-start text-[15px] leading-6 text-muted tabular-nums">(0{i + 1})</span>
                <h3 className="h-item mt-1">{x.title}</h3>
                <p className="mt-2 text-[15px] leading-[1.75] text-muted text-pretty">{x.text}</p>
              </div>
              <img src={`./media/${x.img}.jpg`} alt={x.alt} width={1280} height={720} loading="lazy" decoding="async" className="aspect-video w-full object-cover" />
            </article>
          ))} />
        </div>
      )}
    </Section>
  );
}
