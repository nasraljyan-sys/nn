import { useRef, useState } from 'react';
import { useApp } from '@/app/state';
import { campaign, title, type MediaKey, type Pair, type Platform } from '@/data/demo';
import { formatAmount, formatCount, rewardFor } from '@/data/rules';
import { ScreenHead } from '@/shell/PanelShell';
import { Spark } from '@/ui/charts';
import { Icon } from '@/ui/icons';
import { Badge, Button, Count, cx, Dialog, Empty, Field, PlatformTag, SourceTag, Tag, Textarea, useDemoAction, type Tone } from '@/ui/kit';
import { ClipPlayer, PlaceholderTag } from '@/video/player';
import { openAppeals } from './nav';
import { Age, FilterBar, Handle, takeAim, Thumb, useAdmin, useMedia } from './shared';
import { Avatar, logAudit, ME, NOW, PEOPLE, When, type PersonId } from './System';
import { useFlip } from './Withdrawals';

type State = 'open' | 'upheld' | 'overturned';
interface Appeal {
  id: string; no: string; media: MediaKey; campaign: string; handle: string; platform: Platform; state: State; hours: number;
  first: { by: PersonId; at: string; code: string; text: Pair; note: Pair };
  says: Pair; at: string; readings: number[]; source: 'platform' | 'manual';
  end?: { by: PersonId; at: string; note: Pair | string };
}
type More = Pick<Appeal, 'no' | 'platform' | 'first' | 'says' | 'at' | 'readings' | 'source'>;
/** What this screen adds to the two open appeals of the shared queue. */
const MORE: Record<string, More> = {
  a1: {
    no: 'AP-31', platform: 'tiktok', at: '2026-12-22T10:30', source: 'platform', readings: [0, 900, 1700, 2300, 2700, 2950, 3100],
    first: { by: 'sara', at: '2026-12-21T16:34', code: 'R2', text: { ar: 'المعنى تغيّر أو العنوان مضلل', en: 'Meaning changed or misleading title' }, note: { ar: 'القصّ حذف جواب الضيف، فصار المعنى عكس ما قاله.', en: 'The cut drops the guest’s answer, so it now says the opposite.' } },
    says: { ar: 'جواب الضيف موجود في آخر ثانيتين من المقطع: «الإدارة أصعب بكثير». قصصت السكتة بينهما فقط، وأرفقت توقيت الجملة في الحلقة: 24:11.', en: 'The guest’s answer is in the last two seconds: “running it is much harder”. I only cut the pause between them, and gave the time of the line in the episode: 24:11.' },
  },
  a2: {
    no: 'AP-32', platform: 'instagram', at: '2026-12-24T03:20', source: 'manual', readings: [0, 2400, 5900, 9100, 11800, 13600],
    first: { by: 'abdullah', at: '2026-12-23T20:15', code: 'R3', text: { ar: 'جودة دون الحد', en: 'Quality below the minimum' }, note: { ar: 'الصورة مهزوزة في أول ثلاث ثوانٍ، والكتابة خارج الإطار.', en: 'The picture shakes for the first three seconds, and the text runs off the frame.' } },
    says: { ar: 'الاهتزاز من تصوير المطبخ نفسه، وهو المطلوب في التعليمات: «تجربة أول زيارة». الكتابة ظاهرة كاملة على إنستغرام.', en: 'The shake is from filming in the kitchen itself, which the brief asks for: “a first visit”. The text shows in full on Instagram.' },
  },
};
const SEED: Appeal[] = [
  ...openAppeals.filter((x) => MORE[x.id]).map((x): Appeal => ({ id: x.id, media: x.media, campaign: x.campaign, handle: x.handle, hours: x.hours, state: 'open', ...MORE[x.id]! })),
  {
    id: 'h1', no: 'AP-29', media: 'desert', campaign: 'dunes', handle: '@majed.demo', platform: 'instagram', state: 'overturned', hours: 0, at: '2026-12-19T12:00', source: 'platform', readings: [0, 31000, 58000, 79000, 94000, 109000],
    first: { by: 'sara', at: '2026-12-18T17:22', code: 'F1', text: { ar: 'الوصف أو الوسم ناقص', en: 'Caption or tag missing' }, note: { ar: 'موقع الرحلة غير مذكور في الوصف.', en: 'The trip’s location is not in the caption.' } },
    says: { ar: 'الموقع مكتوب في السطر الثاني من الوصف منذ أول نشر.', en: 'The location has been on the second line of the caption since the first post.' },
    end: { by: 'abdullah', at: '2026-12-20T19:25', note: { ar: 'موقع الرحلة مذكور في الوصف من أول نشر.', en: 'The location was in the caption from the first post.' } },
  },
  {
    id: 'h2', no: 'AP-27', media: 'football', campaign: 'league', handle: '@turki.demo', platform: 'tiktok', state: 'upheld', hours: 0, at: '2026-12-17T21:40', source: 'platform', readings: [0, 4000, 7600, 9900, 11200],
    first: { by: 'sara', at: '2026-12-17T10:05', code: 'R4', text: { ar: 'نسخة من مقطع كليبر آخر', en: 'Copy of another clipper’s clip' }, note: { ar: 'المقطع نفسه نُشر قبلك بيومين في الحملة نفسها.', en: 'The same clip was posted two days before yours, in the same campaign.' } },
    says: { ar: 'اللقطة نفسها من المباراة، لكن القصّ والكتابة من عملي.', en: 'It is the same moment of the match, but the cut and the text are mine.' },
    end: { by: 'faisal', at: '2026-12-18T11:12', note: { ar: 'القصّ مطابق من البداية إلى النهاية، والفرق في الخط فقط.', en: 'The cut matches from start to end; only the font differs.' } },
  },
];
const STATE: Record<State, Pair & { tone: Tone }> = {
  open: { ar: 'بانتظار القرار', en: 'Awaiting a decision', tone: 'wait' },
  upheld: { ar: 'بقي القرار', en: 'Decision stands', tone: 'mute' },
  overturned: { ar: 'قُبل الاعتراض', en: 'Appeal accepted', tone: 'ok' },
};

