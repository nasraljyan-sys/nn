import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useApp } from '@/app/state';
import { formatDay, formatStamp, type Clip } from '@/data/demo';
import { formatCount } from '@/data/rules';
import { Icon } from '@/ui/icons';
import { Button, cx, Dialog, Field, Select, Textarea, toast, useDemoAction } from '@/ui/kit';
import { Poster, viewerExtra } from '@/video/viewer';
import { setOpinion, useStore, type Mine } from './store';

/* ── Counted nouns: the Arabic form follows the number ───────────────────── */
const NOUNS = {
  clip: { ar: ['لا مقاطع', 'مقطع واحد', 'مقطعان', 'مقاطع', 'مقطعاً', 'مقطع'], en: ['no clips', 'clip', 'clips'] },
  campaign: { ar: ['لا حملات', 'حملة واحدة', 'حملتان', 'حملات', 'حملة', 'حملة'], en: ['no campaigns', 'campaign', 'campaigns'] },
  clipper: { ar: ['لا كليبرز', 'كليبر واحد', 'كليبران', 'كليبرز', 'كليبراً', 'كليبر'], en: ['no clippers', 'clipper', 'clippers'] },
  hour: { ar: ['أقل من ساعة', 'ساعة', 'ساعتين', 'ساعات', 'ساعة', 'ساعة'], en: ['under an hour', 'hour', 'hours'] },
  view: { ar: ['لا مشاهدات', 'مشاهدة واحدة', 'مشاهدتان', 'مشاهدات', 'مشاهدة', 'مشاهدة'], en: ['no views', 'view', 'views'] },
} as const;
export type Noun = keyof typeof NOUNS;
function form(n: number, noun: Noun, ar: boolean): { withNumber: boolean; word: string } {
  if (!ar) return { withNumber: n !== 0, word: NOUNS[noun].en[n === 0 ? 0 : n === 1 ? 1 : 2] };
  const f = NOUNS[noun].ar, r = n % 100;
  if (n < 3) return { withNumber: false, word: f[n as 0 | 1 | 2] };
  return { withNumber: true, word: r >= 3 && r <= 10 ? f[3] : r >= 11 ? f[4] : f[5] };
}
export function useNoun() {
  const { lang } = useApp();
  return (n: number, noun: Noun) => { const x = form(n, noun, lang === 'ar'); return x.withNumber ? `${formatCount(n)} ${x.word}` : x.word; };
}
export function N({ n, noun }: { n: number; noun: Noun }) {
  const { lang } = useApp();
  const x = form(n, noun, lang === 'ar');
  return <span className="whitespace-nowrap">{x.withNumber && <><span className="fig">{formatCount(n)}</span>{' '}</>}{x.word}</span>;
}

export function useDays() {
  const { lang, t } = useApp();
  return (a: string, b: string, year = false) => t(`${formatDay(a, lang)} إلى ${formatDay(b, lang, year)}`, `${formatDay(a, lang)} to ${formatDay(b, lang, year)}`);
}

/** The still a campaign is recognised by. A request with no footage yet says so with an empty frame. */
export function CampaignStill({ c, className = '' }: { c: Pick<Mine, 'media'>; className?: string }) {
  return (
    <span aria-hidden="true" className={cx('relative grid shrink-0 place-items-center overflow-hidden rounded-[8px]', c.media ? 'bg-ink' : 'border border-dashed border-muted/45 text-muted', className)}>
      {c.media ? <Poster media={c.media} /> : <Icon name="plus" size={16} />}
    </span>
  );
}

/** Under a campaign's total: where the count comes from and when it was last read (BR-4.6). */
export function ReadLine({ at, className = '' }: { at: string; className?: string }) {
  const { t, lang } = useApp();
  return <span className={cx('block text-micro text-muted', className)}>{t('قراءات المنصات وإدخال يدوي بإثبات. ', 'Read from the platforms, or entered by hand with proof. ')}<span className="whitespace-nowrap">{t('آخر قراءة ', 'Last read ')}{formatStamp(at, lang)}</span></span>;
}

