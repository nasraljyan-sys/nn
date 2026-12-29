'use client';

import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslations } from 'next-intl';
import { formatCount } from '@/lib/money';
import { labelOf, labelOfAll, rewardEstimate, shortAmount } from '@/lib/site/market';
import { useChosen } from '@/components/campaigns/chosen';
import { Avatar, Counting, Cover, Label, Platforms, Row } from '@/components/campaigns/parts';
import { TileLink } from '@/components/ui/tile';
import { useApp } from './app';
import { phoneWide, Section, Sum } from './base';
import { Icon } from './icons';
import { cx } from './kit';
import { gsap, useGSAP } from './motion';
import { PostedPlayer, useSelfPlay } from './posted';

const STEPS = ['pick', 'cut', 'earn'] as const;
/** What the last step counts with: a round number, not a promise and not a record of anybody's clip. */
const EXAMPLE_VIEWS = 100_000;

/**
 * How a clipper earns, in three pictures that answer to a press. The campaign chosen in the first
 * is the one whose clip plays in the second, whose reward is counted in the third, and which the
 * calculator under it starts from.
 */
export function ClipperSteps() {
  const t = useTranslations('market');
  const { dir, motion } = useApp();
  const [at, setAt] = useState(0);
  const id = useId();
  const tabs = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (motion !== 'full') return;
    gsap.fromTo('[data-part]', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.05, ease: 'power3.out', clearProps: 'transform,opacity' });
  }, { scope: stage, dependencies: [at, motion], revertOnUpdate: true });
  const onKey = (event: KeyboardEvent) => {
    const by = event.key === 'ArrowDown' || event.key === (dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight') ? 1 : event.key === 'ArrowUp' || event.key === (dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft') ? -1 : 0;
    if (!by) return;
    event.preventDefault();
    const next = (at + by + STEPS.length) % STEPS.length;
    setAt(next);
    tabs.current?.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus();
  };
  return (
    <Section id="earn" className="bg-ink! text-surface">
      {(h) => (
        <div className="shell grid gap-9 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center lg:gap-16">
          <div className="grid content-center gap-7">
            <header data-reveal className="grid gap-4">
              <h2 id={h} className="font-display text-[clamp(36px,5vw,72px)] leading-[1.08] font-extrabold text-balance">{t('earn.title')}</h2>
              <p className="max-w-[46ch] text-[16px] leading-[1.8] text-pretty text-blue-on md:text-[18px]">{t('earn.lead')}</p>
            </header>
            <div ref={tabs} role="tablist" aria-label={t('earn.steps')} aria-orientation="vertical" onKeyDown={onKey} className="grid border-t border-surface/18">
              {STEPS.map((step, i) => (
                <button
                  key={step} type="button" role="tab" id={`${id}-${step}`} aria-selected={i === at} aria-controls={`${id}-stage`} tabIndex={i === at ? 0 : -1} onClick={() => setAt(i)}
                  className={cx('group grid grid-cols-[44px_1fr] gap-x-3 border-b border-surface/18 py-4 text-start transition-colors', i !== at && 'text-blue-on hover:text-surface')}
                >
                  <span aria-hidden="true" className={cx('fig grid size-9 place-items-center rounded-control text-[17px] transition-colors', i === at ? 'bg-blue-600' : 'bg-surface/12')}>{i + 1}</span>
                  <span className="grid">
                    <span className="font-display text-[21px] leading-9 font-bold md:text-[24px]">{t(`earn.${step}.t`)}</span>
                    <span className={cx('grid transition-[grid-template-rows] duration-300 ease-out-soft', i === at ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}><span className="overflow-hidden"><span className="block pt-1 pb-1 text-[15px] leading-[1.75] text-blue-on md:text-[16px]">{t(`earn.${step}.d`)}</span></span></span>
                  </span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-3 max-sm:hidden">
              <TileLink href="/join/clipper">{t('register')}</TileLink>
              <TileLink href="/campaigns" v="dark">{t('explore')}</TileLink>
            </div>
          </div>
          <div ref={stage} role="tabpanel" id={`${id}-stage`} aria-labelledby={`${id}-${STEPS[at]}`} className="grid min-h-[440px] overflow-hidden rounded-stage bg-blue-600 p-4 md:min-h-[560px] md:p-7">
            {at === 0 ? <Pick onNext={() => setAt(1)} /> : at === 1 ? <Cut onNext={() => setAt(2)} /> : <Earn />}
          </div>
          <div className="flex flex-col gap-2.5 sm:hidden">
            <TileLink href="/join/clipper" className={phoneWide}>{t('register')}</TileLink>
            <TileLink href="/campaigns" v="dark" className={phoneWide}>{t('explore')}</TileLink>
          </div>
        </div>
      )}
    </Section>
  );
}

const next = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-[13px] bg-surface px-5 text-[15px] font-semibold text-blue-700 transition-colors hover:bg-blue-100';

function Pick({ onNext }: { onNext: () => void }) {
  const t = useTranslations('market');
  const { choices, chosen, choose } = useChosen();
  const name = useId();
  const first = choices.slice(0, 4);
  // One picked further down the page stands here too.
  const list = first.some((one) => one.id === chosen.id) ? first : [...first.slice(0, 3), chosen];
  const label = labelOfAll(list);
  return (
    <fieldset className="grid min-w-0 grid-rows-[1fr_auto] gap-5">
      <legend className="sr-only">{t('earn.pick.t')}</legend>
      <div className={cx('grid gap-2.5', list.length < 3 ? 'self-center' : 'self-start')}>
        {list.map((one) => (
          <label key={one.id} data-part className="group/pick relative grid cursor-pointer grid-cols-[92px_1fr_auto] items-center gap-3 rounded-card bg-blue-700 p-2 transition-colors hover:bg-surface/16 has-checked:bg-surface has-checked:text-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus md:grid-cols-[124px_1fr_auto] md:gap-4">
            <input type="radio" name={name} value={one.id} checked={one.id === chosen.id} onChange={() => choose(one.id)} className="peer sr-only" />
            <Row campaign={one} labelled={label === null} soft="text-blue-on group-has-checked/pick:text-muted" figure="group-has-checked/pick:text-blue-700" />
          </label>
        ))}
      </div>
      <div data-part className="flex flex-wrap items-center justify-between gap-3">{label ? <Label what={label} className="bg-surface/16 text-surface" /> : <span />}<button type="button" onClick={onNext} className={next}>{t('earn.choose')}<Icon name="arrow" size={18} /></button></div>
    </fieldset>
  );
}

function Cut({ onNext }: { onNext: () => void }) {
  const t = useTranslations('market');
  const { chosen } = useChosen();
  const may = useSelfPlay();
  const demo = chosen.kind === 'demo' ? chosen : null;
  const clip = demo?.clips[0];
  return (
    <div className="grid grid-cols-[minmax(0,5fr)_minmax(0,6fr)] items-stretch gap-4 md:gap-7">
      <div data-part className="grid content-center">
        {clip ? <PostedPlayer key={clip.id} clip={clip} self={may} sizes="280px" className="mx-auto aspect-[9/16] w-full max-w-[280px] shadow-clip" /> : (
          // Nobody has cut from it in public yet, and no clip is made up for it.
          <span className="relative mx-auto flex aspect-[9/16] w-full max-w-[280px] items-end overflow-hidden rounded-stage bg-ink shadow-clip ring-2 ring-surface/30"><Cover campaign={chosen} sizes="280px" className="absolute inset-0 size-full" /><span className="relative w-full bg-linear-to-t from-ink to-transparent p-4 pt-16 font-display text-[19px] leading-snug font-bold text-balance md:text-[24px]">{t('earn.yourClip')}</span></span>
        )}
      </div>
      <div className="grid content-between gap-5">
        <div className="grid gap-5">
          {demo ? <div data-part className="flex items-center gap-3"><Avatar campaign={demo} className="size-11 ring-2 ring-surface/40" /><p className="grid min-w-0"><bdi className="truncate text-[15px] font-semibold">{demo.creator}</bdi><span className="text-label text-blue-on">{t('earn.realClip')}</span></p></div> : <p data-part><Label what={labelOf(chosen)} className="bg-surface/16 text-surface" /></p>}
          <p data-part className="font-display text-[21px] leading-snug font-bold text-balance md:text-[27px]">{chosen.title}</p>
          <div data-part className="grid gap-2.5"><p className="text-small text-blue-on">{t('earn.postOn')}</p><Platforms list={chosen.platforms} names className="[&>li]:bg-surface [&>li]:text-ink" /></div>
        </div>
        <button data-part type="button" onClick={onNext} className={cx(next, 'w-full')}>{t('earn.posted')}<Icon name="arrow" size={18} /></button>
      </div>
    </div>
  );
}

function Earn() {
  const t = useTranslations('market');
  const { chosen } = useChosen();
  const { reward, sum } = rewardEstimate(EXAMPLE_VIEWS, chosen);
  const amount = (halalas: number) => `${shortAmount(halalas)} ${t('sar')}`;
  const lines: [string, string][] = [[t('earn.viewsApproved'), formatCount(EXAMPLE_VIEWS)]];
  if (chosen.kind === 'demo') lines.push([t('earn.rateOf', { creator: chosen.creator }), amount(chosen.rate)]);
  else {
    if (chosen.rate > 0) lines.push([t('earn.rateEach'), amount(chosen.rate)]);
    if (chosen.fixed > 0) lines.push([t('earn.fixedEach'), amount(chosen.fixed)]);
  }
  return (
    <div className="grid content-between gap-6">
      <div className="grid gap-5">
        <div data-part className="flex items-center justify-between gap-3"><span className="text-[15px] font-semibold text-blue-on">{t('earn.inPanel')}</span><Label what={labelOf(chosen)} className="bg-surface/16 text-surface" /></div>
        <div data-part className="grid gap-5 rounded-card bg-surface p-4 text-ink md:p-6">
          <p className="grid gap-1"><span className="text-[15px] text-muted">{t('calc.reward')}</span><span className="flex flex-wrap items-baseline gap-x-2 text-blue-700"><Counting value={reward} format={shortAmount} className="text-[clamp(54px,7vw,92px)] leading-none! font-black!" /><span className="text-[22px] font-semibold">{t('sar')}</span></span></p>
          <dl className="grid divide-y divide-line-soft border-t border-line-soft">{lines.map(([term, value]) => <div key={term} className="flex items-baseline justify-between gap-4 py-2.5 text-[15px]"><dt className="text-muted">{term}</dt><dd className="fig text-[18px] whitespace-nowrap">{value}</dd></div>)}</dl>
          {sum && <p className="rounded-control bg-line-soft px-3.5 py-2.5 text-center text-[16px]"><Sum>{`${sum} = ${shortAmount(reward)}`}</Sum></p>}
        </div>
      </div>
      <a data-part href="#calculator" className={cx(next, 'w-full')}>{t('earn.count')}<Icon name="arrow" size={18} className="-rotate-90 rtl:rotate-90" /></a>
    </div>
  );
}
