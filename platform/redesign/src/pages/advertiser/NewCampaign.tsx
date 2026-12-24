import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { useApp } from '@/app/state';
import { CATEGORY, PLATFORM, type Category } from '@/data/demo';
import { formatAmount, formatCount, parseAmountToHalalas, viewsCovered } from '@/data/rules';
import { Icon, PlatformIcon } from '@/ui/icons';
import { Button, buttonClass, Count, cx, Field, FilterChip, Input, Money, PlatformTag, Segmented, Tag, Textarea, useDemoAction } from '@/ui/kit';
import { ScreenHead } from '@/shell/PanelShell';
import { Poster } from '@/video/viewer';
import { CATEGORY_MEDIA, emptyForm, PLATFORMS, saveDraft, set, sourceOf, submitForm, useStore, type Form } from './store';

type Errors = Partial<Record<keyof Form | 'source', string>>;
const MIN_RATE = 100, MAX_RATE = 1500;
/** Which part of each still survives the shorter crop, so captions are not cut. */
const CROP: Record<Category, string> = { podcast: 'object-[50%_45%]', food: 'object-bottom', sport: 'object-[50%_75%]', travel: 'object-center', tech: 'object-[50%_40%]' };
const CATS = Object.keys(CATEGORY) as Category[];

export function NewCampaign() {
  const { t, go, motion } = useApp();
  const { form, step, reached, submitted, draftOf } = useStore();
  const demo = useDemoAction();
  const [tried, setTried] = useState(false);
  /** «احفظ المسودة» was pressed on an empty form. */
  const [bare, setBare] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const up = (patch: Partial<Form>) => set({ form: { ...form, ...patch } });
  const budget = parseAmountToHalalas(form.budget);
  const errors = check(form, budget, t);
  const mineOf = (i: number): (keyof Errors)[] => [['name', 'source', 'category', 'goal'], ['platforms'], ['budget'], []][i] as (keyof Errors)[];
  const bad = (i: number) => mineOf(i).some((k) => errors[k]);
  const e: Errors = tried ? errors : bare && !form.name.trim() ? { name: t('اكتب اسم الحملة لتُحفظ المسودة.', 'Write the campaign name to save a draft.') } : {};
  const short = [t('المحتوى', 'Content'), t('الجمهور', 'Audience'), t('الميزانية', 'Budget'), t('المراجعة', 'Review')];
  const steps = [t('المحتوى', 'Content'), t('الجمهور والمنصات', 'Audience and platforms'), t('الميزانية', 'Budget'), t('المراجعة والإرسال', 'Review and send')];

  const move = (to: number) => { moved.current = true; setTried(false); set({ step: to, reached: Math.max(reached, to) }); };
  const toWrong = () => requestAnimationFrame(() => body.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid] input, [data-invalid] button')?.focus());
  const next = () => {
    if (bad(step)) {
      setTried(true);
      toWrong();
      return;
    }
    if (step < 3) { move(step + 1); return; }
    const wrong = [0, 1, 2].find(bad);
    if (wrong !== undefined) { move(wrong); setTried(true); return; }
    submitForm(budget!);
    demo('أُرسل طلبك إلى الوكالة.', 'Your request was sent to the agency.');
    moved.current = true;
  };
  const save = () => {
    if (!saveDraft(budget ?? 0)) { setBare(true); toWrong(); return; }
    demo('حُفظت المسودة. تجدها في الحملات.', 'Draft saved. It is in your campaigns.');
    go('advertiser', 'campaigns');
  };
  useEffect(() => { if (!moved.current) return; moved.current = false; window.scrollTo({ top: 0 }); head.current?.focus({ preventScroll: true }); }, [step, submitted]);
  useGSAP(() => { if (motion === 'full' && body.current) gsap.fromTo(body.current, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.26, ease: 'power2.out', clearProps: 'all' }); }, { dependencies: [step, submitted] });

  if (submitted) return <Sent headRef={head} />;
  const nextLabel = step === 3 ? t('أرسل للمراجعة', 'Send for review') : t('التالي', 'Next');
  return (
    <>
      <ScreenHead title={draftOf ? t('أكمل المسودة', 'Finish the draft') : <><span className="max-sm:hidden">{t('طلب حملة جديدة', 'Request a campaign')}</span><span className="sm:hidden">{t('حملة جديدة', 'New campaign')}</span></>} actions={<Button v="secondary" className="max-sm:px-3 max-sm:text-small" onClick={save}>{t('احفظ المسودة', 'Save draft')}</Button>} />
      <ol className="mb-5 grid grid-cols-4 gap-1.5 md:mb-7 md:gap-3" aria-label={t('خطوات الطلب', 'Request steps')}>
        {steps.map((x, i) => {
          const done = i < reached && !bad(i) && i !== step;
          return (
            <li key={x} aria-current={i === step ? 'step' : undefined}>
              <button type="button" disabled={i > reached} onClick={() => move(i)} className="group block min-h-11 w-full text-start disabled:cursor-default">
                <span className="block h-1 overflow-hidden rounded-full bg-line"><span className={cx('block h-full origin-[var(--bar-origin)] bg-blue-600 transition-transform duration-300 ease-out-soft', i <= step ? 'scale-x-100' : 'scale-x-0')} /></span>
                <span className={cx('mt-2 flex items-center gap-1.5 text-micro md:text-small', i === step ? 'font-semibold text-ink' : 'text-muted', i <= reached && i !== step && 'group-hover:text-blue-700')}>{done ? <Icon name="check" size={15} className="text-ok-fg" /> : <span className="fig">{i + 1}</span>}<span className="truncate max-sm:hidden">{x}</span><span className={cx('sm:hidden', i !== step && 'sr-only')}>{short[i]}</span></span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="grid items-start gap-6 pb-24 xl:grid-cols-[minmax(0,1fr)_336px] xl:gap-10 xl:pb-0">
        <form ref={body as never} noValidate onSubmit={(ev) => { ev.preventDefault(); next(); }} className="min-w-0">
          <h2 ref={head} tabIndex={-1} className="d-3 mb-5 outline-none">{[t('ما الذي نقصّ منه؟', 'What do we cut from?'), t('لمن، وأين يُنشر؟', 'Who is it for, and where?'), t('كم تخصّص للمكافآت؟', 'How much for rewards?'), t('راجع طلبك', 'Check your request')][step]}</h2>
          {step === 0 && <StepContent f={form} up={up} e={e} />}
          {step === 1 && <StepAudience f={form} up={up} e={e} />}
          {step === 2 && <StepBudget f={form} up={up} e={e} budget={budget} />}
          {step === 3 && <StepReview f={form} budget={budget} edit={move} />}
          <div className="mt-8 hidden items-center gap-3 border-t border-line pt-5 xl:flex">
            {step > 0 && <Button v="secondary" onClick={() => move(step - 1)}>{t('السابق', 'Back')}</Button>}
            <Button type="submit" iconEnd={step < 3 ? 'arrow' : undefined}>{nextLabel}</Button>
          </div>
          <button type="submit" className="sr-only" tabIndex={-1} aria-hidden="true" />
        </form>
        <aside aria-label={t('ملخص الطلب', 'Request summary')} className="sticky top-[calc(var(--bar)+24px)] hidden xl:block"><Summary f={form} budget={budget} /></aside>
      </div>
      <Dock f={form} budget={budget} step={step} label={nextLabel} onNext={next} onBack={() => move(step - 1)} />
    </>
  );
}

function check(f: Form, budget: number | null, t: (ar: string, en: string) => string): Errors {
  const e: Errors = {};
  if (f.name.trim().length < 3) e.name = t('اكتب اسماً من 3 أحرف على الأقل.', 'Write a name of at least 3 letters.');
  if (f.sourceKind === 'link') {
    if (!f.link.trim()) e.source = t('أضف رابط الفيديو الأصلي.', 'Add the link to the source video.');
    else { try { if (new URL(f.link.trim()).protocol !== 'https:') throw 0; } catch { e.source = t('الرابط غير صحيح. يبدأ الرابط بـ https://', 'This link is not valid. It starts with https://'); } }
  } else if (!f.file) e.source = t('اختر ملفاً واحداً على الأقل.', 'Choose at least one file.');
  if (!f.category) e.category = t('اختر نوع المحتوى.', 'Choose the type of content.');
  if (f.goal.trim().length < 10) e.goal = t('اكتب الهدف في جملة.', 'Write the goal in a sentence.');
  if (!f.platforms.length) e.platforms = t('اختر منصة واحدة على الأقل.', 'Choose at least one platform.');
  if (budget === null) e.budget = f.budget.trim() ? t('اكتب المبلغ بالأرقام، مثل 5,000 أو 5000.50', 'Write the amount in figures, such as 5,000 or 5000.50') : t('اكتب الميزانية المطلوبة.', 'Write the budget you want.');
  else if (budget < 100000) e.budget = t('اكتب مبلغاً من 1,000 ر.س فأكثر في هذه المعاينة.', 'In this preview, write 1,000 SAR or more.');
  return e;
}

interface StepProps { f: Form; up: (p: Partial<Form>) => void; e: Errors }
function Group({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  const id = useId();
  return <fieldset className="min-w-0" aria-describedby={error || hint ? `${id}-n` : undefined} data-invalid={error ? '' : undefined}><legend className="mb-1.5 text-small font-semibold">{label}</legend>{children}{(error ?? hint) && <p id={`${id}-n`} className={cx('mt-1.5 text-micro', error ? 'font-semibold text-no-fg' : 'text-muted')}>{error ?? hint}</p>}</fieldset>;
}

function StepContent({ f, up, e }: StepProps) {
  const { t, p } = useApp();
  const id = useId();
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <Field label={t('اسم الحملة', 'Campaign name')} error={e.name}>{(a) => <Input {...a} value={f.name} onChange={(x) => up({ name: x.target.value })} placeholder={t('مثل: قائمة الشتاء', 'For example: Winter menu')} className="max-w-[460px]" />}</Field>
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">{f.sourceKind === 'link' ? <label htmlFor={`${id}-l`} className="text-small font-semibold">{t('رابط الفيديو الأصلي', 'Link to the source video')}</label> : <span className="text-small font-semibold">{t('ملف الفيديو الأصلي', 'Source video file')}</span>}
          <Segmented value={f.sourceKind} onChange={(v) => up({ sourceKind: v })} label={t('كيف تضيفه؟', 'How will you add it?')} options={[{ v: 'link', label: t('رابط', 'Link') }, { v: 'file', label: t('ملف', 'File') }]} /></div>
        {f.sourceKind === 'link' ? (
          <><Input id={`${id}-l`} type="url" dir="ltr" inputMode="url" value={f.link} onChange={(x) => up({ link: x.target.value })} placeholder="https://" aria-invalid={e.source ? true : undefined} aria-describedby={`${id}-ln`} />
            <p id={`${id}-ln`} className={cx('mt-1.5 text-micro', e.source ? 'font-semibold text-no-fg' : 'text-muted')}>{e.source ?? t('حلقة منشورة أو ملف في خدمة تخزين، يستطيع من يصله الرابط فتحه.', 'A published episode or a file in cloud storage that anyone with the link can open.')}</p></>
        ) : <FileBox f={f} up={up} error={e.source} />}
      </div>
      <Group label={t('نوع المحتوى', 'Type of content')} error={e.category}>
        <div className="grid grid-cols-5 gap-2 md:gap-3">
          {CATS.map((k) => (
            <label key={k} className="group cursor-pointer">
              <input type="radio" name="category" value={k} checked={f.category === k} onChange={() => up({ category: k })} className="peer sr-only" />
              <span className="relative block aspect-[3/4] overflow-hidden rounded-[10px] bg-ink ring-offset-2 ring-offset-paper transition-shadow peer-checked:ring-3 peer-checked:ring-blue-600 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-focus">
                <Poster media={CATEGORY_MEDIA[k]} className={cx(CROP[k], 'transition-[transform,opacity] duration-300 ease-out-soft group-hover:scale-[1.04]', f.category && f.category !== k && 'opacity-60')} />
                {f.category === k && <span className="absolute end-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-blue-600 text-surface"><Icon name="check" size={14} /></span>}
              </span>
              <span className={cx('mt-1.5 block text-center text-[12px] leading-tight md:text-small', f.category === k ? 'font-semibold' : 'text-muted')}>{p(CATEGORY[k])}</span>
            </label>
          ))}
        </div>
      </Group>
      <Field label={t('الهدف', 'Goal')} error={e.goal} hint={t('ما الذي ينبغي أن يعرفه المشاهد أو يفعله؟', 'What should a viewer learn or do?')}>{(a) => <Textarea {...a} value={f.goal} onChange={(x) => up({ goal: x.target.value })} />}</Field>
    </div>
  );
}
function FileBox({ f, up, error }: { f: Form; up: StepProps['up']; error?: string }) {
  const { t } = useApp();
  const id = useId();
  return (
    <div data-invalid={error ? '' : undefined}>
      <label className={cx('relative flex min-h-24 cursor-pointer items-center gap-4 rounded-control border border-dashed bg-surface px-4 transition-colors hover:border-blue-600 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus', error ? 'border-no-fg' : 'border-muted/50')}>
        <input type="file" accept="video/mp4,video/quicktime" aria-describedby={`${id}-n`} className="sr-only" onChange={(x) => up({ file: x.target.files?.[0]?.name ?? '' })} />
        <Icon name={f.file ? 'clip' : 'upload'} size={24} className="text-blue-700" />
        <span className="min-w-0"><span className="block truncate font-semibold" dir="auto">{f.file || t('اختر ملف الفيديو', 'Choose the video file')}</span><span className="block text-micro text-muted">{f.file ? t('اضغط لاختيار ملف آخر', 'Press to choose another file') : t('MP4 أو MOV', 'MP4 or MOV')}</span></span>
      </label>
      <p id={`${id}-n`} className={cx('mt-1.5 text-micro', error ? 'font-semibold text-no-fg' : 'text-muted')}>{error ?? t('معاينة: يُقرأ اسم الملف فقط، ولا يُرفع.', 'Preview: only the file name is read. Nothing is uploaded.')}</p>
    </div>
  );
}

function StepAudience({ f, up, e }: StepProps) {
  const { t, p } = useApp();
  const flip = (k: Form['platforms'][number]) => up({ platforms: PLATFORMS.filter((x) => (x === k ? !f.platforms.includes(k) : f.platforms.includes(x))) });
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-7">
      <Group label={t('المنصات المطلوبة', 'Platforms wanted')} error={e.platforms}>
        <div className="grid overflow-hidden rounded-card bg-surface ring-1 ring-line sm:grid-cols-3">
          {PLATFORMS.map((k) => {
            const on = f.platforms.includes(k);
            return (
              <button key={k} type="button" aria-pressed={on} onClick={() => flip(k)} className={cx('flex min-h-16 items-center gap-3 border-line px-4 text-start transition-colors -outline-offset-3 not-first:border-t sm:not-first:border-s sm:not-first:border-t-0', on ? 'bg-blue-100' : 'hover:bg-line-soft')}>
                <PlatformIcon name={k} size={22} className={on ? 'text-blue-700' : 'text-muted'} />
                <span className="flex-1"><span className="block font-semibold">{p(PLATFORM[k])}</span>{p(PLATFORM[k].format) !== p(PLATFORM[k]) && <span className="block text-micro text-muted">{p(PLATFORM[k].format)}</span>}</span>
                <span aria-hidden="true" className={cx('grid size-6 place-items-center rounded-chip', on ? 'bg-blue-600 text-surface' : 'ring-1 ring-inset ring-muted/40')}>{on && <Icon name="check" size={15} />}</span>
              </button>
            );
          })}
        </div>
      </Group>
      <Group label={t('أين جمهورك؟', 'Where is your audience?')}>
        <Segmented value={f.region} onChange={(v) => up({ region: v })} label={t('المنطقة', 'Region')} options={[{ v: 'sa', label: t('السعودية', 'Saudi Arabia') }, { v: 'gulf', label: t('الخليج', 'The Gulf') }, { v: 'any', label: t('أي مكان', 'Anywhere') }]} />
      </Group>
      <Field label={t('الجمهور المستهدف (اختياري)', 'Target audience (optional)')} hint={t('مثل العمر والمدينة والاهتمام.', 'For example age, city and interests.')}>{(a) => <Input {...a} value={f.audience} onChange={(x) => up({ audience: x.target.value })} />}</Field>
      <Group label={t('طول المقطع', 'Clip length')}>
        <div className="flex flex-wrap gap-1.5">{LENGTHS.map((k) => <FilterChip key={k} on={f.length === k} onClick={() => up({ length: k })}>{lengthText(k, t)}</FilterChip>)}</div>
      </Group>
      <Field label={t('ما الذي يجب أن يظهر؟ (اختياري)', 'What has to appear? (optional)')} hint={t('تكتب الوكالة التعليمات النهائية من هنا.', 'The agency writes the final brief from this.')}>{(a) => <Textarea {...a} value={f.must} onChange={(x) => up({ must: x.target.value })} placeholder={t('مثل: أظهر الكوب قبل أول ثانيتين', 'For example: show the cup within the first two seconds')} />}</Field>
    </div>
  );
}
const LENGTHS = ['short', 'mid', 'long'] as const;
const lengthText = (k: Form['length'], t: (a: string, e: string) => string) => ({ short: t('من 10 إلى 25 ثانية', '10 to 25 seconds'), mid: t('من 15 إلى 45 ثانية', '15 to 45 seconds'), long: t('من 30 إلى 60 ثانية', '30 to 60 seconds') })[k];

function StepBudget({ f, up, e, budget }: StepProps & { budget: number | null }) {
  const { t } = useApp();
  const id = useId();
  const rates = [Math.max(MIN_RATE, f.rate - 100), f.rate, Math.min(MAX_RATE, f.rate + 100)].filter((x, i, a) => a.indexOf(x) === i);
  const most = viewsCovered(budget ?? 0, rates[0]!);
  const pct = ((f.rate - MIN_RATE) / (MAX_RATE - MIN_RATE)) * 100;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8">
      <div>
        <label htmlFor={`${id}-b`} className="text-small font-semibold">{t('ميزانية المكافآت المطلوبة', 'Rewards budget wanted')}</label>
        <div className="mt-1.5 flex items-baseline gap-3 rounded-card bg-surface px-4 py-1.5 ring-1 ring-line has-aria-invalid:ring-no-fg has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus md:px-5">
          <input id={`${id}-b`} inputMode="decimal" autoComplete="off" value={f.budget} onChange={(x) => up({ budget: x.target.value })} placeholder="5,000" aria-invalid={e.budget ? true : undefined} aria-describedby={`${id}-bn`}
            onBlur={() => { if (budget !== null) up({ budget: formatAmount(budget).replace(/\.00$/, '') }); }} className="fig w-full min-w-0 flex-1 bg-transparent py-1 text-start text-[40px] outline-none placeholder:text-muted/60 rtl:text-right md:text-[52px]" />
          <span className="text-[17px] font-medium text-muted">{t('ر.س', 'SAR')}</span>
        </div>
        <p id={`${id}-bn`} className={cx('mt-2 text-micro', e.budget ? 'font-semibold text-no-fg' : 'text-muted')}>{e.budget ?? t('طلب وليس التزاماً. تُضاف العمولة والضريبة إليها حين تحدّد الوكالة الشروط.', 'A request, not a commitment. Fee and VAT are added when the agency sets the terms.')}</p>
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label={t('مبالغ جاهزة', 'Ready amounts')}>{[250000, 500000, 1000000, 2000000].map((v) => <FilterChip key={v} on={budget === v} onClick={() => up({ budget: formatAmount(v).replace(/\.00$/, '') })}><span className="fig">{formatCount(v / 100)}</span></FilterChip>)}</div>
      </div>

      <div>
        <div className="flex items-baseline justify-between gap-3"><label htmlFor={`${id}-r`} className="text-small font-semibold">{t('سعر الألف مشاهدة، للمثال', 'Rate per 1,000 views, as an example')}</label><Money v={f.rate} className="text-[24px]" /></div>
        <input id={`${id}-r`} type="range" min={MIN_RATE} max={MAX_RATE} step={25} value={f.rate} onChange={(x) => up({ rate: Number(x.target.value) })} aria-valuetext={t(`${formatAmount(f.rate)} ريال`, `${formatAmount(f.rate)} SAR`)} style={{ '--track': `linear-gradient(to var(--range-end), var(--color-blue-600) ${pct}%, var(--color-line) ${pct}%)` } as React.CSSProperties} className="[--range-end:right] rtl:[--range-end:left]" />
        <p className="text-micro text-muted">{t('حرّكه لترى الأثر. تحدّد الوكالة السعر النهائي.', 'Move it to see the effect. The agency sets the final rate.')}</p>
      </div>

      <section aria-live="polite" className="border-t border-line pt-5">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2"><h3 className="d-4">{t('كم مشاهدة تغطي؟', 'How many views does it cover?')}</h3><Tag className="text-muted">{t('تقدير', 'Estimate')}</Tag></div>
        <ul className="grid gap-2.5">
          {rates.map((r) => {
            const v = viewsCovered(budget ?? 0, r);
            const me = r === f.rate;
            return (
              <li key={r} className="grid grid-cols-[78px_minmax(0,1fr)_116px] items-center gap-3 text-small">
                <span className={me ? 'font-semibold' : 'text-muted'}><Money v={r} className="text-[16px]" /></span>
                <span aria-hidden="true" className="h-6 overflow-hidden rounded-chip bg-line-soft"><span className={cx('block h-full origin-[var(--bar-origin)] rounded-chip transition-transform duration-300 ease-out-soft', me ? 'bg-blue-600' : 'bg-blue-300')} style={{ transform: `scaleX(${most ? v / most : 0})` }} /></span>
                <Count v={v} className={cx('text-end', me ? 'text-[20px]' : 'text-[16px] text-muted')} />
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-micro text-muted">{t('الميزانية ÷ السعر × 1,000. لا يشمل العمولة ولا الضريبة، وليس وعداً بعدد مشاهدات.', 'Budget ÷ rate × 1,000. Excludes fee and VAT, and is not a promise of views.')}</p>
      </section>

      <Group label={t('متى تريد أن تبدأ؟', 'When would you like to start?')}><div className="flex flex-wrap gap-1.5">{STARTS.map((k) => <FilterChip key={k} on={f.start === k} onClick={() => up({ start: k })}>{startText(k, t)}</FilterChip>)}</div></Group>
    </div>
  );
}
const STARTS = ['soon', 'twoWeeks', 'month'] as const;
export const startText = (k: Form['start'], t: (a: string, e: string) => string) => ({ soon: t('فور الاعتماد', 'Once approved'), twoWeeks: t('بعد أسبوعين', 'In two weeks'), month: t('بعد شهر', 'In a month') })[k];
const regionText = (k: Form['region'], t: (a: string, e: string) => string) => ({ sa: t('السعودية', 'Saudi Arabia'), gulf: t('الخليج', 'The Gulf'), any: t('أي مكان', 'Anywhere') })[k];

function StepReview({ f, budget, edit }: { f: Form; budget: number | null; edit: (i: number) => void }) {
  const { t } = useApp();
  return (
    <div>
      <RequestFacts f={f} budget={budget ?? 0} edit={edit} />
      <p className="flex gap-2.5 rounded-control bg-blue-100 p-3.5 text-small text-blue-700"><Icon name="info" size={18} className="mt-0.5" /><span>{t('إرسال الطلب لا يطلق الحملة. تراجعه الوكالة وتحدّد الشروط، ثم تموّل أنت الحملة. ', 'Sending the request does not launch the campaign. The agency reviews it and sets the terms, then you fund the campaign. ')}<strong className="font-semibold">{t('لا يُعدَّل الطلب بعد إرساله إلا إذا أعادته الوكالة إليك.', 'After sending, you can edit it only if the agency returns it to you.')}</strong></span></p>
    </div>
  );
}
/** Everything written in a request. With `edit` it is the last step of the form, without it the record of what was sent. */
export function RequestFacts({ f, budget, edit, start }: { f: Form; budget: number; edit?: (i: number) => void; start?: ReactNode }) {
  const { t, p } = useApp();
  const block = (i: number, title: string, rows: [string, ReactNode][]) => (
    <section className={cx('grid gap-x-8 gap-y-2 border-t border-line first:border-0 first:pt-0', edit ? 'py-5 sm:grid-cols-[150px_1fr]' : 'py-4 last:pb-0')}>
      <div className="flex items-baseline justify-between gap-2 sm:block"><h3 className="d-4">{title}</h3>{edit && <button type="button" onClick={() => edit(i)} aria-label={t(`عدّل: ${title}`, `Edit: ${title}`)} className="min-h-9 text-small font-semibold text-blue-700 hover:underline">{t('عدّل', 'Edit')}</button>}</div>
      <dl className="grid gap-2.5 text-small">{rows.map(([k, v]) => <div key={k} className="grid grid-cols-[112px_minmax(0,1fr)] gap-3"><dt className="text-muted">{k}</dt><dd className="min-w-0 break-words">{v}</dd></div>)}</dl>
    </section>
  );
  return (
    <div>
      {block(0, t('المحتوى', 'Content'), [
        [t('الاسم', 'Name'), <span key="n" className="font-semibold">{f.name}</span>],
        [t('المصدر', 'Source'), <span key="s" dir="ltr" className="break-all">{sourceOf(f)}</span>],
        [t('النوع', 'Type'), f.category ? p(CATEGORY[f.category]) : ''],
        [t('الهدف', 'Goal'), f.goal],
      ])}
      {block(1, t('الجمهور والمنصات', 'Audience and platforms'), [
        [t('المنصات', 'Platforms'), <span key="p" className="flex flex-wrap gap-x-4">{f.platforms.map((k) => <PlatformTag key={k} name={k} />)}</span>],
        [t('الجمهور', 'Audience'), [regionText(f.region, t), f.audience].filter(Boolean).join(t('، ', ', '))],
        [t('طول المقطع', 'Clip length'), lengthText(f.length, t)],
        ...(f.must.trim() ? [[t('يجب أن يظهر', 'Has to appear'), f.must] as [string, ReactNode]] : []),
      ])}
      {block(2, t('الميزانية', 'Budget'), [
        [t('المطلوبة', 'Requested'), <Money key="b" v={budget} className="text-[18px]" sim />],
        [t('سعر المثال', 'Example rate'), <Money key="r" v={f.rate} className="text-[16px]" />],
        [t('تغطي تقديراً', 'Covers, estimated'), <span key="v"><Count v={viewsCovered(budget, f.rate)} className="text-[16px]" /> {t('مشاهدة', 'views')}</span>],
        [t('البداية', 'Start'), start ?? startText(f.start, t)],
      ])}
    </div>
  );
}

/** What the request looks like so far. Grows as fields are filled. */
function Summary({ f, budget, bare = false }: { f: Form; budget: number | null; bare?: boolean }) {
  const { t, p } = useApp();
  const none = <span className="text-muted">{t('لم يُحدَّد', 'Not set')}</span>;
  const rows: [string, ReactNode][] = [
    [t('المصدر', 'Source'), sourceOf(f) ? <span dir="ltr" className="block max-w-[170px] truncate">{sourceOf(f).replace(/^https:\/\/(www\.)?/, '')}</span> : none],
    [t('المنصات', 'Platforms'), f.platforms.length ? <span className="flex gap-2.5">{f.platforms.map((k) => <PlatformTag key={k} name={k} withName={false} />)}</span> : none],
    [t('الجمهور', 'Audience'), regionText(f.region, t)],
    [t('الميزانية', 'Budget'), budget ? <Money v={budget} className="text-[17px]" /> : none],
  ];
  return (
    <div className={cx(!bare && 'overflow-hidden rounded-card bg-surface ring-1 ring-line')}>
      <div className={cx('flex gap-4', bare ? 'pb-4' : 'p-4')}>
        <span className={cx('relative grid h-[136px] w-[76px] shrink-0 place-items-center overflow-hidden rounded-[10px]', f.category ? 'bg-ink' : 'border border-dashed border-muted/45 text-muted')}>{f.category ? <Poster key={f.category} media={CATEGORY_MEDIA[f.category]} /> : <Icon name="clip" size={22} />}</span>
        <div className="min-w-0 flex-1 self-center"><p className={cx('d-4 line-clamp-3 break-words', !f.name && 'text-muted')}>{f.name || t('حملة بلا اسم', 'Unnamed campaign')}</p>{f.category && <p className="mt-1 text-small text-muted">{p(CATEGORY[f.category])}</p>}{f.category && <p className="mt-1 text-micro text-muted">{t('الصورة للمثال', 'Picture is an example')}</p>}</div>
      </div>
      <dl className={cx('text-small', !bare && 'px-4')}>{rows.map(([k, v]) => <div key={k} className="flex min-h-10 items-center justify-between gap-3 border-t border-line-soft"><dt className="text-muted">{k}</dt><dd className="min-w-0">{v}</dd></div>)}</dl>
      <div className={cx('border-t border-line', bare ? 'pt-4' : 'p-4')}>
        <p className="text-micro text-muted">{t('تغطي الميزانية تقديراً', 'The budget covers, estimated')}</p>
        {budget ? <p className="mt-1 flex items-baseline gap-2"><Count v={viewsCovered(budget, f.rate)} className="text-[32px]" /><span className="text-small text-muted">{t('مشاهدة', 'views')}</span></p> : <p className="mt-1 text-small">{t('يظهر الرقم بعد كتابة الميزانية.', 'The figure appears once you write a budget.')}</p>}
        <p className={cx('mt-1 text-micro text-muted', !budget && 'hidden')}>{t('بسعر ', 'at ')}<Money v={f.rate} />{t(' لكل ألف، دون العمولة والضريبة.', ' per 1,000, excluding fee and VAT.')}</p>
      </div>
    </div>
  );
}

/** Phone: the summary folds into a bar above the tabs, beside the one button that moves things on. */
function Dock({ f, budget, step, label, onNext, onBack }: { f: Form; budget: number | null; step: number; label: string; onNext: () => void; onBack: () => void }) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  const id = useId();
  useEffect(() => { setOpen(false); }, [step]);
  return (
    <div className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] lg:bottom-0 lg:start-59 z-40 border-t border-line bg-surface shadow-float xl:hidden">
      {open && <div id={id} className="max-h-[56svh] animate-fade overflow-y-auto p-4"><Summary f={f} budget={budget} bare /></div>}
      <div className={cx('flex items-center gap-2 p-2.5', open && 'border-t border-line-soft')}>
        {step > 0 && <button type="button" onClick={onBack} aria-label={t('السابق', 'Back')} className="grid size-11 shrink-0 place-items-center rounded-control ring-1 ring-inset ring-line"><Icon name="arrow" size={20} className="rotate-180" /></button>}
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-control px-2 text-start">
          <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-micro text-muted">{budget ? t('تغطي تقديراً', 'Covers, estimated') : t('ملخص الطلب', 'Summary')}</span><span className="block truncate text-small font-semibold">{budget ? <><Count v={viewsCovered(budget, f.rate)} className="text-[17px]" /> {t('مشاهدة', 'views')}</> : f.name || t('حملة بلا اسم', 'Unnamed campaign')}</span></span>
          <Icon name="down" size={18} className={cx('text-muted transition-transform', !open && 'rotate-180')} />
        </button>
        <Button onClick={onNext} className="min-w-[108px]">{label}</Button>
      </div>
    </div>
  );
}

function Sent({ headRef }: { headRef: React.RefObject<HTMLHeadingElement | null> }) {
  const { t, href } = useApp();
  const { form: f, submitted } = useStore();
  const budget = parseAmountToHalalas(f.budget) ?? 0;
  const next: [string, string][] = [
    [t('تراجع الوكالة الطلب', 'The agency reviews the request'), t('إن احتاج تعديلاً أعادته إليك بملاحظة.', 'If it needs a change, it comes back to you with a note.')],
    [t('تحدّد الوكالة الشروط', 'The agency sets the terms'), t('سعر الألف والعمولة والضريبة والتواريخ. تراها قبل أن تموّل.', 'The rate per 1,000, the fee, VAT and dates. You see them before you fund.')],
    [t('تموّل أنت الحملة', 'You fund the campaign'), t('لا يُصرف شيء قبل أن تموّل.', 'Nothing is spent before you fund it.')],
    [t('تبدأ الحملة', 'The campaign starts'), t('تُفتح للكليبرز في تاريخ بدايتها.', 'It opens to clippers on its start date.')],
  ];
  return (
    <div className="mx-auto grid max-w-[880px] gap-8 py-4 md:grid-cols-[220px_1fr] md:gap-12 md:py-10">
      <div className="relative mx-auto aspect-[9/16] w-full max-w-[150px] self-start overflow-hidden rounded-card bg-ink md:max-w-none">{f.category && <Poster media={CATEGORY_MEDIA[f.category]} />}</div>
      <div>
        <p className="inline-flex items-center gap-1.5 text-small font-semibold text-ok-fg"><Icon name="check" size={18} />{t('أُرسل الطلب', 'Request sent')}</p>
        <h1 ref={headRef} tabIndex={-1} className="d-1 mt-1 outline-none">{f.name}</h1>
        <p className="mt-2 text-small text-muted">{t('ميزانية مطلوبة ', 'Budget requested ')}<Money v={budget} className="text-ink" sim /></p>
        <ol className="mt-7 border-t border-line">
          {next.map(([a, b], i) => <li key={a} className="grid grid-cols-[28px_1fr] gap-3 border-b border-line-soft py-3"><span className={cx('fig text-[20px]', i === 0 ? 'text-blue-700' : 'text-muted')}>{i + 1}</span><span><span className="block font-semibold">{a}</span><span className="block text-small text-muted">{b}</span></span></li>)}
        </ol>
        <div className="mt-6 flex flex-wrap gap-2"><a href={href('advertiser', 'campaigns')} className={buttonClass()}>{t('تابعه في الحملات', 'Follow it in Campaigns')}</a><Button v="secondary" onClick={() => set({ form: emptyForm, step: 0, reached: 0, draftOf: null, submitted: null })}>{t('طلب آخر', 'Another request')}</Button></div>
        {submitted && <p className="mt-4 text-micro text-muted">{t('معاينة: لم يُرسل شيء خارج هذه الصفحة.', 'Preview: nothing left this page.')}</p>}
      </div>
    </div>
  );
}
