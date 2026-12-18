import { ArrowLeft, ArrowUpLeft, Check, FileBarChart, Megaphone, Mic, Plus, Podcast, Scissors, Target, Upload } from "lucide-react";
import HeroVisual from "../components/HeroVisual";
import Section from "../components/Section";
import TikTokClip, { type Clip } from "../components/TikTokClip";

/* Steps adapted from the "How It Works Steps" block on 21st.dev (ln-dev7/how-it-works-09). */
const steps = [
  { n: "01", icon: Upload, title: "ترسل محتواك", body: "حلقة، بث، مقابلة أو أي فيديو طويل تملك حق استخدامه. تشاركنا الرابط وتحدد المواد المصرّح باستخدامها." },
  { n: "02", icon: Target, title: "نتفق على الجمهور والميزانية", body: "نحدد معك هدف الحملة، والجمهور اللي تبغى توصله، والمنصات، والميزانية المناسبة." },
  { n: "03", icon: Scissors, title: "ندير المقاطع من الإعداد إلى النشر", body: "صناع مقاطع مشاركون في حملتك يجهزون المقاطع، ونراجعها معك قبل النشر، ثم ندير نشرها." },
  { n: "04", icon: FileBarChart, title: "نسلّمك تقرير الحملة", body: "تقرير واضح بالمقاطع المنشورة وأدائها مقارنةً بالهدف اللي اتفقنا عليه." },
];

const audiences = [
  { icon: Mic, label: "للمؤثرين", title: "مؤثر يبغى يوزّع محتواه", body: "عندك بثوث وفيديوهات طويلة، وتبغى أفضل ما فيها يوصل لجمهور ما يتابع الفيديو الكامل." },
  { icon: Podcast, label: "للبودكاست", title: "صاحب بودكاست", body: "في كل حلقة لحظات تستاهل تنتشر لوحدها. نبرزها في مقاطع قصيرة ترجّع المشاهد للحلقة." },
  { icon: Megaphone, label: "للعلامات", title: "علامة تجارية", body: "عندكم مقابلات، ندوات أو فيديوهات طويلة جاهزة. نعيد استخدامها في مقاطع بدل ما تبقى في الأرشيف." },
];

const paths = [
  {
    id: "client",
    label: "للعملاء",
    title: "عندك محتوى طويل",
    points: ["ترسل المحتوى وتحدد الهدف", "توافق على المقاطع قبل نشرها", "تستلم تقرير الأداء في نهاية الحملة"],
    cta: "اطلب حملة",
    href: "#request-campaign",
    primary: true,
  },
  {
    id: "publisher",
    label: "للناشرين",
    title: "تصنع مقاطع قصيرة",
    points: ["تقدّم طلب انضمام بحسابك وأعمالك", "يراجع الفريق طلبك", "نتواصل معك عند توفر حملة تناسبك"],
    cta: "انضم كناشر",
    href: "#join-publisher",
    primary: false,
  },
];

const faqs = [
  {
    q: "وش نوع المحتوى المناسب؟",
    a: "أي محتوى طويل فيه كلام أو لحظات واضحة: حلقات بودكاست، بثوث مباشرة، مقابلات، ندوات وفيديوهات يوتيوب. الشرط إنك تملك حق استخدامه، ونتفق معك مسبقًا على المواد المصرّح باستخدامها في الحملة.",
  },
  {
    q: "من ينشر المقاطع؟",
    a: "صناع مقاطع مشاركون في حملتك، نختارهم بما يناسب محتواك وجمهورك. النشر يكون على TikTok وInstagram Reels وYouTube Shorts بحسب ما يُتفق عليه لكل حملة.",
  },
  {
    q: "من يوافق على المقاطع قبل النشر؟",
    a: "نتفق معك في بداية الحملة على ضوابط المحتوى وطريقة الموافقة. فريق Clip Mode يدير مراجعة المقاطع، وما يُنشر شيء خارج اللي اتفقنا عليه معك.",
  },
  {
    q: "كيف تتحدد التكلفة؟",
    a: "ما عندنا سعر واحد لكل الحملات. التكلفة تتحدد حسب هدفك، وحجم المحتوى، وعدد المقاطع والمنصات، ومدة الحملة. بعد ما نراجع طلبك نرسل لك عرضًا واضحًا قبل أي التزام.",
  },
  {
    q: "كيف تُقاس النتائج؟",
    a: "نحدد معك مؤشرات النجاح قبل انطلاق الحملة بحسب هدفك، مثل المشاهدات والتفاعل. وفي نهاية الحملة نسلّمك تقريرًا بأداء المقاطع المنشورة مقابل هذه المؤشرات.",
  },
];

/*
  Case studies, client logos and result numbers are shown only when real,
  approved data is added here. The section stays hidden while this list is empty.
*/
const caseStudies: { client: string; summary: string; result: string }[] = [];

