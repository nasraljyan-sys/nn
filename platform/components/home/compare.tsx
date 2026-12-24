'use client';

import { css } from './css';
import { useApp } from './app';
import { Icon, Mark } from './icons';
import { cx } from './kit';
import { card, Head, Section } from './base';

/** A managed clip campaign beside the three other ways to get short clips. A table on wide screens, one card per question on phones. */
export function Compare() {
  const { t } = useApp();
  const options = [
    { name: t('brand'), note: t('compare.agencyRuns') },
    { name: t('compare.automaticClippingTools'), note: t('compare.softwareRunYourself') },
    { name: t('compare.freelanceEditor'), note: t('compare.onePersonHire') },
    { name: t('compare.openClipperMarketplace'), note: t('compare.platformManage') },
  ];
  const rows: [string, string, string, string, string][] = [
    [t('compare.whoCutsClips'), t('compare.approvedClippersEachTheirOwn'), t('compare.softwareQuickly'), t('compare.onePerson'), t('compare.whoeverJoins')],
    [t('compare.whoPostsThem'), t('compare.clippersTheirVerifiedAccounts'), t('compare.account'), t('compare.account'), t('compare.peopleWhoJoinFollowUp')],
    [t('compare.whoReaches'), t('compare.audiencesManyAccountsBesidesYours'), t('compare.mostlyOwnFollowers'), t('compare.mostlyOwnFollowers'), t('compare.dependsWhoJoins')],
    [t('compare.reviewBrandSafety'), t('compare.personChecksEveryClipAgainst'), t('compare.checkWhatPost'), t('compare.approveEachVersion'), t('compare.mostlyUp')],
    [t('compare.howPay'), t('compare.approvedViewsWrittenRatePlus'), t('compare.usuallyMonthlySubscription'), t('compare.clipHour'), t('compare.fundFollowRewardsYourself')],
    [t('compare.teamsTime'), t('compare.oneBriefApproveThenDashboard'), t('compare.postingReadingResults'), t('compare.briefingPostingFollowUp'), t('compare.runningDayDay')],
  ];
  return (
    <Section id="compare">
      {(h) => (
        <div className="shell">
          <Head id={h} badge={t('compare.compare')} title={t('compare.managedClipCampaignBesideOther')} sub={<span className="block text-balance">{t('compare.eachOptionHasPlaceTool')}</span>} />

          <div data-reveal className="mt-14 hidden lg:block">
            <table className="-mx-5 w-[calc(100%+40px)] table-fixed border-separate border-spacing-x-5 border-spacing-y-0 text-start">
              <caption className="sr-only">{t('compare.fourWaysGetShortClips')}</caption>
              <colgroup><col className="w-[19%]" /><col className="w-[23%]" /><col /><col /><col /></colgroup>
              <thead>
                <tr>
                  <td />
                  {options.map((o, i) => (
                    <th key={o.name} scope="col" className={cx('relative h-[132px] overflow-hidden rounded-t-stage p-6 text-start align-bottom font-normal', i ? 'bg-paper' : 'bg-ink text-surface')}>
                      {i === 0 && <Glow />}
                      <span className="relative grid gap-1">
                        <span className="h-item flex items-center gap-2.5 text-[21px]! font-bold">{i === 0 && <Mark size={26} />}{o.name}</span>
                        <span className={cx('text-[13px] leading-5', i ? 'text-muted' : 'text-blue-on')}>{o.note}</span>
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(([label, ...cells], r) => {
                  const last = r === rows.length - 1;
                  return (
                    <tr key={label}>
                      <th scope="row" className={cx('py-5.5 text-start align-top text-[16px] leading-[1.65] font-semibold', !last && 'border-b border-line')}>{label}</th>
                      {cells.map((c, i) => i === 0
                        ? <td key={i} className={cx('bg-blue-100 px-6 py-5.5 align-top text-[15px] leading-[1.75] font-semibold', last && 'rounded-b-stage pb-7')}>{c}</td>
                        : <td key={i} className={cx('px-6 py-5.5 align-top text-[15px] leading-[1.75] text-muted', !last && 'border-b border-line')}>{c}</td>)}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ul className="mt-10 grid gap-3 md:grid-cols-2 lg:hidden">
            {rows.map(([label, ...cells]) => (
              <li key={label} data-reveal className={cx(card, 'overflow-hidden')}>
                <h3 className="h-item px-5 pt-5 pb-4">{label}</h3>
                <dl>
                  {cells.map((c, i) => (
                    <div key={i} className={cx(i === 0 ? 'grid gap-0.5 bg-blue-100 px-5 py-3.5' : 'mx-5 grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-baseline gap-x-4 py-3', i > 1 && 'border-t border-line')}>
                      <dt className={cx('flex items-center gap-1.5 text-[13px] leading-5', i === 0 ? 'font-semibold text-blue-700' : 'text-muted')}>{i === 0 && <Icon name="check" size={15} strokeWidth={2.6} />}{options[i]!.name}</dt>
                      <dd className={cx('text-[15px] leading-[1.6]', i === 0 && 'font-semibold')}>{c}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-center text-micro text-muted lg:mt-9">{t('compare.generalDescriptionEachKindOption')}</p>
        </div>
      )}
    </Section>
  );
}

/** Blue light through slanted slats, at the angle of our mark. */
function Glow() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {([['-9%', 'w-12', 'bg-blue-300 blur-[10px]'], ['11%', 'w-14', 'bg-blue-600 blur-[8px]'], ['35%', 'w-7', 'bg-blue-600/80 blur-[12px]']] as const).map(([at, w, c]) => <span key={at} className={cx('absolute -top-[46%] h-[128%] rotate-[35.5deg] [mask-image:linear-gradient(#000_35%,transparent)]', w, c)} ref={css({ insetInlineEnd: at })} />)}
    </span>
  );
}
