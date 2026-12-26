'use client';

import { startTransition, useId, useRef, useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import type { ClipPlatform } from '@/content/homepage-clips';
import { readClipLink } from '@/lib/clips/link';
import { formatCount } from '@/lib/money';
import { rewardEstimate, shortAmount, type CampaignPage } from '@/lib/site/demo-campaign';
import { stepOf, viewsAt, viewSteps } from '@/lib/site/view-scale';
import { Button, buttonClass } from '@/components/ui/button';
import { inputClass } from '@/components/ui/field';
import { TileLink } from '@/components/ui/tile';
import { useApp } from '@/components/home/app';
import { css } from '@/components/home/css';
import { FORMAT } from '@/components/home/data';
import { Icon, PlatformIcon } from '@/components/home/icons';
import { Badge, cx, Dialog } from '@/components/home/kit';
import { Counting, DemoLabel } from './parts';

const STEPS = ['terms', 'clip', 'link', 'result'] as const;

/**
 * «جرّب طريقة المشاركة»: joining a campaign and handing in a clip, played through in the browser.
 * Nothing here is sent anywhere: no account, no clip, no review and no reward come out of it, and
 * the last step says so and offers the real registration.
 */
export function TryIt({ campaign, open, onClose }: { campaign: CampaignPage; open: boolean; onClose: () => void }) {
  const t = useTranslations('market');
  return <Dialog open={open} onClose={onClose} title={t('try.title')} wide><Steps campaign={campaign} /></Dialog>;
}

function Steps({ campaign }: { campaign: CampaignPage }) {
  const t = useTranslations('market');
  const { t: th, dir } = useApp();
  const id = useId();
  const top = useRef<HTMLHeadingElement>(null);
  const [at, setAt] = useState(0);
  const [agreed, setAgreed] = useState<readonly number[]>([]);
  const [moment, setMoment] = useState(0);
  const [platform, setPlatform] = useState<ClipPlatform>(campaign.platforms[0]!);
  const [link, setLink] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [step, setStep] = useState(() => stepOf(50_000));
  const terms = campaign.requirements.slice(0, 3);
  const sample = campaign.clips.find((clip) => clip.platform === platform)?.url ?? campaign.clips[0]?.url ?? '';
  const go = (next: number) => startTransition(() => { setAt(next); requestAnimationFrame(() => top.current?.focus()); });
  const hand = (event: FormEvent) => {
    event.preventDefault();
    const read = readClipLink(link);
    if (!read.ok) return setProblem(t('try.link.wrong'));
    if (!campaign.platforms.some((one) => one === read.platform)) return setProblem(t('try.link.elsewhere'));
    setProblem(null);
    go(3);
  };
  const views = viewsAt(step);
  const { reward } = rewardEstimate(views, campaign);
  const choice = 'flex min-h-12 w-full items-center gap-3 rounded-control px-3.5 py-2.5 text-start text-[15px] leading-snug ring-1 ring-inset transition-colors';
  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-4">
        <ol aria-hidden="true" className="flex flex-1 gap-1.5">{STEPS.map((one, i) => <li key={one} className={cx('h-1.5 flex-1 rounded-full transition-colors duration-300', i <= at ? 'bg-blue-600' : 'bg-line')} />)}</ol>
        <DemoLabel className="bg-blue-100 text-blue-700" />
      </div>
      <h3 ref={top} tabIndex={-1} className="font-display text-[26px] leading-tight font-extrabold text-balance outline-none md:text-[32px]"><span className="sr-only">{t('try.step', { now: at + 1, all: STEPS.length })} </span>{t(`try.${STEPS[at]!}.t`)}</h3>

      {at === 0 && (
        <>
          <ul className="grid gap-2">
            {terms.map((term, i) => {
              const on = agreed.includes(i);
              return <li key={term}><label className={cx(choice, 'cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-focus', on ? 'bg-blue-100 ring-blue-600' : 'ring-line hover:ring-blue-300')}><input type="checkbox" checked={on} onChange={() => setAgreed((last) => (on ? last.filter((one) => one !== i) : [...last, i]))} className="sr-only" /><span aria-hidden="true" className={cx('grid size-6 shrink-0 place-items-center rounded-chip ring-1 ring-inset', on ? 'bg-blue-600 text-surface ring-blue-600' : 'ring-line')}>{on && <Icon name="check" size={15} strokeWidth={2.6} />}</span>{term}</label></li>;
            })}
          </ul>
          <div className="flex justify-end"><Button disabled={agreed.length < terms.length} onClick={() => go(1)} className="min-h-12 px-6 max-sm:w-full">{t('try.terms.go')}</Button></div>
        </>
      )}

      {at === 1 && (
        <>
          <fieldset><legend className="mb-2.5 text-[15px] font-semibold">{t('try.clip.moment')}</legend>
            <div className="grid gap-2 md:grid-cols-2">{campaign.moments.map((one, i) => <label key={one} className={cx(choice, 'cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-focus', i === moment ? 'bg-blue-100 ring-blue-600' : 'ring-line hover:ring-blue-300')}><input type="radio" name={`${id}-moment`} checked={i === moment} onChange={() => setMoment(i)} className="sr-only" /><span aria-hidden="true" className={cx('size-3.5 shrink-0 rounded-full ring-2 ring-offset-2', i === moment ? 'bg-blue-600 ring-blue-600' : 'ring-line')} />{one}</label>)}</div>
          </fieldset>
          <fieldset><legend className="mb-2.5 text-[15px] font-semibold">{t('try.clip.where')}</legend>
            <div className="flex flex-wrap gap-2">{campaign.platforms.map((one) => <label key={one} className={cx(choice, 'w-auto! cursor-pointer font-semibold has-focus-visible:outline-3 has-focus-visible:outline-focus', one === platform ? 'bg-blue-100 ring-blue-600' : 'ring-line hover:ring-blue-300')}><input type="radio" name={`${id}-platform`} checked={one === platform} onChange={() => setPlatform(one)} className="sr-only" /><PlatformIcon name={one} size={18} />{th(FORMAT[one])}</label>)}</div>
          </fieldset>
          <Between back={() => go(0)}><Button onClick={() => go(2)} className="min-h-12 px-6">{t('try.clip.go')}</Button></Between>
        </>
      )}

      {at === 2 && (
        <form onSubmit={hand} noValidate className="grid gap-6">
          <div className="grid gap-2">
            <label htmlFor={`${id}-link`} className="text-[15px] font-semibold">{t('try.link.label', { platform: th(FORMAT[platform]) })}</label>
            <input id={`${id}-link`} type="url" dir="ltr" inputMode="url" autoComplete="off" value={link} onChange={(event) => { setLink(event.target.value); setProblem(null); }} aria-invalid={problem ? true : undefined} aria-describedby={`${id}-note`} placeholder="https://" className={cx(inputClass, 'min-h-13')} />
            <p id={`${id}-note`} role={problem ? 'alert' : undefined} className={cx('text-small', problem ? 'font-semibold text-no-fg' : 'text-muted')}>{problem ?? t('try.link.note')}</p>
            {sample && <button type="button" onClick={() => { setLink(sample); setProblem(null); }} className={buttonClass('secondary', 'w-fit')}>{t('try.link.sample')}</button>}
          </div>
          <Between back={() => go(1)}><Button type="submit" className="min-h-12 px-6">{t('try.link.go')}</Button></Between>
        </form>
      )}

      {at === 3 && (
        <>
          <div className="grid overflow-hidden rounded-card ring-1 ring-line md:grid-cols-2">
            <ol className="grid content-start gap-4 p-4 md:p-6">
              {(['got', 'seen', 'counted'] as const).map((one, i) => <li key={one} className="grid grid-cols-[28px_1fr] gap-3"><span aria-hidden="true" className="grid size-7 place-items-center rounded-full bg-ok-bg text-ok-fg"><Icon name="check" size={16} strokeWidth={2.4} /></span><span className="grid gap-1"><span className="flex flex-wrap items-center gap-2 text-[15px] font-semibold">{t(`try.result.${one}.t`)}{i === 1 && <Badge tone="ok">{t('try.result.accepted')}</Badge>}</span><span className="text-small text-muted">{t(`try.result.${one}.d`)}</span></span></li>)}
            </ol>
            <div className="grid content-between gap-5 bg-blue-600 p-4 text-surface md:p-6">
              <p className="grid gap-1.5"><span className="text-[15px] text-blue-on">{t('calc.reward')}</span><span className="flex items-baseline gap-2"><Counting value={reward} format={shortAmount} className="text-[56px] leading-none! font-black!" /><span className="text-[20px] font-semibold text-blue-on">{t('sar')}</span></span></p>
              <label className="grid gap-1"><span className="flex items-baseline justify-between gap-3 text-small"><span className="text-blue-on">{t('calc.views')}</span><span className="fig text-[20px]">{formatCount(views)}</span></span><input type="range" min={0} max={viewSteps} value={step} onChange={(event) => setStep(Number(event.target.value))} aria-valuetext={t('calc.viewsNow', { views: formatCount(views) })} className="slider" ref={css({ '--track': `linear-gradient(to ${dir === 'rtl' ? 'left' : 'right'}, var(--color-surface) ${(step / viewSteps) * 100}%, var(--color-blue-700) 0)` })} /></label>
            </div>
          </div>
          <p className="flex gap-2 text-small text-muted"><Icon name="info" size={17} className="mt-0.5 shrink-0" />{t('try.result.nothing')}</p>
          <Between back={() => go(0)} again><TileLink href="/join/clipper" s="md">{t('register')}</TileLink></Between>
        </>
      )}
    </div>
  );
}

function Between({ back, again = false, children }: { back: () => void; again?: boolean; children: React.ReactNode }) {
  const t = useTranslations('market');
  return <div className="flex flex-wrap items-center justify-between gap-3"><Button variant="text" onClick={back}>{t(again ? 'try.again' : 'try.back')}</Button>{children}</div>;
}
