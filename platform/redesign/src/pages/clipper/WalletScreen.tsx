import { useState, type FormEvent } from 'react';
import { useApp } from '@/app/state';
import { campaign } from '@/data/demo';
import { formatAmount, formatCount, parseAmountToHalalas } from '@/data/rules';
import { ScreenHead } from '@/shell/PanelShell';
import { Icon } from '@/ui/icons';
import { Badge, Button, cx, Field, Input, Money, Panel, Tag, useDemoAction, type Tone } from '@/ui/kit';
import { BalanceBar, Formula, MONEY_TONE, Thumb, Timeline, Txt, useDay, type Step } from './parts';
import { MIN_WITHDRAWAL, parts, useClipper, type RequestStatus } from './store';

export function WalletScreen() {
  const { t } = useApp();
  return (
    <>
      <ScreenHead title={t('المحفظة', 'Wallet')} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_368px] lg:grid-rows-[auto_1fr]">
        <Sum />
        <aside className="grid gap-6 lg:row-span-2"><Withdraw /><History /></aside>
        <Log />
      </div>
    </>
  );
}

/** The sum written out: four parts, one total. */
function Sum() {
  const { t } = useApp();
  const { wallet: w } = useClipper();
  const rows = [
    { k: 'available', label: t('متاح للسحب', 'Available to withdraw'), v: w.available },
    { k: 'held', label: t('قيد الانتظار', 'On hold'), v: w.held },
    { k: 'reserved', label: t('في طلب سحب', 'In a withdrawal'), v: w.reserved },
    { k: 'paid', label: t('دُفع لك', 'Paid to you'), v: w.paid },
  ] as const;
  return (
    <section aria-label={t('رصيدك', 'Your balance')} className="@container min-w-0 rounded-card bg-surface p-4 ring-1 ring-line md:p-6">
      <div className="flex items-center justify-between gap-3"><h2 className="d-4">{t('مجموع ما كسبته', 'Earned in total')}</h2><Tag className="text-muted">{t('محاكاة', 'Simulated')}</Tag></div>
      <p className="mt-1 mb-4 font-semibold"><Money v={w.earned} className="text-[40px]" /></p>
      <BalanceBar className="h-3" />
      <dl className="mt-4 grid @min-[600px]:grid-cols-4">
        {rows.map((r, i) => (
          <div key={r.k} className={cx('flex items-baseline justify-between gap-3 border-line-soft py-2.5 @max-[600px]:border-b @max-[600px]:last:border-0 @min-[600px]:relative @min-[600px]:block @min-[600px]:py-0', i > 0 && '@min-[600px]:ps-5')}>
            <dt className="flex items-center gap-2 text-small text-muted"><span aria-hidden="true" className={cx('size-2.5 rounded-[3px]', MONEY_TONE[r.k])} />{r.label}</dt>
            <dd className={cx('@min-[600px]:mt-1', !r.v && 'text-muted')}>{i > 0 && <span aria-hidden="true" className="absolute start-0 bottom-1.5 text-muted @max-[600px]:hidden"><Icon name="plus" size={13} strokeWidth={2.4} /></span>}<Money v={r.v} className={cx('text-[22px]', r.k === 'available' && 'text-blue-700')} /></dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* ── Withdraw: a form, or the open request that replaces it ──────────────── */
function Withdraw() {
  const { t, motion } = useApp();
  const day = useDay();
  const { wallet: w, open, ask, cancel } = useClipper();
  const demo = useDemoAction();
  const [text, setText] = useState('');
  const [tried, setTried] = useState(false);
  const v = parseAmountToHalalas(text);
  const error = v === null ? t('اكتب مبلغاً بالأرقام، مثل 250.00', 'Enter an amount in figures, such as 250.00')
    : v < MIN_WITHDRAWAL ? t(`أدنى مبلغ للسحب ${formatAmount(MIN_WITHDRAWAL)} ر.س`, `The least you can withdraw is ${formatAmount(MIN_WITHDRAWAL)} SAR`)
      : v > w.available ? t(`المتاح لك الآن ${formatAmount(w.available)} ر.س`, `You have ${formatAmount(w.available)} SAR available now`) : undefined;
  const send = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); setTried(true); if (error || v === null) { e.currentTarget.querySelector('input')?.focus(); return; } ask(v); setText(''); setTried(false); demo('أُرسل طلب السحب.', 'The withdrawal request was sent.'); };
  const method = (
    <div className="flex items-center justify-between gap-3 border-y border-line-soft py-3">
      <div><p className="text-micro text-muted">{t('وسيلة الصرف', 'Payout method')}</p><p className="mt-0.5 text-small font-semibold"><span dir="ltr" className="fig text-[16px]">•••• 4821</span> <span className="font-normal text-muted">{t('باسم ريان م.', 'in the name of Rayan M.')}</span></p></div>
      <Badge tone="ok">{t('معتمدة', 'Approved')}</Badge>
    </div>
  );
  if (open) {
    const steps: Step[] = [
      { label: t('أُرسل الطلب', 'Request sent'), note: day(open.askedAt), state: 'done' },
      { label: t('المراجعة والاعتماد', 'Review and approval'), note: t('فريق المالية', 'Finance team'), state: 'now' },
      { label: t('الدفع', 'Payment'), note: t('يدفعه شخص غير الذي اعتمده', 'Paid by someone other than the approver'), state: 'next' },
    ];
    return (
      <Panel title={t('طلبك الحالي', 'Your current request')} action={<Badge tone="wait">{t('قيد المراجعة', 'In review')}</Badge>}>
        <div className={cx('grid gap-4', motion === 'full' && 'animate-fade')}>
          <p className="font-semibold"><Money v={open.amount} className="text-[32px]" sim /></p>
          <Timeline steps={steps} upright />
          {method}
          <Button v="secondary" onClick={() => { cancel(); demo('أُلغي الطلب، وعاد المبلغ إلى رصيدك.', 'The request was cancelled and the amount is back in your balance.'); }}>{t('ألغِ الطلب', 'Cancel the request')}</Button>
          <p className="text-micro text-muted">{t('يمكنك إرسال طلب جديد حين يُدفع هذا أو يُلغى.', 'You can send another once this one is paid or cancelled.')}</p>
        </div>
      </Panel>
    );
  }
  const quick = [...new Set([MIN_WITHDRAWAL, 25000, 50000, w.available])].filter((x) => x <= w.available);
  return (
    <Panel title={t('اطلب سحباً', 'Request a withdrawal')} action={<Tag className="text-muted">{t('محاكاة', 'Simulated')}</Tag>}>
      <form noValidate onSubmit={send} className="grid gap-4">
        <Field label={t('المبلغ بالريال', 'Amount in SAR')} error={tried ? error : undefined} hint={<Txt>{t(`من ${formatAmount(MIN_WITHDRAWAL)} إلى ${formatAmount(w.available)}`, `From ${formatAmount(MIN_WITHDRAWAL)} to ${formatAmount(w.available)}`)}</Txt>}>
          {(ids) => <Input {...ids} inputMode="decimal" autoComplete="off" dir="ltr" placeholder="0.00" value={text} onChange={(e) => setText(e.target.value)} className="fig h-14 text-[28px] font-extrabold" />}
        </Field>
        <div className="flex flex-wrap gap-2">{quick.map((q) => <button key={q} type="button" aria-pressed={v === q} onClick={() => setText(formatAmount(q))} className={cx('min-h-10 rounded-control px-2.5 text-small transition-colors', v === q ? 'bg-blue-100 font-semibold text-blue-700' : 'bg-line-soft hover:bg-line')}>{q === w.available ? t('كل المتاح', 'All available') : <span className="fig">{formatAmount(q)}</span>}</button>)}</div>
        {method}
        <Button s="lg" type="submit" disabled={w.available < MIN_WITHDRAWAL}>{t('أرسل الطلب', 'Send the request')}</Button>
        <p className="text-micro text-muted">{t('يعتمده شخص ويدفعه شخص آخر. لا يصل أي تحويل حقيقي.', 'One person approves it and another pays it. No real transfer is made.')}</p>
      </form>
    </Panel>
  );
}
function History() {
  const { t, p } = useApp();
  const day = useDay();
  const { requests } = useClipper();
  const m: Record<RequestStatus, [Tone, string]> = { requested: ['wait', t('قيد المراجعة', 'In review')], paid: ['ok', t('مدفوع', 'Paid')], rejected: ['no', t('مرفوض', 'Refused')], cancelled: ['mute', t('ملغى', 'Cancelled')] };
  return (
    <Panel title={t('طلبات السحب', 'Withdrawals')} pad={false}>
      <ul className="divide-y divide-line-soft pb-1">
        {requests.map((r) => (
          <li key={r.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 px-4 py-3 md:px-5">
            <Money v={r.amount} className="text-[18px]" /><Badge tone={m[r.status][0]}>{m[r.status][1]}</Badge>
            <p className="col-span-2 mt-0.5 text-micro text-muted"><span dir="ltr">{r.id}</span> · <Txt>{t(`طُلب ${day(r.askedAt)}`, `Asked ${day(r.askedAt)}`)}</Txt>{r.endedAt && r.status === 'paid' && <> · <Txt>{t(`دُفع ${day(r.endedAt)}`, `Paid ${day(r.endedAt)}`)}</Txt></>}</p>
            {r.why && <p className="col-span-2 mt-1 text-small">{p(r.why)}</p>}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/* ── Rewards log: one line per approved reading ──────────────────────────── */
function Log() {
  const { t, p } = useApp();
  const day = useDay();
  const { find, mine } = useClipper();
  const waiting = mine.filter((x) => x.status === 'review').length;
  const reading = (r: (typeof parts)[number]) => <Txt>{r.from ? t(`قراءة ${day(r.approvedAt)}، الزيادة فقط`, `Read ${day(r.approvedAt)}, the rise only`) : t(`قراءة ${day(r.approvedAt)}`, `Read ${day(r.approvedAt)}`)}</Txt>;
  const rows = [...parts].sort((a, b) => b.releaseAt.localeCompare(a.releaseAt));
  const state = (r: (typeof rows)[number]) => r.released ? <Badge tone="ok"><span><Txt>{t(`أُتيحت ${day(r.releaseAt)}`, `Available ${day(r.releaseAt)}`)}</Txt></span></Badge> : <Badge tone="wait"><span><Txt>{t(`تتاح ${day(r.releaseAt)}`, `Opens ${day(r.releaseAt)}`)}</Txt></span></Badge>;
  return (
    <Panel title={t('سجل المكافآت', 'Rewards log')} pad={false} className="@container overflow-hidden" action={<span className="text-micro text-muted"><Txt>{t('تتاح كل مكافأة بعد 3 أيام من اعتماد القراءة', 'Each reward opens 3 days after its reading is approved')}</Txt></span>}>
      <table className="mt-2 w-full table-fixed border-collapse @max-[700px]:hidden">
        <colgroup><col /><col className="w-[222px]" /><col className="w-[150px]" /><col className="w-[124px]" /></colgroup>
        <thead className="border-y border-line-soft text-micro text-muted"><tr><th scope="col" className="py-2 ps-5 text-start font-normal">{t('المقطع', 'Clip')}</th><th scope="col" className="px-3 text-start font-normal">{t('الحساب', 'Calculation')}</th><th scope="col" className="px-3 text-start font-normal">{t('الإتاحة', 'Availability')}</th><th scope="col" className="pe-5 text-end font-normal">{t('المكافأة', 'Reward')}</th></tr></thead>
        <tbody className="divide-y divide-line-soft">
          {rows.map((r) => { const x = find(r.clip)!; return (
            <tr key={r.id} className="transition-colors hover:bg-paper">
              <th scope="row" className="py-2 ps-5 pe-3 text-start font-normal"><span className="flex items-center gap-3"><Thumb x={x} className="w-8 shrink-0" /><span className="min-w-0"><span className="line-clamp-2 text-small font-semibold leading-snug">{p(x.title)}</span><span className="text-micro text-muted">{reading(r)}</span></span></span></th>
              <td className="px-3"><Formula views={r.to - r.from} terms={campaign(x.campaign)} total={r.amount} className="text-small text-muted" /></td>
              <td className="px-3">{state(r)}</td>
              <td className="pe-5 text-end"><Money v={r.amount} className="text-[18px]" /></td>
            </tr>
          ); })}
        </tbody>
      </table>
      <ul className="mt-2 divide-y divide-line-soft border-t border-line-soft @min-[700px]:hidden">
        {rows.map((r) => { const x = find(r.clip)!; return (
          <li key={r.id} className="flex gap-3 px-4 py-3"><Thumb x={x} className="w-10 shrink-0 self-start" />
            <div className="min-w-0 flex-1"><p className="flex items-baseline justify-between gap-2"><span className="truncate font-semibold">{p(x.title)}</span><Money v={r.amount} className="shrink-0 text-[17px]" /></p><p className="text-micro text-muted">{reading(r)}</p><Formula views={r.to - r.from} terms={campaign(x.campaign)} total={r.amount} className="mt-1 block text-micro text-muted rtl:text-end" /><div className="mt-2">{state(r)}</div></div>
          </li>
        ); })}
      </ul>
      {waiting > 0 && <p className="border-t border-line-soft px-4 py-3 text-small text-muted md:px-5">{waiting === 1 ? t('مقطع واحد قيد المراجعة، ولا يُحتسب هنا قبل القبول.', '1 clip is under review and is not counted here before acceptance.') : waiting === 2 ? t('مقطعان قيد المراجعة، ولا يُحتسبان هنا قبل القبول.', '2 clips are under review and are not counted here before acceptance.') : <Txt>{t(`${waiting} مقاطع قيد المراجعة، ولا تُحتسب هنا قبل القبول.`, `${waiting} clips are under review and are not counted here before acceptance.`)}</Txt>}</p>}
    </Panel>
  );
}
