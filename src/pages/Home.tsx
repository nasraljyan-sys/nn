import { ArrowLeft, Check, ChevronDown, Megaphone, Mic, Podcast } from "lucide-react";
import HeroVisual from "../components/HeroVisual";
import Section from "../components/Section";

/* Steps layout adapted from the "How It Works Steps" block on 21st.dev (ln-dev7/how-it-works-09). */
const steps = [
  { n: "1", title: "ترسل محتواك", body: "حلقة، بث، مقابلة أو أي فيديو طويل تملك حق استخدامه. تشاركنا الرابط وتحدد المواد المصرّح باستخدامها." },
  { n: "2", title: "نتفق على الجمهور والميزانية", body: "نحدد معك هدف الحملة، والجمهور اللي تبغى توصله، والمنصات، والميزانية المناسبة." },
  { n: "3", title: "ندير المقاطع من الإعداد إلى النشر", body: "صناع مقاطع مشاركون في حملتك يجهزون المقاطع، ونراجعها معك قبل النشر، ثم ندير نشرها." },
  { n: "4", title: "نسلّمك تقرير الحملة", body: "تقرير واضح بالمقاطع المنشورة وأدائها مقارنةً بالهدف اللي اتفقنا عليه." },
];

const audiences = [
  { icon: Mic, title: "مؤثر يبغى يوزّع محتواه", body: "عندك بثوث وفيديوهات طويلة، وتبغى أفضل ما فيها يوصل لجمهور ما يتابع الفيديو الكامل." },
  { icon: Podcast, title: "صاحب بودكاست", body: "في كل حلقة لحظات تستاهل تنتشر لوحدها. نبرزها في مقاطع قصيرة ترجّع المشاهد للحلقة." },
  { icon: Megaphone, title: "علامة تجارية", body: "عندكم مقابلات، ندوات أو فيديوهات طويلة جاهزة. نعيد استخدامها في مقاطع بدل ما تبقى في الأرشيف." },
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

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section id="top" aria-labelledby="hero-title" className="pt-12 pb-20 sm:pt-16 sm:pb-24 lg:pt-20">
        <div className="container-x grid items-center gap-14 lg:grid-cols-2 lg:gap-12">
          <div>
            <p className="eyebrow">وكالة مقاطع قصيرة للمؤثرين والبودكاست والعلامات</p>
            <h1 id="hero-title" className="mt-3 text-4xl leading-[1.25] font-bold text-balance sm:text-5xl sm:leading-[1.2] lg:text-[3.5rem]">
              خلّ محتواك الطويل يوصل أبعد
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted sm:text-xl">
              نحوّل حلقاتك وبثوثك إلى مقاطع قصيرة، وندير نشرها عبر صناع مقاطع مختارين لحملتك.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#request-campaign" className="btn btn-primary min-h-14 px-8 text-lg">
                اطلب حملة
                <ArrowLeft aria-hidden="true" className="size-5" />
              </a>
              <a href="#join-publisher" className="btn btn-secondary min-h-14 px-8 text-lg">
                انضم كناشر
              </a>
            </div>
            <p className="mt-5 text-sm text-muted">
              ننشر على <span dir="ltr">TikTok</span> و<span dir="ltr">Instagram Reels</span> و
              <span dir="ltr">YouTube Shorts</span> بحسب ما نتفق عليه لكل حملة.
            </p>
          </div>
          <HeroVisual />
        </div>
      </section>

      {/* How we work */}
      <Section id="how" tone="surface" eyebrow="كيف نشتغل" title="أربع خطوات من محتواك الطويل إلى تقرير الحملة">
        <ol className="relative grid gap-10 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          <div aria-hidden="true" className="absolute inset-x-0 top-6 hidden h-px bg-line lg:block" />
          {steps.map((s) => (
            <li key={s.n} className="relative flex gap-4 lg:flex-col">
              <span className="relative z-10 flex size-12 shrink-0 items-center justify-center rounded-full border border-brand/30 bg-brand-soft text-lg font-bold text-brand tabular-nums">
                {s.n}
              </span>
              <div>
                <h3 className="text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-[0.98rem] text-muted">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      {/* Who it's for */}
      <Section id="who" eyebrow="لمن الخدمة" title="لكل من عنده محتوى طويل يستاهل يوصل">
        <ul className="grid gap-5 md:grid-cols-3">
          {audiences.map(({ icon: Icon, title, body }) => (
            <li key={title} className="rounded-2xl border border-line bg-surface p-6 sm:p-7">
              <span className="flex size-12 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Icon aria-hidden="true" className="size-6" />
              </span>
              <h3 className="mt-5 text-xl font-semibold">{title}</h3>
              <p className="mt-2 text-muted">{body}</p>
            </li>
          ))}
        </ul>
      </Section>

      {caseStudies.length > 0 && (
        <Section id="work" tone="surface" eyebrow="من أعمالنا" title="حملات اشتغلنا عليها">
          <ul className="grid gap-5 md:grid-cols-3">
            {caseStudies.map((c) => (
              <li key={c.client} className="rounded-2xl border border-line bg-bg p-6">
                <h3 className="text-lg font-semibold">{c.client}</h3>
                <p className="mt-2 text-muted">{c.summary}</p>
                <p className="mt-4 font-semibold text-brand">{c.result}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* Client path / publisher path */}
      <Section id="paths" tone="surface" eyebrow="مساران" title="اختر المسار اللي يناسبك">
        <div className="grid gap-5 md:grid-cols-2">
          {paths.map((p) => (
            <article
              key={p.id}
              className={`flex flex-col rounded-3xl border p-7 sm:p-9 ${p.primary ? "border-ink bg-ink text-white" : "border-line bg-bg"}`}
            >
              <p className={`text-sm font-semibold ${p.primary ? "text-white/70" : "text-brand"}`}>{p.label}</p>
              <h3 className="mt-2 text-2xl font-bold">{p.title}</h3>
              <ul className="mt-6 flex flex-1 flex-col gap-3">
                {p.points.map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <Check aria-hidden="true" className={`mt-1 size-5 shrink-0 ${p.primary ? "text-white" : "text-brand"}`} />
                    <span className={p.primary ? "text-white/90" : "text-ink"}>{point}</span>
                  </li>
                ))}
              </ul>
              <a
                href={p.href}
                className={`btn mt-8 self-start ${p.primary ? "bg-white text-ink hover:bg-white/90" : "btn-primary"}`}
              >
                {p.cta}
                <ArrowLeft aria-hidden="true" className="size-5" />
              </a>
            </article>
          ))}
        </div>
      </Section>

      {/* FAQ */}
      <Section id="faq" eyebrow="أسئلة شائعة" title="أسئلة تتكرر قبل بداية أي حملة">
        <div className="max-w-3xl divide-y divide-line rounded-2xl border border-line bg-surface">
          {faqs.map((f) => (
            <details key={f.q} className="group px-5 sm:px-7">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <p className="pb-6 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </Section>

      {/* Closing CTA */}
      <section aria-labelledby="cta-title" className="pb-24">
        <div className="container-x">
          <div className="rounded-3xl bg-brand px-6 py-14 text-center text-on-brand sm:px-12">
            <h2 id="cta-title" className="text-3xl font-bold text-balance sm:text-4xl">
              جاهز تبدأ؟ أرسل لنا محتواك
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-white/90">
              عبّ النموذج في دقيقتين، وفريقنا يراجع التفاصيل ويتواصل معك.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <a href="#request-campaign" className="btn min-h-14 bg-white px-8 text-lg text-ink hover:bg-white/90">
                اطلب حملة
              </a>
              <a href="#join-publisher" className="btn min-h-14 border border-white/60 px-8 text-lg text-white hover:bg-white/10">
                انضم كناشر
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