/** A small panel under its button. Closes on Escape, on a click elsewhere, and when something in it is chosen. */
export function Pop({ label, button, children, buttonClass, end = false, width = 'w-72' }: { label: string; button: ReactNode; children: (close: () => void) => ReactNode; buttonClass: string; end?: boolean; width?: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    panel.current?.scrollIntoView({ block: 'nearest' });
    const out = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    addEventListener('pointerdown', out); addEventListener('focusin', out); addEventListener('keydown', key);
    return () => { removeEventListener('pointerdown', out); removeEventListener('focusin', out); removeEventListener('keydown', key); };
  }, [open]);
  return (
    <div ref={box} className={cx('relative', open && 'z-30')}>
      <button ref={btn} type="button" aria-label={label} aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)} className={buttonClass}>{button}</button>
      {open && <div ref={panel} id={id} className={cx('absolute top-full mt-1.5 scroll-mb-24 max-w-[calc(100vw-32px)] animate-fade rounded-card bg-surface p-1.5 lg:scroll-mb-4 font-sans text-[15px] font-normal text-ink shadow-float ring-1 ring-line', width, end ? 'end-0' : 'start-0')}>{children(() => setOpen(false))}</div>}
    </div>
  );
}
export const popItem = 'flex min-h-11 w-full items-center gap-3 rounded-[8px] px-2.5 text-start text-small font-medium transition-colors hover:bg-line-soft';

/* ── The client's opinion on a clip ──────────────────────────────────────── */
/**
 * Two thumbs. Recorded for the agency, which decides (BR-3.7). Taken only while the clip is undecided;
 * after the decision the recorded opinion stays readable and can no longer change.
 */
