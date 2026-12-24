'use client';

import { A } from '@/components/ui/tile';
import type { ReactNode } from 'react';
import { EXAMPLE, useApp } from './app';
import { campaign } from './data';
import { formatCount } from './rules';
import { Icon, type IconName } from './icons';
import { cx, DemoTag } from './kit';
import { PhoneShot } from './about-phone';
import { card, Head, phoneWide, Rail, Rolling, Section, TileLink } from './base';

const cell = 'group/cell flex h-[352px] flex-col lg:h-full';

const ink = cx(cell, 'relative isolate justify-end overflow-hidden rounded-card bg-ink text-surface');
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
  const { t, section } = useApp();
  const duha = campaign('duha');
  const items = [
    <Reason key="check" icon="check" title={t('benefits.rejectedClipsCostNothing')}>{t('benefits.payApprovedViewsOnlyHowever')}</Reason>,
    <Reason key="wallet" icon="wallet" title={t('benefits.budgetCeiling')}>{t('benefits.countingStopsCeilingWhatLeft')}</Reason>,
    <Reason key="shield" icon="shield" title={t('benefits.termsEveryClip')}>{t('benefits.personChecksEachClipAgainst')}</Reason>,
    <div key="overview" className={ink}>
      <PhoneShot screen="overview" alt="" className="absolute inset-x-0 top-6 mx-auto w-[84%] max-w-[300px] max-lg:w-[72%]" />
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-ink from-40% to-ink/0" />
      <div className={glass}>
        <h3><Rolling value={formatCount(duha.views)} className="text-[34px]" /><span className="block text-[15px] leading-6 font-medium">{t('benefits.approvedViews')}</span></h3>
        <p className="mt-1.5 text-small text-blue-on">{t('benefits.clipsAccepted', { accepted: duha.accepted, submitted: duha.submitted, name: t(duha.name) })}</p>
        <p className="mt-2 flex flex-wrap items-center gap-x-3"><A href={EXAMPLE} className={open}>{t('benefits.openDashboard')}</A><DemoTag className="text-blue-300" /></p>
      </div>
    </div>,
    <Reason key="link" icon="link" title={t('benefits.everyNumberHasSource')}>{t('benefits.whereWasReadWhenBeside')}</Reason>,
    <div key="wallet-shot" className={ink}>
      <PhoneShot screen="wallet" alt="" className="absolute inset-x-0 top-6 mx-auto w-[84%] max-w-[300px] max-lg:w-[72%]" />
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-ink from-40% to-ink/0" />
      <div className={cx(glass, 'py-3')}>
        <h3 className="text-[16px] leading-6 font-semibold">{t('benefits.clippersReadSameLedger')}</h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-3"><A href={'/clippers'} className={open}>{t('benefits.openWallet')}</A><DemoTag className="text-blue-300" /></p>
      </div>
    </div>,
    <Reason key="users" icon="users" title={t('benefits.manyAccountsNotOne')}>{t('benefits.eachClipperPostsTheirOwn')}</Reason>,
  ];
  return (
    <Section>
      {(h) => (
        <div className="shell">
          <Head id={h} badge={t('benefits.whyLaqta')} title={t('benefits.whyAdvertisersChooseClipCampaigns')}
            sub={<span className="block text-balance">{t('benefits.becausePaymentFollowsResultsTerms')}</span>}
            action={<TileLink v="outline" href={section('booking')} className={phoneWide}>{t('benefits.bookCall')}</TileLink>} />
          <div data-reveal className="mt-10 lg:mt-16">
            <Rail label={t('benefits.reasonsChooseClipCampaigns')} items={items} item="w-[80%] sm:w-[44%]"
              grid="lg:grid-cols-4 lg:auto-rows-[minmax(288px,auto)] lg:gap-5 lg:[&>li:nth-child(4)]:row-span-2" />
          </div>
        </div>
      )}
    </Section>
  );
}
