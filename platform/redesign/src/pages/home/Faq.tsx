import { useApp } from '@/app/state';
import { Icon } from '@/ui/icons';
import { useDemoAction } from '@/ui/kit';
import { Head, Section, TextLink, TileButton } from './base';
import { useOpenLists } from './FooterHooks';
import { ScrollTrigger } from './motion';
import { ContactButton } from './Requests';

/** The advertisers' questions, answered from the platform's own texts and rules. Open on wide screens, folding on phones. */
export function Faq() {
  const { t, href } = useApp();
  const demo = useDemoAction();
  const open = useOpenLists();
  const items: { q: string; a: string; link: string; to: string }[] = [
    { q: t('ما حملة المقاطع؟', 'What is a clip campaign?'), a: t('تسلّمنا محتواك الطويل، فيقصّه كليبرز معتمدون إلى مقاطع قصيرة وينشرونها من حساباتهم. يراجع شخص من فريقنا كل مقطع، وتُحاسَب على المشاهدات المعتمدة وحدها.', 'You hand us your long content. Approved clippers cut it into short clips and post them from their own accounts. Someone on our team reviews every clip, and only approved views are counted.'), link: t('شاهد خطوات العمل', 'See how it works'), to: href('home', 'process') },
    { q: t('كم تكلّف الحملة؟', 'What does a campaign cost?'), a: t('لا قائمة أسعار ثابتة. سعر الألف ورسوم الإدارة والحد الأدنى وسقف المقطع تُكتب في عرض حملتك، وتعتمدها قبل الإطلاق.', 'There is no fixed price list. The rate per thousand, the management fee, the minimum and the cap per clip are written in your offer, and you approve them before launch.'), link: t('احسب ميزانية تقريبية', 'Work out a rough budget'), to: href('home', 'pricing') },
    { q: t('كيف تُحتسب المشاهدات؟', 'How are views counted?'), a: t('نحتسب المشاهدات التي يعتمدها الفريق بعد قبول المقطع، بالسعر والحدود المكتوبة في شروط الحملة. ونحتسب الزيادة بين كل قراءة وما قبلها، فلا تُحتسب مشاهدة مرتين.', 'We count the views the team approves once a clip is accepted, at the rate and limits written in the campaign terms. Each reading adds only the increase since the one before, so no view is counted twice.'), link: t('شاهد حملة كاملة', 'See a full campaign'), to: href('campaign') },
    { q: t('من أين تأتي الأرقام؟ وماذا لو بدت غير طبيعية؟', 'Where do the numbers come from, and what if they look unusual?'), a: t('من المنصة مباشرة حين يتاح ذلك، وإلا يُدخلها المراجِع مع إثباتها. ويظهر بجانب كل رقم مصدره ووقت قراءته. أما الرقم غير الطبيعي فيفتح بلاغاً يوقف صرف مكافأة المقطع حتى يقرر فيه شخص.', 'Straight from the platform when that is possible. Otherwise the reviewer enters them with proof. The source and the time of reading appear beside every number. An unusual number opens a flag that holds that clip’s reward until a person decides.'), link: t('تعرّف على اللوحات', 'Look at the dashboards'), to: href('home', 'dashboards') },
    { q: t('من يراجع المقاطع؟ وهل أستطيع القبول والرفض بنفسي؟', 'Who reviews the clips, and can I accept or reject them myself?'), a: t('يراجعها فريق لقطة. وإن رغبت، نمنحك صلاحية القبول والرفض في حملتك. وعند التعارض يُعتمد قرار الوكالة، ويُسجَّل القراران.', 'The Laqta team reviews them. If you wish, we give you permission to accept and reject on your campaign. Where the two differ the agency’s decision stands, and both are recorded.'), link: t('كيف نحمي علامتك', 'How we protect your brand'), to: href('home', 'safety') },
    { q: t('هل يمكن أن تتجاوز المكافآت ميزانيتي؟', 'Can rewards go over my budget?'), a: t('لا. ما يُحتسب لا يتجاوز ميزانية المكافآت، وما زاد عنها من مشاهدات لا يُحتسب عليك.', 'No. What is counted never exceeds the rewards budget, and views beyond it are not charged to you.'), link: t('أمثلة على الميزانيات', 'See example budgets'), to: href('home', 'pricing') },
    { q: t('ماذا يحدث إن لم تُصرف الميزانية كاملة؟', 'What happens if the budget is not fully spent?'), a: t('تُسوّى الحملة عند إغلاقها: يُسجَّل المتبقي مستحقاً لك، ويظهر في تقريرها الختامي مع ما صُرف وتكلفة الألف الفعلية.', 'The campaign is settled when it closes. What is left is recorded as owed to you, and the final report shows it beside what was paid out and the actual cost per thousand.'), link: t('ماذا نضع في التقرير', 'See what we report'), to: href('home', 'results') },
    { q: t('ما المنصات التي تعملون عليها؟', 'Which platforms do you work on?'), a: t('تيك توك وريلز وشورتس. ونكتب منصات كل حملة في موجزها، وتُعلن القائمة النهائية قبل الإطلاق.', 'TikTok, Reels and Shorts. Each campaign’s platforms are written in its brief, and the final list is announced before launch.'), link: t('ما الذي تحصل عليه', 'See what you get'), to: href('home', 'features') },
    { q: t('هل تديرون الحملة عني بالكامل؟', 'Do you run the whole campaign for me?'), a: t('نعم. ينشئها مدير حملتك ويتابعها نيابةً عنك، ويظهر كل إجراء في لوحتك.', 'Yes. Your campaign manager creates and follows it on your behalf, and every action shows in your dashboard.'), link: t('من نحن', 'About us'), to: href('home', 'about') },
    { q: t('ماذا أحتاج لأبدأ؟', 'What do I need to start?'), a: t('محتوى طويل تملك حقوقه: حلقة أو بث أو لقاء أو مباراة. ومعه هدفك وجمهورك وميزانية تقريبية، ثم نعود إليك بموجز وعرض مكتوب.', 'Long content that you hold the rights to: an episode, a stream, an interview or a match. Add your goal, your audience and a rough budget, and we come back with a brief and a written offer.'), link: t('ابدأ حملتك', 'Start a campaign'), to: href('advertiser', 'new') },
  ];
  const body = (x: (typeof items)[number]) => (
    <>
      <p className="max-w-[68ch] text-[15px] leading-[1.85] text-muted text-pretty">{x.a}</p>
      <TextLink href={x.to} className="mt-2.5 inline-flex min-h-8 items-center text-[15px]">{x.link}</TextLink>
    </>
  );
  return (
    <Section id="faq">
      {(h) => (
        <div className="shell grid gap-9 md:gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <div className="lg:sticky lg:top-[calc(var(--bar)+120px)] lg:self-start">
            <Head id={h} className="lg:mx-0 lg:justify-items-start lg:text-start" badge={t('الأسئلة الشائعة', 'Common questions')} title={t('أسئلة يسألها المعلنون', 'Questions advertisers ask')} sub={t('إجابات قصيرة عن التسعير والمراجعة والأرقام والمنصات.', 'Short answers on pricing, review, numbers and platforms.')} action={
              <div className="grid justify-items-center gap-3 lg:justify-items-start">
                <TileButton v="outline" onClick={() => demo('صفحة الأسئلة الكاملة جزء من الموقع، ولم تُنقل إلى هذه المعاينة.', 'The full questions page is part of the site. It was not brought into this preview.')}>{t('كل الأسئلة', 'All questions')}</TileButton>
                <p className="flex flex-wrap items-center gap-x-1.5 text-[15px] text-muted">{t('لم تجد جوابك؟', 'Did not find your answer?')}<ContactButton className="inline-flex min-h-11 items-center font-semibold text-blue-700 underline decoration-blue-300 decoration-1 underline-offset-4 hover:decoration-blue-700" /></p>
              </div>
            } />
          </div>
          {open ? (
            <ul className="divide-y divide-line">
              {items.map((x) => <li key={x.q} data-reveal className="py-8 first:pt-0 last:pb-0"><h3 className="h-item mb-3">{x.q}</h3>{body(x)}</li>)}
            </ul>
          ) : (
            <ul className="border-y border-line">
              {items.map((x, i) => (
                <li key={x.q} className="border-line not-first:border-t">
                  <details open={i === 0} onToggle={() => ScrollTrigger.refresh()} className="group">
                    <summary className="flex min-h-14 list-none items-center justify-between gap-4 py-3.5 [&::-webkit-details-marker]:hidden">
                      <h3 className="font-display text-[19px] leading-[1.35] font-bold">{x.q}</h3>
                      <Icon name="plus" size={20} strokeWidth={2} className="text-blue-600 transition-transform duration-200 group-open:rotate-45" />
                    </summary>
                    <div className="pb-5">{body(x)}</div>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Section>
  );
}