export function OpinionButtons({ x, words = false, inline = false, className = '' }: { x: Clip; words?: boolean; inline?: boolean; className?: string }) {
  const { t, p } = useApp();
  const { opinions } = useStore();
  const demo = useDemoAction();
  const [ask, setAsk] = useState(false);
  const mine = opinions[x.id]?.v;
  const name = p(x.title);
  const like = () => {
    setAsk(false);
    if (mine === 'like') { setOpinion(x.id, undefined); toast(t('سُحب رأيك.', 'Your opinion was withdrawn.')); return; }
    setOpinion(x.id, { v: 'like' });
    demo('سُجّل رأيك: يُقبل. القرار للوكالة.', 'Opinion recorded: accept. The agency decides.');
  };
  const base = cx('inline-flex items-center justify-center gap-1.5 rounded-[8px] text-small font-semibold transition-colors duration-150', words ? 'h-11 flex-1 whitespace-nowrap px-2 md:h-9' : 'size-11 md:size-9');
  const against = (reason: string) => { setOpinion(x.id, { v: 'dislike', reason }); setAsk(false); demo('سُجّل رأيك: يُرفض. القرار للوكالة.', 'Opinion recorded: reject. The agency decides.'); };
  return (
    <>
    <div role="group" aria-label={t(`رأيك في «${name}»`, `Your opinion on “${name}”`)} className={cx('flex gap-1.5', className)}>
      <button type="button" aria-pressed={mine === 'like'} onClick={like} aria-label={words ? undefined : t('أرى قبوله', 'I would accept it')} title={words ? undefined : t('أرى قبوله', 'I would accept it')}
        className={cx(base, mine === 'like' ? 'bg-ok-bg text-ok-fg ring-1 ring-inset ring-ok-fg/40' : 'text-ink ring-1 ring-inset ring-line hover:bg-line-soft')}><Icon name="thumbUp" size={17} />{words && t('أرى قبوله', 'I’d accept it')}</button>
      <button type="button" aria-pressed={mine === 'dislike'} onClick={() => { if (mine === 'dislike') { setOpinion(x.id, undefined); toast(t('سُحب رأيك.', 'Your opinion was withdrawn.')); } else setAsk((v) => !v || !inline); }} aria-expanded={inline && mine !== 'dislike' ? ask : undefined} aria-label={words ? undefined : t('أرى رفضه', 'I would reject it')} title={words ? undefined : t('أرى رفضه', 'I would reject it')}
        className={cx(base, mine === 'dislike' ? 'bg-no-bg text-no-fg ring-1 ring-inset ring-no-fg/40' : 'text-ink ring-1 ring-inset ring-line hover:bg-line-soft')}><Icon name="thumbDown" size={17} />{words && t('أرى رفضه', 'I’d reject it')}</button>
    </div>
    {inline ? ask && <Why className="mt-3 rounded-control bg-line-soft p-3.5" name={name} onClose={() => setAsk(false)} onSave={against} />
      : ask && <Why dialog name={name} onClose={() => setAsk(false)} onSave={against} />}
    </>
  );
}
/** Why the client would reject. A dialog of its own, or inside the open clip so the clip stays in view. */
function Why({ dialog = false, name, onClose, onSave, className = '' }: { dialog?: boolean; name: string; onClose: () => void; onSave: (reason: string) => void; className?: string }) {
  const { t } = useApp();
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  const save = () => { setTried(true); if (reason && note.trim()) onSave(reason); };
  const title = t('لماذا ترى رفضه؟', 'Why would you reject it?');
  const buttons = <><Button v="secondary" s={dialog ? 'md' : 'sm'} className={dialog ? '' : 'max-md:h-11'} onClick={onClose}>{t('تراجع', 'Go back')}</Button><Button s={dialog ? 'md' : 'sm'} className={dialog ? '' : 'max-md:h-11'} onClick={save}>{t('سجّل الرأي', 'Record opinion')}</Button></>;
  const fields = (
    <div className="grid gap-4">
      {dialog && <p className="text-small text-muted">{t(`«${name}». يُسجَّل رأيك، والقرار للوكالة.`, `“${name}”. Your opinion is recorded; the agency decides.`)}</p>}
      <Field label={t('السبب', 'Reason')} error={tried && !reason ? t('اختر السبب.', 'Choose a reason.') : undefined}>{(a) => (
        <Select {...a} autoFocus={!dialog} value={reason} onChange={(e) => setReason(e.target.value)}>
          <option value="">{t('اختر السبب', 'Choose a reason')}</option>
          <option value="R2">{t('المعنى تغيّر أو العنوان مضلل', 'Meaning changed or misleading title')}</option>
          <option value="R3">{t('جودة دون المطلوب', 'Quality below the bar')}</option>
          <option value="F1">{t('الوصف أو الوسم ناقص', 'Caption or tag missing')}</option>
        </Select>)}</Field>
      <Field label={t('التوضيح', 'Note')} hint={t('تقرؤه الوكالة، ولا يقرؤه الكليبر.', 'The agency reads it. The clipper does not.')} error={tried && !note.trim() ? t('اكتب جملة توضّح السبب.', 'Write a sentence that explains it.') : undefined}>{(a) => <Textarea {...a} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
    </div>
  );
  if (dialog) return <Dialog open onClose={onClose} title={title} footer={buttons}>{fields}</Dialog>;
  // The arrow keys step through clips in the viewer; here they belong to the text.
  return <section aria-label={title} onKeyDown={(e) => e.stopPropagation()} className={className}><h3 className="d-4 mb-2.5">{title}</h3>{fields}<div className="mt-3.5 flex justify-end gap-2">{buttons}</div></section>;
}
/** In the open clip: say what you think while it plays, or read what you said before the decision. */
function InViewer({ x }: { x: Clip }) {
  const { t } = useApp();
  const { opinions } = useStore();
  const said = opinions[x.id];
  if (x.status !== 'review') return said ? <OpinionMark v={said.v} /> : null;
  return (
    <div>
      <p className="mb-2 text-small"><span className="font-semibold">{t('ما رأيك؟', 'What do you think?')}</span> <span className="text-muted">{t('اختياري. القرار للوكالة.', 'Optional. The agency decides.')}</span></p>
      <OpinionButtons x={x} words inline />
    </div>
  );
}
viewerExtra.advertiser = (x) => <InViewer key={x.id} x={x} />;

export function OpinionMark({ v, className = '' }: { v: 'like' | 'dislike'; className?: string }) {
  const { t } = useApp();
  return <span className={cx('inline-flex items-center gap-1 text-micro font-semibold', v === 'like' ? 'text-ok-fg' : 'text-no-fg', className)}><Icon name={v === 'like' ? 'thumbUp' : 'thumbDown'} size={14} />{v === 'like' ? t('رأيك: يُقبل', 'You: accept') : t('رأيك: يُرفض', 'You: reject')}</span>;
}

/** One figure with its name above it. No box, no icon. */
export function Figure({ label, children, note, className = '' }: { label: ReactNode; children: ReactNode; note?: ReactNode; className?: string }) {
  return <div className={cx('min-w-0', className)}><dt className="text-micro text-muted">{label}</dt><dd className="mt-1 leading-tight">{children}{note && <span className="mt-1 block text-micro text-muted">{note}</span>}</dd></div>;
}
export function MoreLink({ href, children, onClick, className = '' }: { href: string; children: ReactNode; onClick?: () => void; className?: string }) {
  return <a href={href} onClick={onClick} className={cx('inline-flex min-h-9 items-center gap-1 text-small font-semibold text-blue-700 hover:underline', className)}>{children}<Icon name="chevron" size={15} /></a>;
}
