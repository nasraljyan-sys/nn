import { useEffect, useRef, useState } from 'react';
import { useApp } from '@/app/state';
import { campaign, campaigns, PLATFORM, type Campaign, type Platform } from '@/data/demo';
import { DemoTag } from '@/ui/kit';
import { Icon, PlatformIcon } from '@/ui/icons';
import { Button, buttonClass, ClipStatusBadge, cx, Field, Input, Money, Percent, PlatformTag, useDemoAction } from '@/ui/kit';
import { ClipPlayer } from '@/video/player';
import { parseClipUrl, type ExternalClip } from '@/video/sources';
import { Poster } from '@/video/viewer';
import { Check, LeftBar, Rate, Txt, useDay, useNouns } from './parts';
import { accounts, arrival, HOLD_DAYS, pctLeft, qualifying, useClipper } from './store';

type Stage = 1 | 2 | 3 | 4;
/** One public-looking example per platform. The identifiers are made up. */
const EXAMPLE: Record<Platform, string> = {
  tiktok: 'https://www.tiktok.com/@rayan.demo/video/7300000000000000001',
  instagram: 'https://www.instagram.com/reel/DemoReel01/',
  youtube: 'https://www.youtube.com/shorts/DemoShort01',
};

export function SubmitScreen() {
  const { t, p, href, motion } = useApp();
  const n = useNouns();
  const { joined, submitFor, setSubmitFor, submitClip, taken, openClip } = useClipper();
  const demo = useDemoAction();
  const open = campaigns.filter((c) => c.status === 'active');
  const [id, setId] = useState<string | null>(submitFor && joined.has(submitFor) ? submitFor : null);
  const [stage, setStage] = useState<Stage>(id ? 2 : 1);
  const [url, setUrl] = useState('');
  const [account, setAccount] = useState<string | null>(null);
  const [ticks, setTicks] = useState<Set<string>>(() => new Set());
  /** Kept as it was sent: once submitted, the same link counts as taken. */
  const [sent, setSent] = useState<{ id: string; c: Campaign; found: ExternalClip; handle: string } | null>(null);
  const top = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => { setSubmitFor(null); /* carried in once */ }, [setSubmitFor]);
  useEffect(() => { if (first.current) { first.current = false; return; } window.scrollTo(0, 0); top.current?.focus({ preventScroll: true }); }, [stage]);

  const c = id ? campaign(id) : null;
  const found = parseClipUrl(url);
  const problem = useProblem(url, found, c, taken);
  const options = found && c && !problem ? accounts.filter((a) => a.platform === found.platform) : [];
  const chosen = options.find((a) => a.id === account && a.verified) ?? options.find((a) => a.verified);
  const rules = c ? [...c.must, ...c.never] : [];
  const all = rules.length > 0 && rules.every((r) => ticks.has(r.en));
  const choose = (next: string) => { if (next !== id) { setUrl(''); setTicks(new Set()); } setId(next); };
  const finish = () => { if (!c || !found || !chosen) return; const key = submitClip({ campaign: c.id, platform: found.platform, url: found.url, handle: chosen.handle }); setSent({ id: key, c, found, handle: chosen.handle }); setStage(4); demo('سُلّم المقطع.', 'The clip was submitted.'); };
  const again = () => { setId(null); setUrl(''); setTicks(new Set()); setStage(1); };

  const names = [t('الحملة', 'Campaign'), t('الرابط', 'Link'), t('التسليم', 'Submit')];
  const heading = stage === 1 ? t('لأي حملة هذا المقطع؟', 'Which campaign is this clip for?') : stage === 2 ? t('الصق رابط المقطع', 'Paste the clip’s link') : t('راجع قبل التسليم', 'Check before you submit');
  if (stage === 4 && sent) return <Done {...sent} onAgain={again} onFollow={() => openClip(sent.id)} />;
  const ready = stage === 1 ? !!c : stage === 2 ? !!found && !problem && !!chosen : all;
  return (
    <div className="mx-auto max-w-[1000px] max-md:-mb-14 max-md:flex max-md:min-h-[calc(100svh-var(--bar)-132px)] max-md:flex-col">
      <div className="mb-5 flex items-center justify-between gap-3">
        <a href={href('clipper', 'clips')} className="inline-flex min-h-11 items-center gap-1.5 text-small font-semibold text-muted hover:text-ink"><Icon name="chevron" size={16} className="rotate-180" />{t('مقاطعي', 'My clips')}</a>
        <DemoTag className="text-muted" />
      </div>
      <ol className="mb-6 grid grid-cols-3 gap-2">
        {names.map((label, i) => { const k = i + 1; const past = k < stage; return (
          <li key={label} aria-current={k === stage ? 'step' : undefined}>
            <button type="button" disabled={!past} onClick={() => setStage(k as Stage)} className="block w-full pt-1 pb-2 text-start">
              <span aria-hidden="true" className={cx('block h-1 rounded-full', k <= stage ? 'bg-blue-600' : 'bg-line')} />
              <span className={cx('mt-2 flex items-center gap-1.5 text-small', k === stage ? 'font-semibold' : 'text-muted')}>{past ? <Icon name="check" size={15} className="text-blue-600" /> : <span className="fig">{k}</span>}{label}{past && <span className="sr-only">{t('، تمّت', ', done')}</span>}</span>
            </button>
          </li>
        ); })}
      </ol>
      <div className={cx('grid grid-cols-[minmax(0,1fr)] items-start gap-8 max-md:pb-6', stage > 1 && 'md:grid-cols-[minmax(0,1fr)_300px]')}>
        <div key={stage} className={cx('min-w-0', motion === 'full' && 'animate-fade')}>
          <h1 ref={top} tabIndex={-1} className="d-2 mb-5 outline-none">{heading}</h1>
          {stage === 1 && <Choose list={open} joined={joined} id={id} onPick={choose} />}
          {stage === 2 && c && (
            <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
              <Mini c={c} />
              <div>
                <Field label={t('رابط المقطع', 'Link of the clip')} error={url && problem ? problem : undefined} hint={t('العنوان الكامل للمقطع كما يظهر في المتصفح.', 'The full address of the clip, as the browser shows it.')}>
                  {(ids) => (
                    <div dir="ltr" className="relative">
                      <Input {...ids} type="url" inputMode="url" dir="ltr" autoComplete="off" spellCheck={false} placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} className={cx('h-14 ps-12 pe-3 text-[15px]', found && !problem && 'ring-2! ring-blue-600!')} />
                      <span aria-hidden="true" className={cx('pointer-events-none absolute inset-y-0 start-4 grid place-items-center', found && !problem ? 'text-blue-600' : 'text-muted')}>{found && !problem ? <PlatformIcon name={found.platform} size={20} /> : <Icon name="link" size={20} />}</span>
                    </div>
                  )}
                </Field>
                <div aria-live="polite" className="mt-2 min-h-6 text-small">{found && !problem && <p className="flex items-center gap-1.5 font-semibold text-ok-fg"><Icon name="check" size={17} />{t(`تعرّفنا على مقطع من ${PLATFORM[found.platform].ar}`, `${PLATFORM[found.platform].en} clip recognised`)}</p>}</div>
                {!url && <div className="mt-1 flex flex-wrap items-center gap-2"><span className="text-micro text-muted max-md:w-full">{t('جرّب رابطاً مثالاً', 'Try an example link')}</span>{c.platforms.map((x) => <button key={x} type="button" onClick={() => setUrl(EXAMPLE[x])} className="inline-flex min-h-10 items-center gap-2 rounded-control bg-surface px-3 text-small font-semibold ring-1 ring-inset ring-line hover:bg-line-soft"><PlatformIcon name={x} size={15} />{p(PLATFORM[x])}</button>)}</div>}
              </div>
              {options.length > 0 && (
                <fieldset className={motion === 'full' ? 'animate-fade' : ''}>
                  <legend className="mb-2 text-small font-semibold">{t('من أي حساب نُشر؟', 'Which account published it?')}</legend>
                  <div className="divide-y divide-line-soft overflow-hidden rounded-control bg-surface ring-1 ring-line">
                    {options.map((a) => (
                      <label key={a.id} className={cx('flex min-h-13 items-center gap-3 px-4', a.verified ? 'cursor-pointer' : 'text-muted')}>
                        <input type="radio" name="account" disabled={!a.verified} checked={chosen?.id === a.id} onChange={() => setAccount(a.id)} className="size-5 accent-blue-600" />
                        <span dir="ltr" className="font-semibold">{a.handle}</span>
                        <span className={cx('ms-auto text-micro', a.verified ? 'font-semibold text-ok-fg' : '')}>{a.verified ? t('موثَّق', 'Verified') : t('بانتظار التحقق', 'Awaiting verification')}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
            </div>
          )}
          {stage === 3 && c && found && chosen && (
            <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
              <Mini c={c} />
              <dl className="grid grid-cols-[minmax(0,1fr)] gap-2 border-y border-line-soft py-4 text-small"><div className="flex min-w-0 gap-3"><dt className="w-16 shrink-0 text-muted">{t('الرابط', 'Link')}</dt><dd dir="ltr" className="min-w-0 truncate font-medium">{found.url.replace('https://www.', '')}</dd></div><div className="flex gap-3"><dt className="w-16 shrink-0 text-muted">{t('الحساب', 'Account')}</dt><dd className="inline-flex items-center gap-2 font-medium"><PlatformTag name={found.platform} withName={false} /><span dir="ltr">{chosen.handle}</span></dd></div></dl>
              <Group title={t('أؤكد أن المقطع ملتزم بما يلي', 'I confirm the clip follows these')} items={rules} ticks={ticks} setTicks={setTicks} />
              <p role="status" className="text-small text-muted"><Txt>{all ? t('كل البنود مؤكَّدة.', 'Every item is confirmed.') : t(`أكّدت ${rules.filter((r) => ticks.has(r.en)).length} من ${rules.length}`, `${rules.filter((r) => ticks.has(r.en)).length} of ${rules.length} confirmed`)}</Txt></p>
            </div>
          )}
        </div>
        {stage > 1 && c && (
          <aside className="sticky top-[calc(var(--bar)+20px)] max-md:hidden">
            <ClipPlayer media={c.media} label={p(c.name)} active eager className="aspect-[9/16] w-full" />
            <dl className="mt-4 grid grid-cols-2 gap-3 text-small"><div><dt className="text-micro text-muted">{t('لكل ألف مشاهدة', 'Per 1,000 views')}</dt><dd><Money v={c.rate} className="text-[20px]" /></dd></div><div><dt className="text-micro text-muted">{t('سقف المقطع', 'Clip cap')}</dt><dd><Money v={c.clipCap} className="text-[20px]" /></dd></div></dl>
          </aside>
        )}
      </div>
      <div className="sticky bottom-[calc(60px+env(safe-area-inset-bottom))] z-30 -mx-4 flex max-md:mt-auto md:mt-8 items-center gap-2 border-t border-line bg-paper px-4 py-3 md:mx-0 md:px-0 lg:bottom-0">
        {stage > 1 && <Button v="secondary" s="lg" onClick={() => setStage((stage - 1) as Stage)}>{t('رجوع', 'Back')}</Button>}
        <Button s="lg" disabled={!ready} onClick={() => (stage === 3 ? finish() : setStage((stage + 1) as Stage))} className="flex-1 md:min-w-[220px] md:flex-none">{stage === 3 ? t('سلّم المقطع', 'Submit the clip') : t('التالي', 'Next')}</Button>
        {stage === 1 && <span className="ms-2 text-small text-muted max-md:hidden"><Txt>{t(`${n.campaigns(open.filter((x) => joined.has(x.id)).length)} تستقبل مقاطعك الآن`, `${n.campaigns(open.filter((x) => joined.has(x.id)).length)} take your clips now`)}</Txt></span>}
      </div>
    </div>
  );
}

/** Says what is wrong with a pasted link in one line, or nothing. */
function useProblem(url: string, found: ExternalClip | null, c: Campaign | null, taken: (u: string) => boolean): string | undefined {
  const { t, lang } = useApp();
  if (!url || !c) return undefined;
  if (!found) {
    let host = '';
    try { host = new URL(url.trim()).hostname.replace(/^(www|m|vm|vt)\./, ''); } catch { return t('هذا ليس رابطاً كاملاً. انسخه من المتصفح أو من زر المشاركة، ويبدأ بـ https', 'This is not a full link. Copy it from the browser or the share button. It starts with https'); }
    if (['tiktok.com', 'instagram.com', 'youtube.com', 'youtu.be'].includes(host)) return t('الرابط من المنصة الصحيحة، لكنه لا يفتح مقطعاً قصيراً بعينه. افتح المقطع نفسه ثم انسخ رابطه.', 'The platform is right, but this link does not open one short clip. Open the clip itself, then copy its link.');
    return t('لا نقبل مقاطع من هذا الموقع. المقبول: تيك توك وإنستغرام ويوتيوب شورتس.', 'Clips from this site are not taken. Accepted: TikTok, Instagram and YouTube Shorts.');
  }
  if (!c.platforms.includes(found.platform)) {
    const list = new Intl.ListFormat(lang, { type: 'conjunction' }).format(c.platforms.map((x) => PLATFORM[x][lang]));
    return t(`هذا مقطع من ${PLATFORM[found.platform].ar}، والحملة تقبل ${list} فقط.`, `This clip is on ${PLATFORM[found.platform].en}. The campaign takes only ${list}.`);
  }
  const who = found.platform === 'tiktok' ? found.url.match(/tiktok\.com\/(@[\w.]+)\//)?.[1] : undefined;
  if (who && !accounts.some((a) => a.verified && a.platform === 'tiktok' && a.handle === who)) return t(`نُشر المقطع من ${who}، وهو ليس حساباً موثَّقاً لك.`, `The clip was posted by ${who}, which is not a verified account of yours.`);
  if (taken(found.url)) return t('سلّمت هذا الرابط من قبل. يُقبل الرابط مرة واحدة.', 'You already submitted this link. A link is taken once.');
  return undefined;
}

function Choose({ list, joined, id, onPick }: { list: Campaign[]; joined: Set<string>; id: string | null; onPick: (id: string) => void }) {
  const { t, p, href } = useApp();
  const mine = list.filter((c) => joined.has(c.id)), rest = list.filter((c) => !joined.has(c.id));
  return (
    <>
      <fieldset>
        <legend className="sr-only">{t('حملاتك', 'Your campaigns')}</legend>
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4">
          {mine.map((c) => { const on = id === c.id; return (
            <label key={c.id} className="group/c relative block cursor-pointer">
              <input type="radio" name="campaign" value={c.id} checked={on} onChange={() => onPick(c.id)} className="peer sr-only" />
              <span className={cx('relative block aspect-[4/5] overflow-hidden rounded-card bg-ink transition-shadow duration-150 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-focus', on && 'ring-[3px] ring-blue-600 ring-offset-[3px] ring-offset-paper')}>
                {/* Captions are burnt in at different heights; this shape and position cut through none of them. */}
                <Poster media={c.media} className="object-[50%_18%] transition-transform duration-300 ease-out-soft group-hover/c:scale-[1.03]" />
                <span aria-hidden="true" className={cx('absolute end-2.5 top-2.5 grid size-7 place-items-center rounded-full', on ? 'bg-blue-600 text-surface' : 'bg-ink/45 ring-2 ring-inset ring-surface')}>{on && <Icon name="check" size={17} strokeWidth={2.8} />}</span>
              </span>
              <span className="d-4 mt-2.5 block leading-snug">{p(c.name)}</span>
              <span className="mt-1 block text-small text-muted"><Rate c={c} className="text-[17px] text-ink" /></span>
              <span className="mt-1.5 flex items-center gap-2 text-micro text-muted"><LeftBar pct={pctLeft(c)} className="flex-1" /><span>{t('متبقٍ', 'Left')} <Percent v={pctLeft(c)} className="text-ink" /></span></span>
            </label>
          ); })}
        </div>
      </fieldset>
      {rest.length > 0 && (
        <div className="mt-8 border-t border-line pt-4">
          <h2 className="text-small text-muted">{t('انضم أولاً لتسلّم لها', 'Join first to submit to these')}</h2>
          <ul className="mt-2 grid gap-x-8 md:grid-cols-2">{rest.map((c) => <li key={c.id}><a href={href('clipper', 'campaigns')} onClick={() => { arrival.id = c.id; }} className="flex items-center gap-3 py-2 hover:text-blue-700"><span className="relative block aspect-[9/16] w-8 shrink-0 overflow-hidden rounded-[6px] bg-ink"><Poster media={c.media} /></span><span className="min-w-0 flex-1 truncate font-semibold">{p(c.name)}</span><Icon name="chevron" size={16} className="text-muted" /></a></li>)}</ul>
        </div>
      )}
    </>
  );
}
/** On phones the chosen campaign travels along as one line; wide screens show its film instead. */
function Mini({ c }: { c: Campaign }) {
  const { p } = useApp();
  return <div className="flex items-center gap-3 md:hidden"><span className="relative block aspect-[9/16] w-10 shrink-0 overflow-hidden rounded-[7px] bg-ink"><Poster media={c.media} /></span><div className="min-w-0"><p className="truncate font-semibold">{p(c.name)}</p><p className="text-small text-muted"><Rate c={c} className="text-ink" /></p></div></div>;
}
function Group({ title, items, ticks, setTicks }: { title: string; items: Campaign['must']; ticks: Set<string>; setTicks: (s: Set<string>) => void }) {
  const { p } = useApp();
  const flip = (k: string, on: boolean) => { const s = new Set(ticks); if (on) s.add(k); else s.delete(k); setTicks(s); };
  return <fieldset><legend className="d-4 mb-1">{title}</legend><div className="divide-y divide-line-soft">{items.map((x) => <Check key={x.en} on={ticks.has(x.en)} onChange={(v) => flip(x.en, v)}>{p(x)}</Check>)}</div></fieldset>;
}

function Done({ c, found, handle, onAgain, onFollow }: { c: Campaign; found: ExternalClip; handle: string; onAgain: () => void; onFollow: () => void }) {
  const { t, p, href, motion } = useApp();
  const n = useNouns();
  const day = useDay();
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { head.current?.focus({ preventScroll: true }); }, []);
  const next = [
    { icon: 'user' as const, a: t('يراجعه شخص من فريق الوكالة', 'A person on the agency team reviews it'), b: t('يقبله، أو يطلب تعديلاً، أو يرفضه بسبب مكتوب.', 'They accept it, ask for an edit, or reject it with a written reason.') },
    { icon: 'eye' as const, a: t('تُعتمد قراءة المشاهدات', 'The view reading is approved'), b: t('المشاهدات المعتمدة وحدها تُحتسب.', 'Only approved views count.') },
    { icon: 'clock' as const, a: t(`تنتظر المكافأة ${n.days(HOLD_DAYS)}، ثم تتاح للسحب`, `The reward waits ${n.days(HOLD_DAYS)}, then you can withdraw it`), b: '' },
  ];
  return (
    <div className={cx('mx-auto grid max-w-[860px] items-center gap-8 py-2 md:grid-cols-[260px_minmax(0,1fr)] md:gap-12 md:py-8', motion === 'full' && 'animate-sheet')}>
      <div className="relative mx-auto aspect-[9/16] w-[112px] overflow-hidden rounded-card bg-ink md:w-full"><Poster media={c.media} /><span className="absolute inset-0 m-auto grid size-16 place-items-center rounded-full bg-blue-600 text-surface shadow-float"><Icon name="check" size={34} strokeWidth={2.4} /></span></div>
      <div>
        <h1 ref={head} tabIndex={-1} className="d-1 outline-none max-md:text-center">{t('سُلّم مقطعك', 'Your clip is in')}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-small text-muted max-md:justify-center"><ClipStatusBadge s="review" /><PlatformTag name={found.platform} /><span dir="ltr">{handle}</span><span>{p(c.name)}</span></p>
        <ol className="mt-6 grid gap-4 border-t border-line pt-5">{next.map((x) => <li key={x.a} className="flex gap-3"><Icon name={x.icon} size={20} className="mt-1 text-blue-600" /><div><p className="font-semibold"><Txt>{x.a}</Txt></p>{x.b && <p className="text-small text-muted">{x.b}</p>}</div></li>)}</ol>
        <p className="mt-5 text-small text-muted"><Txt>{t(`لا مبلغ مؤكّد الآن. إن قُبل المقطع حُسبت مكافأته بسعر الحملة، ما دامت ميزانيتها قائمة حتى ${day(c.endsAt)}.`, `No amount is certain yet. If the clip is accepted, its reward follows the campaign’s rate while budget remains, until ${day(c.endsAt)}.`)}</Txt></p>
        <div className="mt-6 flex flex-wrap gap-2"><a href={href('clipper', 'clips')} onClick={onFollow} className={buttonClass('primary', 'md', 'max-md:flex-1')}>{t('تابعه في مقاطعي', 'Follow it in My clips')}</a><Button v="secondary" className="max-md:flex-1" onClick={onAgain}>{t('سلّم مقطعاً آخر', 'Submit another')}</Button></div>
      </div>
    </div>
  );
}