export function Appeals() {
  const { t, p, motion } = useApp();
  const act = useDemoAction();
  const { finish } = useAdmin();
  const wide = useMedia('(min-width: 1024px)');
  const [rows, setRows] = useState(SEED);
  const [filter, setFilter] = useState<'open' | 'decided' | 'all'>('all');
  const [sel, setSel] = useState<string | null>(takeAim);
  const box = useRef<HTMLUListElement>(null);
  const sorted = [...rows].sort((a, b) => Number(b.state === 'open') - Number(a.state === 'open') || b.hours - a.hours || (b.end?.at ?? '').localeCompare(a.end?.at ?? ''));
  const list = sorted.filter((x) => filter === 'all' || (filter === 'open') === (x.state === 'open'));
  useFlip(box, list.map((x) => x.id).join(), motion === 'full');
  const current = list.find((x) => x.id === sel) ?? (wide ? list[0] : undefined);

  const decide = (x: Appeal, state: 'upheld' | 'overturned', note: string) => {
    setRows((all) => all.map((r) => (r.id === x.id ? { ...r, state, end: { by: ME, at: NOW, note } } : r)));
    finish(x.id);
    logAudit({ who: ME, kind: 'appeal', what: state === 'overturned' ? { ar: 'قُبل الاعتراض', en: 'Appeal accepted' } : { ar: 'رُدّ الاعتراض', en: 'Appeal turned down' }, target: { ar: `${title(x.media).ar} · ${x.handle}`, en: `${title(x.media).en} · ${x.handle}` }, media: x.media, before: { ar: 'مرفوض', en: 'Rejected' }, after: state === 'overturned' ? { ar: 'مقبول', en: 'Accepted' } : { ar: 'مرفوض', en: 'Rejected' }, reason: note });
    if (wide) setSel(x.id);
    act(state === 'overturned' ? 'قُبل الاعتراض، ورُدّ على الكليبر' : 'بقي القرار، ورُدّ على الكليبر', state === 'overturned' ? 'Appeal accepted, and the clipper was answered' : 'The decision stands, and the clipper was answered');
  };

  const item = (x: Appeal) => {
    const on = wide && current?.id === x.id;
    return (
      <li key={x.id} data-flip={x.id} className="border-b border-line-soft last:border-b-0">
        <button type="button" aria-current={on ? 'true' : undefined} aria-haspopup={wide ? undefined : 'dialog'} onClick={() => setSel(x.id)} className={cx('relative flex w-full items-start gap-3 px-4 py-3 text-start leading-snug transition-colors', on ? 'bg-blue-100' : 'hover:bg-paper')}>
          <Thumb media={x.media} className="h-[68px] w-[38px]" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-small font-semibold">{p(title(x.media))}</span>
            <span className="block truncate text-micro text-muted"><Handle>{x.handle}</Handle> · {p(campaign(x.campaign).name)}</span>
            <span className="mt-1.5 flex items-center justify-between gap-2">{x.state === 'open' ? <><span className="truncate text-micro font-medium">{p(x.first.text)}</span><Age hours={x.hours} target={48} bar={false} /></> : <><Badge tone={STATE[x.state].tone}>{p(STATE[x.state])}</Badge>{x.end && <When at={x.end.at} className="text-micro text-muted" />}</>}</span>
          </span>
        </button>
      </li>
    );
  };
  return (
    <>
      <ScreenHead title={t('الاعتراضات', 'Appeals')} lead={t('يقرر في الاعتراض شخص لم يتخذ القرار الأول. لا تُسوّى حملة وعليها اعتراض مفتوح.', 'An appeal is decided by someone who did not take the first decision. A campaign is not settled while an appeal is open on it.')} />
      <FilterBar className="mb-3" label={t('عرض', 'Show')} value={filter} onChange={(v) => { setFilter(v); setSel(null); }} options={[{ v: 'all', label: t('الكل', 'All'), count: rows.length }, { v: 'open', label: t('مفتوحة', 'Open'), count: rows.filter((x) => x.state === 'open').length }, { v: 'decided', label: t('صدر قرارها', 'Decided'), count: rows.filter((x) => x.state !== 'open').length }]} />
      {list.length === 0 ? <div className="rounded-card bg-surface ring-1 ring-line"><Empty icon="scale" title={t('لا اعتراضات مفتوحة', 'No open appeals')} body={t('يظهر الاعتراض هنا حين يرسله كليبر على رفض مقطعه أو عكس مكافأته.', 'An appeal appears here when a clipper sends one against a rejection or a reversal.')} action={<Button v="secondary" s="sm" onClick={() => setFilter('all')}>{t('اعرض الكل', 'Show all')}</Button>} /></div> : (
        <div className="overflow-hidden rounded-card bg-surface ring-1 ring-line lg:grid lg:grid-cols-[336px_minmax(0,1fr)]">
          <ul ref={box} aria-label={t('الاعتراضات', 'Appeals')} className="lg:border-e lg:border-line">{list.map(item)}</ul>
          {wide && current && <div key={current.id} className={cx('p-6', motion === 'full' && 'animate-fade')}><Detail x={current} onDecide={(s, n) => decide(current, s, n)} /></div>}
        </div>
      )}
      {!wide && <Dialog open={!!current} onClose={() => setSel(null)} title={current ? p(title(current.media)) : ''}>{current && <Detail x={current} onDecide={(s, n) => decide(current, s, n)} />}</Dialog>}
    </>
  );
}