/*
  Real clips, shown through TikTok's own player. Add only clips you have the right to show.
  To add one: copy the video link and put the number at its end in `id`.
*/
const clips: Clip[] = [
  {
    id: "7712607446442806529",
    handle: "@wa3y.3",
    url: "https://www.tiktok.com/@wa3y.3/video/7712607446442806529",
    label: "مقطع قصير",
  },
];

const contentTypes = ["حلقات بودكاست", "بثوث مباشرة", "مقابلات", "ندوات ولقاءات", "فيديوهات يوتيوب", "حوارات المؤسسين", "جلسات أسئلة وأجوبة"];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section id="top" aria-labelledby="hero-title" className="relative overflow-hidden pt-14 pb-20 sm:pt-20 sm:pb-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[42rem]"
          style={{ background: "radial-gradient(60% 55% at 50% 0%, rgba(86,66,230,0.38) 0%, rgba(86,66,230,0.08) 55%, transparent 100%)" }}
        />
        <div className="container-x relative text-center">
          <p className="mx-auto inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-sm font-medium text-muted">
            <span aria-hidden="true" className="size-2 rounded-full bg-accent" />
            وكالة مقاطع قصيرة للمؤثرين والبودكاست والعلامات
          </p>
          <h1 id="hero-title" className="mx-auto mt-7 max-w-4xl text-[2.75rem] leading-[1.2] font-bold text-balance sm:text-7xl sm:leading-[1.15] lg:text-[5.5rem]">
            خلّ محتواك الطويل <span className="text-gradient">يوصل أبعد</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted sm:text-xl">
            نحوّل حلقاتك وبثوثك إلى مقاطع قصيرة، وندير نشرها عبر صناع مقاطع مختارين لحملتك.
          </p>
          <div className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <a href="#request-campaign" className="btn btn-primary min-h-14 py-1.5 ps-8 pe-2.5 text-lg">
              اطلب حملة
              <span className="btn-arrow size-10">
                <ArrowUpLeft aria-hidden="true" className="size-5" />
              </span>
            </a>
            <a href="#join-publisher" className="btn btn-secondary min-h-14 px-8 text-lg">
              انضم كناشر
              <ArrowUpLeft aria-hidden="true" className="size-5" />
            </a>
          </div>
          <p className="mt-6 text-sm text-muted">
            ننشر على <span dir="ltr">TikTok</span> و<span dir="ltr">Instagram Reels</span> و
            <span dir="ltr">YouTube Shorts</span> بحسب ما نتفق عليه لكل حملة.
          </p>
        </div>
        <div className="container-x relative mt-14 sm:mt-20">
          <HeroVisual />
        </div>
      </section>

      {/* Content types strip */}
      <div className="relative overflow-hidden border-y border-line bg-surface py-5" dir="ltr">
        <p className="sr-only" dir="rtl">
          نشتغل على: {contentTypes.join("، ")}.
        </p>
        <div aria-hidden="true" className="marquee-track flex w-max gap-10" dir="rtl">
          {[0, 1].map((copy) => (
            <ul key={copy} className="flex shrink-0 items-center gap-10">
              {contentTypes.map((t) => (
                <li key={t} className="flex items-center gap-10 text-lg font-bold whitespace-nowrap text-muted">
                  {t}
                  <span className="size-2 rotate-45 bg-accent" />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>

      {/* Real clips */}
      {clips.length > 0 && (
        <Section
          id="clips"
          eyebrow="نماذج مقاطع"
          title={
            <>
              شوف <span className="text-gradient">المقطع</span> قبل ما تقرأ عنه
            </>
          }
          lead="مقاطع قصيرة حقيقية تشتغل مباشرة من TikTok."
        >
          <ul className={`grid gap-5 ${clips.length === 1 ? "mx-auto max-w-xs" : "mx-auto max-w-xs sm:max-w-none sm:grid-cols-2 lg:grid-cols-4"}`}>
            {clips.map((clip) => (
              <li key={clip.id}>
                <TikTokClip clip={clip} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* How we work */}
      <Section
        id="how"
        eyebrow="كيف نشتغل"
        title={
          <>
            أربع خطوات من محتواك الطويل إلى <span className="text-gradient">تقرير الحملة</span>
          </>
        }
      >
        <ol className="card grid overflow-hidden md:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ n, icon: Icon, title, body }) => (
            <li key={n} className="border-b border-line p-6 last:border-b-0 sm:p-7 md:border-e md:[&:nth-child(2n)]:border-e-0 md:[&:nth-last-child(-n+2)]:border-b-0 lg:border-b-0 lg:[&:nth-child(2n)]:border-e lg:last:border-e-0">
              <div className="flex items-center justify-between">
                <Icon aria-hidden="true" className="size-6 text-accent" />
                <span dir="ltr" className="text-sm font-semibold text-muted tabular-nums">
                  {n}
                </span>
              </div>
              <h3 className="mt-6 text-xl font-bold">{title}</h3>
              <p className="mt-3 text-[0.98rem] text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Who it's for */}
      <Section id="who" eyebrow="لمن الخدمة" title="لكل من عنده محتوى طويل يستاهل يوصل">
        <ul className="grid gap-4 md:grid-cols-3">
          {audiences.map(({ icon: Icon, label, title, body }) => (
            <li key={title} className="card flex flex-col p-6 sm:p-8">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-accent">{label}</span>
                <Icon aria-hidden="true" className="size-6 text-muted" />
              </div>
              <h3 className="mt-6 text-2xl leading-snug font-bold">{title}</h3>
              <p className="mt-3 flex-1 text-muted">{body}</p>
              <a href="#request-campaign" className="mt-6 inline-flex min-h-11 items-center gap-2 self-start font-semibold text-ink transition-colors hover:text-accent">
                اطلب حملة
                <ArrowLeft aria-hidden="true" className="size-4 text-accent" />
              </a>
            </li>
          ))}
        </ul>
      </Section>

      {caseStudies.length > 0 && (
        <Section id="work" eyebrow="من أعمالنا" title="حملات اشتغلنا عليها">
          <ul className="grid gap-4 md:grid-cols-3">
            {caseStudies.map((c) => (
              <li key={c.client} className="card p-6">
                <h3 className="text-lg font-semibold">{c.client}</h3>
                <p className="mt-2 text-muted">{c.summary}</p>
                <p className="mt-4 font-semibold text-accent">{c.result}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* Client path / publisher path */}
      <Section
        id="paths"
        eyebrow="مساران"
        title={
          <>
            اختر <span className="text-gradient">المسار</span> اللي يناسبك
          </>
        }
      >
        <div className="grid gap-4 md:grid-cols-2">
          {paths.map((p) => (
            <article
              key={p.id}
              className={`card relative flex flex-col p-7 sm:p-9 ${p.primary ? "border-brand-strong/70 shadow-[0_30px_80px_-40px_rgba(86,66,230,0.9)]" : ""}`}
              style={p.primary ? { background: "linear-gradient(180deg, rgba(86,66,230,0.16) 0%, var(--color-surface) 60%)" } : undefined}
            >
              <p className="text-sm font-semibold text-accent">{p.label}</p>
              <h3 className="mt-3 text-3xl font-bold">{p.title}</h3>
              <ul className="mt-7 flex flex-1 flex-col gap-3.5 border-t border-line pt-7">
                {p.points.map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <Check aria-hidden="true" className="mt-1 size-5 shrink-0 text-accent" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <a href={p.href} className={`btn mt-9 w-full ${p.primary ? "btn-primary" : "btn-secondary"}`}>
                {p.cta}
                <ArrowUpLeft aria-hidden="true" className="size-5" />
              </a>
            </article>
          ))}
        </div>
      </Section>

      {/* FAQ */}
      <section id="faq" aria-labelledby="faq-title" className="border-t border-line py-20 sm:py-28">
        <div className="container-x grid gap-10 lg:grid-cols-[4fr_7fr] lg:gap-16">
          <div>
            <p className="eyebrow">أسئلة شائعة</p>
            <h2 id="faq-title" className="section-title mt-4">
              أسئلة تتكرر قبل أي حملة
            </h2>
          </div>
          <div className="border-t border-line">
            {faqs.map((f) => (
              <details key={f.q} className="group border-b border-line">
                <summary className="flex min-h-18 cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <Plus aria-hidden="true" className="size-5 shrink-0 text-accent transition-transform duration-200 group-open:rotate-45" />
                </summary>
                <p className="pb-6 text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section aria-labelledby="cta-title" className="relative overflow-hidden border-t border-line py-24 sm:py-32">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(45% 60% at 50% 50%, rgba(86,66,230,0.32) 0%, transparent 100%)" }}
        />
        <div className="container-x relative text-center">
          <h2 id="cta-title" className="mx-auto max-w-3xl text-4xl leading-[1.25] font-bold text-balance sm:text-6xl sm:leading-[1.2]">
            محتواك جاهز. خلّه يوصل لكل مكان.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-lg text-muted">
            عبّ النموذج في دقيقتين، وفريقنا يراجع التفاصيل ويتواصل معك.
          </p>
          <div className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <a href="#request-campaign" className="btn btn-primary min-h-14 py-1.5 ps-8 pe-2.5 text-lg">
              اطلب حملة
              <span className="btn-arrow size-10">
                <ArrowUpLeft aria-hidden="true" className="size-5" />
              </span>
            </a>
            <a href="#join-publisher" className="btn btn-secondary min-h-14 px-8 text-lg">
              انضم كناشر
              <ArrowUpLeft aria-hidden="true" className="size-5" />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
