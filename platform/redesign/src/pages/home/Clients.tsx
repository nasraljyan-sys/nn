import { useState, type ReactNode } from 'react';
import { useApp } from '@/app/state';
import { campaign, CATEGORY, formatDay, type Campaign } from '@/data/demo';
import { actualCpm, formatCount } from '@/data/rules';
import { Count, cx, DemoTag, Dialog, Money, PlatformTag } from '@/ui/kit';
import { Icon } from '@/ui/icons';
import { poster } from '@/video/player';
import { Head, Rolling, Section, TileLink } from './base';

/* The six demo campaigns as cards. Their clients are invented, and so are these six symbols, drawn for them here. */

type Id = 'duha' | 'league' | 'corner' | 'summer' | 'dunes' | 'orbit';

/** Drawn on a 48 grid in the card's own ink, so one drawing serves the wordmark and the large faint copy behind it. */
const SYMBOL: Record<Id, ReactNode> = {
  // The forenoon sun; its rays are uneven, like a voice.
  duha: <><path d="M10 41a14 14 0 0 1 28 0z" fill="currentColor" /><path d="M24 20V6M13.500 23.500 7 13M34.500 23.500 41 13M6.500 32 3 30.500M41.500 32 45 30.500" /></>,
  league: <><rect x="4" y="9" width="40" height="30" rx="3" /><path d="M24 9v30M4 17.500h7v13H4M44 17.500h-7v13h7" /><circle cx="24" cy="24" r="5.500" fill="currentColor" stroke="none" /></>,
  // A burger with one square corner.
  corner: <g fill="currentColor" stroke="none"><path d="M43 21H5C5 11.500 13 5 24 5h19z" /><path d="M5 25h38v5H5z" opacity=".55" /><path d="M5 34h38v9H14a9 9 0 0 1-9-9z" /></g>,
  summer: <><path d="M13 17a9 9 0 0 1 18 0" fill="currentColor" stroke="none" /><path d="M22 4v.5M11 8.500l.4.400M33 8.500l-.4.400" /><path d="M7 21h30v9a12 12 0 0 1-12 12h-6A12 12 0 0 1 7 30zM37 24.500h2.500a4.500 4.500 0 0 1 0 9H37" /></>,
  dunes: <><path d="M3 40c9 0 12-23 21-23 8 0 9 12 21 12" /><path d="M11 41c7 0 9-13 15-13 6 0 8 8 18 8" /><circle cx="37" cy="13" r="4.500" fill="currentColor" stroke="none" /></>,
  orbit: <><path d="M7 7v34h34" strokeWidth="6" strokeLinecap="butt" strokeLinejoin="miter" /><rect x="19" y="7" width="22" height="22" rx="4" fill="currentColor" stroke="none" /></>,
};
function Symbol({ id, className = '' }: { id: Id; className?: string }) {
  return <svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3.400" strokeLinecap="round" strokeLinejoin="round" className={cx('shrink-0', className)}>{SYMBOL[id]}</svg>;
}

type Skin = 'blue' | 'white' | 'ink' | 'pale';
const skin: Record<Skin, { box: string; soft: string; ghost: string }> = {
  blue: { box: 'bg-blue-600 text-surface on-dark', soft: 'text-blue-on', ghost: 'text-surface opacity-12' },
  white: { box: 'bg-surface text-ink ring-1 ring-inset ring-line', soft: 'text-muted', ghost: 'text-blue-100' },
  ink: { box: 'bg-ink text-surface on-dark', soft: 'text-blue-on', ghost: 'text-surface opacity-8' },
  pale: { box: 'bg-blue-100 text-blue-700', soft: 'text-muted', ghost: '' },
};
/** `at` places the card in the phone's two uneven columns. Desktop follows the source order, three by two. */
const CARDS: { id: Id; name: [string, string]; look: Skin; tall?: boolean; at: string }[] = [
  { id: 'duha', name: ['بودكاست الضحى', 'Duha Podcast'], look: 'blue', tall: true, at: 'max-md:col-start-1 max-md:row-start-1 max-md:row-end-3' },
  { id: 'league', name: ['ملاعب الحي', 'Hayy Pitches'], look: 'white', tall: true, at: 'max-md:col-start-1 max-md:row-start-4 max-md:row-end-6' },
  { id: 'corner', name: ['برجر الزاوية', 'Corner Burger'], look: 'ink', tall: true, at: 'max-md:col-start-2 max-md:row-start-2 max-md:row-end-5' },
  { id: 'summer', name: ['قهوة الضحى', 'Duha Coffee'], look: 'pale', at: 'max-md:col-start-1 max-md:row-start-3' },
  { id: 'dunes', name: ['مسار للرحلات', 'Masar Trips'], look: 'ink', at: 'max-md:col-start-2 max-md:row-start-5' },
  { id: 'orbit', name: ['ركن التقنية', 'Tech Corner'], look: 'white', at: 'max-md:col-start-2 max-md:row-start-1' },
];

