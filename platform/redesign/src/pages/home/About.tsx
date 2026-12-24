import { useApp } from '@/app/state';
import { DemoTag } from '@/ui/kit';
import { PhoneShot } from './AboutPhone';
import { Eyebrow, phoneWide, Section, TextLink, TileLink } from './base';

/** Who we are: the screen a client sees, the claim with three facts under it, and the plain account of how we work. */
export function About() {
  const { t, href } = useApp();
  const facts: [string, string][] = [
    [t('3 منصات', '3 platforms'), t('تيك توك وريلز وشورتس', 'TikTok, Reels and Shorts')],
    [t('مراجعة بشرية', 'A human review'), t('لكل مقطع يُسلَّم في الحملة', 'of every clip handed in')],
    [t('شخصان لكل صرف', 'Two people per payout'), t('واحد يجهّز المبلغ، وآخر يعتمده', 'One prepares the amount, another approves it')],
  ];
  return (
    <Section id="about">
      {(h) => (
        <div className="shell grid grid-cols-1 gap-x-10 gap-y-10 lg:grid-cols-3 lg:grid-rows-[auto_1fr] xl:gap-x-14">
          <div data-reveal className="grid content-start justify-items-start gap-4 lg:col-start-2 lg:row-start-1">
            <Eyebrow>{t('من نحن', 'About us')}</Eyebrow>
            <h2 id={h} className="h-sec">{t('وكالة سعودية بفريق واحد، من أول اتصال إلى آخر ريال', 'A Saudi agency with one team from first call to last riyal')}</h2>
          </div>

          <div data-reveal className="grid content-start justify-items-start gap-6 lg:col-start-3 lg:row-start-1">
            <p className="lead">{t('لقطة وكالة متخصصة في حملات المقاطع القصيرة. نستلم حلقاتك وبثوثك ولقاءاتك، ويقصّها كليبرز اعتمدنا حساباتهم، ثم ينشرونها من تلك الحسابات.', 'Laqta is an agency for short-clip campaigns. We take your episodes, streams and interviews, and clippers whose accounts we have approved cut them and post them from those accounts.')}</p>
            <p className="lead">{t('نعمل على سؤال يهم كل معلن: على ماذا دفعت بالضبط؟ لذلك لا تدفع إلا على مشاهدة معتمدة، ', 'We work on a question every advertiser has: what exactly did I pay for? So you pay only for approved views, ')}<TextLink href={href('campaign')}>{t('ومصدرها ووقت قراءتها مكتوبان بجانبها', 'each count shown with its source and the time it was read')}</TextLink>{t('.', '.')}</p>
            <p className="lead">{t('ولسنا سوقاً مفتوحاً. نكتب الشروط معك، ويقارن شخص من الفريق كل مقطع بها، ولا نرفض مقطعاً دون سبب مكتوب.', 'We are not an open marketplace. We write the terms with you, a person on the team checks each clip against them, and no clip is rejected without a written reason.')}</p>
            <TileLink v="outline" href={href('home', 'booking')} className={phoneWide}>{t('تحدّث معنا', 'Talk to us')}</TileLink>
          </div>

          <figure data-reveal className="grid grid-cols-1 content-start gap-4 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:content-end lg:pt-24">
            <div className="relative isolate aspect-[393/500] overflow-hidden rounded-stage bg-blue-600 max-lg:aspect-[393/440] sm:max-lg:aspect-[16/11]">
              <svg viewBox="0 0 393 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="absolute inset-0 -z-10 size-full text-blue-700"><path d="M-60 460 270 -2M150 540 480 78" stroke="currentColor" strokeWidth="58" strokeLinecap="round" opacity=".55" /></svg>
              <PhoneShot screen="overview" alt={t('لوحة المعلن على الجوال: المصروف والمحجوز والمتبقي من الميزانية، والمشاهدات المعتمدة لكل منصة', 'The advertiser dashboard on a phone: budget spent, held and left, and approved views per platform')} className="absolute inset-x-0 top-9 mx-auto w-[72%] max-w-[300px]" />
            </div>
            <figcaption className="grid justify-items-start gap-1">
              <span className="text-[16px] font-medium text-ink">{t('هذا ما يراه المعلن على جواله.', 'What an advertiser sees on their phone.')}</span>
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-muted"><TextLink href={href('advertiser')} className="inline-flex min-h-7 items-center">{t('افتح اللوحة', 'Open the dashboard')}</TextLink><DemoTag /></span>
            </figcaption>
          </figure>

          <dl data-reveal className="grid grid-cols-2 content-end gap-x-6 gap-y-7 border-t border-line pt-7 lg:col-start-2 lg:row-start-2 lg:self-end">
            {facts.map(([a, b], i) => (
              <div key={a} className={i === 2 ? 'col-span-2' : ''}>
                <dt className="h-item">{a}</dt>
                <dd className="mt-1 text-[15px] leading-6 text-muted">{b}</dd>
              </div>
            ))}
          </dl>

          <img data-reveal src="./media/w-studio.jpg" alt={t('استوديو تصوير بودكاست بكرسيين وميكروفونات', 'A podcast studio with two chairs and microphones')} width={1280} height={720} loading="lazy" decoding="async" className="aspect-[393/250] w-full self-end rounded-stage bg-line-soft object-cover lg:col-start-3 lg:row-start-2" />
        </div>
      )}
    </Section>
  );
}