function Detail({ x, onDecide }: { x: Appeal; onDecide: (s: 'upheld' | 'overturned', note: string) => void }) {
  const { t, p } = useApp();
  const c = campaign(x.campaign);
  const own = x.first.by === ME;
  const now = x.readings[x.readings.length - 1]!;
  const reward = rewardFor(now, c);
  const [side, setSide] = useState<'upheld' | 'overturned' | null>(null);
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  const short = note.trim().length < 10;
  const voice = 'grid grid-cols-[28px_minmax(0,1fr)] gap-x-3';
  return (
    <div className="grid gap-x-7 gap-y-5 sm:grid-cols-[200px_minmax(0,1fr)] xl:grid-cols-[232px_minmax(0,1fr)]">
      <div className="grid content-start gap-3 max-sm:grid-cols-[132px_minmax(0,1fr)] max-sm:items-end">
        <ClipPlayer media={x.media} label={p(title(x.media))} className="aspect-[9/16] w-full"><PlaceholderTag className="absolute start-2.5 top-4 max-sm:hidden" /></ClipPlayer>
        <div className="text-small leading-snug">
          <div className="flex items-end justify-between gap-3 max-sm:flex-col max-sm:items-start"><div><p className="text-micro text-muted">{t('آخر قراءة، لم تُعتمد', 'Latest reading, not approved')}</p><Count v={now} className="text-[22px]" /></div><Spark values={x.readings} width={76} height={30} /></div>
          <SourceTag source={x.source} className="mt-1.5" />
        </div>
      </div>

      <div className="grid min-w-0 content-start gap-5">
        <header className="grid gap-1.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5"><Badge tone={STATE[x.state].tone}>{p(STATE[x.state])}</Badge><span className="fig text-micro font-medium text-muted">{x.no}</span></div>
          <h2 className="d-3 max-sm:hidden">{p(title(x.media))}</h2>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-muted"><Handle className="font-semibold text-ink">{x.handle}</Handle><PlatformTag name={x.platform} /><span>{p(c.name)}</span></p>
        </header>

        <ol className="grid gap-4 border-t border-line-soft pt-4 text-small leading-relaxed">
          <li className={voice}>
            <Avatar id={x.first.by} className="!size-7 !text-micro" />
            <div className="min-w-0"><p className="flex flex-wrap items-baseline gap-x-2 text-micro text-muted"><span className="font-semibold text-ink">{t('القرار الأول: رفض', 'First decision: rejected')}</span><span>{p(PEOPLE[x.first.by].name)}{own && t(' (أنت)', ' (you)')}</span><When at={x.first.at} /></p>
              <p className="mt-1 font-semibold"><Tag className="me-2 text-no-fg">{x.first.code}</Tag>{p(x.first.text)}</p><p>{p(x.first.note)}</p></div>
          </li>
          <li className={voice}>
            <span aria-hidden="true" className="grid size-7 place-items-center rounded-full bg-blue-100 text-blue-700"><Icon name="user" size={15} /></span>
            <div className="min-w-0"><p className="flex flex-wrap items-baseline gap-x-2 text-micro text-muted"><span className="font-semibold text-ink">{t('ما كتبه الكليبر', 'What the clipper wrote')}</span><Handle>{x.handle}</Handle><When at={x.at} /></p><p className="mt-1">{p(x.says)}</p></div>
          </li>
          {x.end && <li className={voice}>
            <Avatar id={x.end.by} className="!size-7 !text-micro" />
            <div className="min-w-0"><p className="flex flex-wrap items-baseline gap-x-2 text-micro text-muted"><span className="font-semibold text-ink">{t('قرار الاعتراض', 'Decision on the appeal')}: {p(STATE[x.state])}</span><span>{p(PEOPLE[x.end.by].name)}</span><When at={x.end.at} /></p><p className="mt-1">{typeof x.end.note === 'string' ? x.end.note : p(x.end.note)}</p></div>
          </li>}
        </ol>

        {x.state === 'open' && (
          <form className="grid gap-3.5 border-t border-line pt-4" noValidate onSubmit={(e) => { e.preventDefault(); setTried(true); if (side && !short) onDecide(side, note.trim()); }}>
            {own && <p id="ap-own" className="flex gap-2 text-small font-medium text-wait-fg"><Icon name="users" size={17} className="mt-1" />{t('شاركت في القرار الأول، فيقرر في الاعتراض شخص آخر.', 'You took part in the first decision, so somebody else decides the appeal.')}</p>}
            <fieldset disabled={own} aria-describedby={own ? 'ap-own' : undefined} className="grid gap-3.5">
              <legend className="mb-2 text-small font-semibold">{t('قرارك', 'Your decision')}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {(['upheld', 'overturned'] as const).map((s) => (
                  <label key={s} className={cx('flex items-start gap-3 rounded-control px-3.5 py-3 text-small leading-snug ring-1 ring-inset transition-colors', own ? 'cursor-not-allowed bg-paper text-muted' : 'cursor-pointer', side === s ? 'bg-blue-100 ring-2 ring-blue-600' : cx('ring-line', !own && 'hover:bg-paper'))}>
                    <input type="radio" name="side" checked={side === s} onChange={() => setSide(s)} className="mt-0.5 size-4 accent-blue-600" />
                    <span><span className="block font-semibold">{s === 'upheld' ? t('أبقِ القرار', 'Keep the decision') : t('اقبل الاعتراض', 'Accept the appeal')}</span>
                      <span className="block text-micro text-muted">{s === 'upheld' ? t('يبقى المقطع مرفوضاً، ولا يُعترض عليه مرة أخرى.', 'The clip stays rejected, with no second appeal.')
                        : reward.belowMin ? t(`يصير مقبولاً. لا مكافأة حتى يبلغ ${formatCount(c.minViews)} مشاهدة معتمدة.`, `The clip is accepted. No reward until it reaches ${formatCount(c.minViews)} approved views.`)
                          : <>{t('يصير مقبولاً، وتقديره:', 'The clip is accepted. Estimate:')} <span dir="ltr" className="whitespace-nowrap tabular-nums">{formatCount(now)} ÷ 1,000 × {formatAmount(c.rate)} = {formatAmount(reward.total)}</span></>}</span></span>
                  </label>
                ))}
              </div>
              {tried && !side && <p className="text-micro font-semibold text-no-fg">{t('اختر أحد القرارين.', 'Choose one of the two.')}</p>}
              {!own && <Field label={t('سبب القرار', 'Reason for the decision')} hint={t('يقرؤه الكليبر.', 'The clipper reads it.')} error={tried && short ? t('اكتب سبباً يفهمه الكليبر، 10 أحرف على الأقل.', 'Write a reason the clipper can follow, at least 10 characters.') : undefined}>{(ids) => <Textarea {...ids} value={note} onChange={(e) => setNote(e.target.value)} className="!min-h-20" />}</Field>}
              <div className="flex flex-wrap items-center gap-3"><Button type="submit" disabled={own} aria-describedby={own ? 'ap-own' : undefined} className="max-sm:w-full">{side === 'overturned' ? t('اقبل الاعتراض', 'Accept the appeal') : side === 'upheld' ? t('أبقِ القرار', 'Keep the decision') : t('أصدر القرار', 'Give the decision')}</Button><span className="text-micro text-muted">{t('القرار نهائي ولا يُتراجع عنه.', 'The decision is final and cannot be undone.')}</span></div>
            </fieldset>
          </form>
        )}
      </div>
    </div>
  );
}