export function Clients() {
  const { t, lang, href } = useApp();
  const [open, setOpen] = useState<Campaign | null>(null);
  return (
    <Section id="clients">
      {(h) => (
        <div className="shell">
          <Head id={h} badge={t('حملات', 'Campaigns')} title={t('حملات من نوع حملتك، ومشاهداتها بالرقم', 'Campaigns like yours, and the views they earned')} sub={<>{t('كل رقم هنا من لوحة الحملة نفسها.', 'Every number is from the campaign’s own dashboard.')} <DemoTag className="ms-1.5 align-middle" /></>} />
          <ul data-reveal="children" className="mt-10 grid grid-cols-2 grid-rows-[repeat(2,minmax(112px,auto)_minmax(84px,auto))_minmax(112px,auto)] gap-3 md:mt-14 md:grid-cols-3 md:grid-rows-[288px_150px] md:gap-6">
            {CARDS.map(({ id, name, look, tall, at }) => {
              const c = campaign(id), s = skin[look];
              const body = (
                <>
                  {tall && <Symbol id={id} className={cx('absolute -end-12 transition-transform duration-700 ease-out-soft group-hover:-translate-y-2 max-md:size-[150px] md:-bottom-10 md:size-[212px] md:max-xl:hidden', id === 'corner' ? 'max-md:top-16' : 'max-md:hidden', s.ghost)} />}
                  <span className={cx('relative flex min-w-0 items-center gap-2 md:gap-3', tall ? 'self-start' : 'flex-col justify-center gap-2.5! lg:flex-row lg:gap-3!')}>
                    <Symbol id={id} className={tall ? 'size-7 md:size-9' : 'size-8 md:size-9'} />
                    <span className={cx('font-display leading-[1.05] font-extrabold', tall ? 'text-[19px] md:text-[24px] lg:text-[27px]' : 'text-[19px] md:text-[23px] lg:text-[27px]')}>{t(name[0], name[1])}</span>
                  </span>
                  {tall && (
                    <span className="relative mt-auto grid gap-1">
                      <Rolling value={formatCount(c.views)} className="justify-self-start text-[29px] font-bold! md:text-[36px] lg:text-[44px]" />
                      <span className={cx('text-[13px] leading-5 md:text-[15px] md:leading-6', s.soft)}>{t('مشاهدة معتمدة', 'approved views')} <br className="md:hidden" />{t(`من ${c.accepted} مقطعاً`, `from ${c.accepted} clips`)}</span>
                    </span>
                  )}
                  {tall && <Icon name="arrow" size={18} className={cx('absolute end-7 top-7 -rotate-45 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 max-md:hidden rtl:rotate-45', s.soft)} />}
                </>
              );
              const cls = cx('group relative flex size-full overflow-hidden rounded-card text-start transition-[transform,box-shadow] duration-300 ease-out-soft hover:-translate-y-1 hover:shadow-float', s.box, tall ? 'flex-col items-start p-4 md:p-6 lg:p-8' : 'items-center justify-center p-3');
              return (
                <li key={id} className={cx('min-w-0', at)}>
                  {id === 'duha' ? <a href={href('campaign')} className={cls}>{body}</a> : <button type="button" aria-haspopup="dialog" onClick={() => setOpen(c)} className={cls}>{body}</button>}
                </li>
              );
            })}
          </ul>
          <Dialog open={!!open} onClose={() => setOpen(null)} title={open ? open.name[lang] : ''}>{open && <Sheet c={open} />}</Dialog>
        </div>
      )}
    </Section>
  );
}

/** What one campaign's dashboard says, in short. No budget here: that is between the client and the agency. */
function Sheet({ c }: { c: Campaign }) {
  const { t, p, lang, href } = useApp();
  const facts: [string, ReactNode][] = [
    [t('مشاهدات معتمدة', 'Approved views'), <Count v={c.views} className="text-[22px]" />],
    [t('مقاطع مقبولة', 'Accepted clips'), <span className="inline-flex items-baseline gap-1.5"><Count v={c.accepted} className="text-[22px]" /><span className="text-small text-muted">{t(`من ${c.submitted}`, `of ${c.submitted}`)}</span></span>],
    [t('كلفة الألف الفعلية', 'Actual cost per thousand'), <Money v={actualCpm(c.spent, c.views)} className="text-[22px]" />],
    [t('كليبرز مشاركون', 'Clippers taking part'), <Count v={c.clippers} className="text-[22px]" />],
  ];
  return (
    <div className="grid gap-5">
      <div className="flex gap-4">
        <img src={poster(c.media)} alt="" width={96} height={171} className="aspect-[9/16] w-24 shrink-0 self-start rounded-control object-cover" />
        <div className="grid min-w-0 content-start gap-2">
          <p className="flex flex-wrap items-center gap-2 text-small text-muted">{p(c.client)}<span aria-hidden="true" className="text-blue-600">/</span>{p(CATEGORY[c.category])}<DemoTag /></p>
          <p className="text-[15px] leading-7">{p(c.brief)}</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-small text-muted">{c.platforms.map((k) => <PlatformTag key={k} name={k} />)}</p>
          <p className="text-small text-muted">{t(`من ${formatDay(c.startsAt, lang)} إلى ${formatDay(c.endsAt, lang, true)}`, `${formatDay(c.startsAt, lang)} to ${formatDay(c.endsAt, lang, true)}`)}</p>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card bg-line ring-1 ring-line">
        {facts.map(([k, v]) => <div key={k} className="grid content-between gap-1 bg-surface p-3.5"><dt className="text-small text-muted">{k}</dt><dd>{v}</dd></div>)}
      </dl>
      <div className="grid gap-2">
        <TileLink wide href={href('campaign')}>{t('شاهد لوحة حملة كاملة', 'See a full dashboard')}</TileLink>
        <p className="text-micro text-muted">{t('في المعاينة لوحة كاملة واحدة، لحملة بودكاست الضحى.', 'The preview has one full dashboard, for the Duha Podcast campaign.')}</p>
      </div>
    </div>
  );
}
