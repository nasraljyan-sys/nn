import type { ReactNode } from 'react';
import { useApp } from '@/app/state';
import { campaign } from '@/data/demo';
import { formatCount } from '@/data/rules';
import { Icon, type IconName } from '@/ui/icons';
import { cx, DemoTag } from '@/ui/kit';
import { PhoneShot } from './AboutPhone';
import { card, Head, phoneWide, Rail, Rolling, Section, TileLink } from './base';

const cell = 'group/cell flex h-[352px] flex-col lg:h-full';

const ink = cx(cell, 'on-dark relative isolate justify-end overflow-hidden rounded-card bg-ink text-surface');
/** Words over the lower part of a phone picture. */
const glass = 'relative m-3 rounded-control bg-ink/90 p-4 ring-1 ring-surface/18 backdrop-blur-md';
const open = 'inline-flex min-h-7 items-center text-small font-semibold underline decoration-surface/45 underline-offset-4 hover:decoration-surface';

function Reason({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <div className={cx(card, cell, 'justify-between gap-6 p-6 ring-inset transition-shadow duration-200 hover:ring-blue-300')}>
      <span className="grid size-14 place-items-center rounded-card bg-line-soft text-ink transition-colors duration-200 group-hover/cell:bg-blue-600 group-hover/cell:text-surface"><Icon name={icon} size={26} /></span>
      <div><h3 className="h-item">{title}</h3><p className="mt-2 text-[15px] leading-7 text-pretty text-muted">{children}</p></div>
    </div>
  );
}

export function Benefits() {
  const { t, p, href } = useApp();
  const duha = campaign('duha');
  const items = [
    <Reason icon="check" title={t('المرفوض لا يُحسب عليك', 'Rejected clips cost nothing')}>{t('تدفع على المشاهدات المعتمدة وحدها، مهما بلغت مشاهدات مقطع رفضناه.', 'You pay for approved views only, however many views a rejected clip collects.')}</Reason>,
    <Reason icon="wallet" title={t('ميزانية لا تُتجاوز', 'A budget with a ceiling')}>{t('يتوقف الاحتساب عند حدّها، وما بقي منها يعود لك عند التسوية.', 'Counting stops at the ceiling, and what is left goes back to you at settlement.')}</Reason>,
    <Reason icon="shield" title={t('شروطك على كل مقطع', 'Your terms on every clip')}>{t('يقارن شخص كل مقطع بموجزك، قبل أن تُحتسب مشاهدة واحدة منه.', 'A person checks each clip against your brief before a single view of it counts.')}</Reason>,
    <div className={ink}>
      <PhoneShot screen="overview" alt="" className="absolute inset-x-0 top-6 mx-auto w-[84%] max-w-[300px] max-lg:w-[72%]" />
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-ink from-40% to-ink/0" />
      <div className={glass}>
        <h3><Rolling value={formatCount(duha.views)} className="text-[34px]" /><span className="block text-[15px] leading-6 font-medium">{t('مشاهدة معتمدة', 'approved views')}</span></h3>
        <p className="mt-1.5 text-small text-blue-on">{t(`${duha.accepted} مقطعاً مقبولاً من ${duha.submitted} في حملة ${p(duha.name)}`, `${duha.accepted} of ${duha.submitted} clips accepted in ${p(duha.name)}`)}</p>
        <p className="mt-2 flex flex-wrap items-center gap-x-3"><a href={href('advertiser')} className={open}>{t('افتح اللوحة', 'Open the dashboard')}</a><DemoTag className="text-blue-300" /></p>
      </div>
    </div>,
    <Reason icon="link" title={t('لكل رقم مصدر', 'Every number has a source')}>{t('بجانب كل عدد ترى من أين قُرئ ومتى. وما أُدخل يدوياً فمعه إثباته.', 'Where it was read and when, beside each count. One entered by hand carries its proof.')}</Reason>,
    <div className={ink}>
      <PhoneShot screen="wallet" alt="" className="absolute inset-x-0 top-6 mx-auto w-[84%] max-w-[300px] max-lg:w-[72%]" />
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-ink from-40% to-ink/0" />
      <div className={cx(glass, 'py-3')}>
        <h3 className="text-[16px] leading-6 font-semibold">{t('والكليبر يقرأ من الدفتر نفسه', 'Clippers read the same ledger')}</h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-3"><a href={href('clipper', 'wallet')} className={open}>{t('افتح محفظته', 'Open the wallet')}</a><DemoTag className="text-blue-300" /></p>
      </div>
    </div>,
    <Reason icon="users" title={t('حسابات كثيرة، لا حساب واحد', 'Many accounts, not one')}>{t('ينشر كل كليبر من حسابه الموثّق، فيصل محتواك إلى جمهور غير متابعيك.', 'Each clipper posts from their own verified account, so you reach people who do not follow you.')}</Reason>,
  ];
  return (
    <Section>
      {(h) => (
        <div className="shell">
          <Head id={h} badge={t('لماذا لقطة', 'Why Laqta')} title={t('لماذا يختار المعلنون حملات المقاطع', 'Why advertisers choose clip campaigns')}
            sub={<span className="block text-balance">{t('لأن الدفع مربوط بما تحقق، والشروط مكتوبة قبل البدء، وكل رقم تستطيع أن تعود إلى مصدره.', 'Because payment follows results, the terms are written before the start, and every number can be traced to its source.')}</span>}
            action={<TileLink v="outline" href={href('home', 'booking')} className={phoneWide}>{t('احجز مكالمة', 'Book a call')}</TileLink>} />
          <div data-reveal className="mt-10 lg:mt-16">
            <Rail label={t('أسباب اختيار حملات المقاطع', 'Reasons to choose clip campaigns')} items={items} item="w-[80%] sm:w-[44%]"
              grid="lg:grid-cols-4 lg:auto-rows-[minmax(288px,auto)] lg:gap-5 lg:[&>li:nth-child(4)]:row-span-2" />
          </div>
        </div>
      )}
    </Section>
  );
}
