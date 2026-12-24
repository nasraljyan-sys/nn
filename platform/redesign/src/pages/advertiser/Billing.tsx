import { useState } from 'react';
import { useApp } from '@/app/state';
import { formatDay } from '@/data/demo';
import { formatAmount } from '@/data/rules';
import { Badge, Button, Count, cx, Money, Panel, Tag, useDemoAction } from '@/ui/kit';
import { ScreenHead } from '@/shell/PanelShell';
import { NewButton } from './Overview';
import { CampaignStill } from './parts';
import { DUHA, find, SUMMER, TODAY, type Mine } from './store';
import { num } from './Reports';

/* The statement is computed from the campaigns, so it can never disagree with the other screens. */
const KHOBAR = find('khobar');
interface Doc { no: string; of: Mine; approved: string; at: string }
/* The ledger's own example: neither the fee nor what is taxed has been decided. */
const fee = (budget: number) => Math.floor(budget / 10);
const vat = (budget: number) => Math.floor((fee(budget) * 15) / 100);
const docs: Doc[] = [
  { no: 'LQ-1042', of: SUMMER, approved: '2026-11-26', at: '2026-11-29' },
  { no: 'LQ-1038', of: DUHA, approved: '2026-11-18', at: '2026-11-20' },
  { no: 'LQ-1021', of: KHOBAR, approved: '2026-09-24', at: '2026-09-28' },
];
type Kind = 'in' | 'spent' | 'back';
interface Entry { at: string; kind: Kind; of: Mine; amount: number; doc?: string }
const entries: (Entry & { balance: number })[] = (() => {
  const rows: Entry[] = [
    { at: '2026-09-28', kind: 'in', of: KHOBAR, amount: KHOBAR.budget, doc: 'LQ-1021' },
    { at: '2026-11-12', kind: 'spent', of: KHOBAR, amount: -KHOBAR.spent },
    { at: '2026-11-20', kind: 'in', of: DUHA, amount: DUHA.budget, doc: 'LQ-1038' },
    { at: '2026-11-29', kind: 'in', of: SUMMER, amount: SUMMER.budget, doc: 'LQ-1042' },
    { at: TODAY, kind: 'spent', of: DUHA, amount: -DUHA.spent },
    { at: TODAY, kind: 'spent', of: SUMMER, amount: -SUMMER.spent },
  ];
  let b = 0;
  return rows.map((x) => ({ ...x, balance: (b += x.amount) })).reverse();
})();

export function Billing() {
  const { t, p, lang, motion } = useApp();
  const [no, setNo] = useState('LQ-1038');
  /** On a phone the document sits below the statement, so choosing one brings it into view. */
  const show = (id: string) => { setNo(id); if (innerWidth < 1280) document.getElementById('invoice')?.scrollIntoView({ behavior: motion === 'full' ? 'smooth' : 'auto', block: 'start' }); };
  const doc = docs.find((d) => d.no === no) ?? docs[0]!;
  const received = docs.reduce((a, d) => a + d.of.budget, 0);
  const spent = [DUHA, SUMMER, KHOBAR].reduce((a, c) => a + c.spent, 0);
  const held = DUHA.reserved + SUMMER.reserved;
  const back = KHOBAR.budget - KHOBAR.spent;
  const left = received - spent - held - back;
  const parts = [
    { k: 'spent', label: t('صُرف مكافآت', 'Spent on rewards'), v: spent, c: 'bg-blue-600' },
    { k: 'held', label: t('محجوز للمراجعة', 'Held for review'), v: held, c: 'bg-blue-300' },
    { k: 'left', label: t('متبقٍ في حملاتك', 'Left in your campaigns'), v: left, c: 'bg-line ring-1 ring-inset ring-muted/30' },
    { k: 'back', label: t('بقي لك بعد التسوية', 'Left after settlement'), v: back, c: 'bg-ok-fg' },
  ];
  const what = (e: Entry) => e.kind === 'in' ? t('تمويل حملة', 'Campaign funding') : e.of.status === 'settled' ? t('تسوية حملة، مكافآت صُرفت', 'Settlement, rewards spent') : t('مكافآت احتُسبت حتى اليوم', 'Rewards counted to date');
  return (
    <>
      <ScreenHead title={t('الفواتير', 'Billing')} lead={<span className="max-sm:hidden">{t('ما دفعته، وما صُرف منه، وما بقي لك. كل المبالغ محاكاة.', 'What you paid, what was spent and what is left. Every amount is simulated.')}</span>} actions={<NewButton />} />

      <section aria-label={t('أين يقف تمويلك', 'Where your funding stands')} className="mb-6 border-y border-line py-4">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <div><p className="text-micro text-muted">{t('ورد منك لميزانيات المكافآت', 'Received from you for rewards budgets')}</p><p className="mt-1 leading-none"><Money v={received} className="text-[34px] md:text-[42px]" sim /></p></div>
          <dl className="grid w-full grid-cols-2 gap-x-6 gap-y-2.5 sm:flex sm:w-auto sm:gap-x-9">
            {parts.map((x) => <div key={x.k}><dt className="flex items-center gap-1.5 text-micro whitespace-nowrap text-muted"><span aria-hidden="true" className={cx('size-2.5 rounded-[3px]', x.c)} />{x.label}</dt><dd className="mt-0.5"><Money v={x.v} className="text-[19px]" /></dd></div>)}
          </dl>
        </div>
        <div aria-hidden="true" className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-line">{parts.map((x) => <span key={x.k} className={cx('h-full', x.k === 'left' ? 'bg-line' : x.c)} style={{ width: `${Math.max((x.v / received) * 100, 0.8)}%` }} />)}</div>
        <p className="mt-3 text-micro text-muted">{t(`بقي لك ${formatAmount(back)} ر.س من «${KHOBAR.name.ar}» بعد تسويتها. تنسّق معك الوكالة ردّه أو ترحيله إلى حملة قادمة.`, `${formatAmount(back)} SAR is left for you from “${KHOBAR.name.en}” after settlement. The agency will arrange a refund with you, or carry it over to a coming campaign.`)}</p>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_372px]">
        <Panel title={t('كشف الحساب', 'Statement')} action={<span className="text-small text-muted">{t('الأحدث أولاً', 'Newest first')}</span>} pad={false}>
          <table className="block w-full text-small md:table">
            <caption className="sr-only">{t('حركة تمويلك', 'Your funding movements')}</caption>
            <thead className="hidden text-micro text-muted md:table-header-group"><tr className="[&>th]:py-2 [&>th]:font-semibold"><th scope="col" className="ps-5 text-start">{t('التاريخ', 'Date')}</th><th scope="col" className="text-start">{t('البيان', 'Details')}</th><th scope="col" className={num}>{t('المبلغ', 'Amount')}</th><th scope="col" className={cx('pe-5', num)}>{t('الرصيد', 'Balance')}</th></tr></thead>
            <tbody className="block md:table-row-group">
              {entries.map((e, i) => (
                <tr key={i} className={cx('grid grid-cols-[1fr_auto] gap-x-4 border-t border-line-soft px-4 py-3 transition-colors md:table-row md:px-0', e.doc === no && 'bg-blue-100/60')}>
                  <td className="col-start-1 row-start-2 whitespace-nowrap text-muted max-md:text-micro md:py-3 md:ps-5">{formatDay(e.at, lang)}</td>
                  <th scope="row" className="min-w-0 text-start font-normal md:py-3 md:pe-4">
                    <span className="block font-semibold">{what(e)}</span>
                    <span className="flex flex-wrap items-center gap-x-2 text-muted"><span>{p(e.of.name)}</span>{e.doc && <button type="button" onClick={() => show(e.doc!)} aria-pressed={e.doc === no} className="min-h-6 font-semibold text-blue-700 hover:underline"><span dir="ltr" className="fig">{e.doc}</span></button>}</span>
                  </th>
                  <td className={cx('whitespace-nowrap max-md:text-end md:py-3', num)}><span className={e.amount > 0 ? 'text-ok-fg' : ''}><Signed v={e.amount} /></span></td>
                  <td className={cx('whitespace-nowrap text-muted max-md:text-end max-md:text-micro md:py-3 md:pe-5', num)}><span className="md:hidden">{t('الرصيد ', 'Balance ')}</span><span className="fig text-[15px] max-md:text-micro">{formatAmount(e.balance)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t border-line-soft px-4 py-2.5 text-micro text-muted md:px-5">{t('المبالغ هنا ميزانيات مكافآت، دون العمولة والضريبة. الرصيد يشمل المحجوز للمراجعة.', 'Amounts here are rewards budgets, without fee and VAT. The balance includes what is held for review.')}</p>
        </Panel>
        <Sheet doc={doc} onPick={setNo} />
      </div>
    </>
  );
}
function Signed({ v }: { v: number }) {
  const { t } = useApp();
  return <span className="inline-flex items-baseline gap-1.5"><span className="fig text-[16px]">{v > 0 ? '+' : '−'}{formatAmount(Math.abs(v))}</span><span className="text-[0.78em]">{t('ر.س', 'SAR')}</span></span>;
}

/** The document of one campaign: what its funding was made of, and what is left of it once settled. */
function Sheet({ doc, onPick }: { doc: Doc; onPick: (no: string) => void }) {
  const { t, p, lang } = useApp();
  const demo = useDemoAction();
  const at = docs.indexOf(doc);
  const line = (label: string, value: React.ReactNode, note?: string) => (
    <div className="flex items-baseline justify-between gap-4 border-t border-line-soft py-2.5"><dt>{label}{note && <span className="block text-micro text-muted">{note}</span>}</dt><dd className="shrink-0 text-end">{value}</dd></div>
  );
  const { budget, spent, settledAt } = doc.of;
  const example = t('مثال، لم تُعتمد نسبة', 'Example, no rate has been approved');
  return (
    <section id="invoice" aria-label={t(`مستند ${doc.no}`, `Document ${doc.no}`)} className="scroll-mt-28 rounded-card bg-surface ring-1 ring-line xl:sticky xl:top-[calc(var(--bar)+24px)]">
      <div className="flex gap-1 border-b border-line p-1.5" role="group" aria-label={t('المستندات', 'Documents')}>
        {docs.map((d) => <button key={d.no} type="button" aria-pressed={d === doc} onClick={() => onPick(d.no)} className={cx('min-h-11 flex-1 rounded-[8px] text-small transition-colors md:min-h-9', d === doc ? 'bg-ink text-surface' : 'text-muted hover:bg-line-soft hover:text-ink')}><span dir="ltr" className="fig">{d.no}</span></button>)}
      </div>
      <div key={doc.no} className="animate-fade p-4 text-small md:p-5">
        <div className="flex items-start gap-3.5 pb-4">
          <CampaignStill c={doc.of} className="h-[72px] w-[42px]" />
          <div className="min-w-0 flex-1"><p className="text-micro text-muted">{t('مستند تمويل', 'Funding record')} <span dir="ltr" className="fig">{doc.no}</span></p><h2 className="d-4 mt-0.5">{p(doc.of.name)}</h2><div className="mt-1.5 flex flex-wrap gap-1.5"><Badge tone="ok">{t('مدفوع', 'Paid')}</Badge><Tag className="h-6 text-muted">{t('محاكاة', 'Simulated')}</Tag></div></div>
        </div>
        <dl>
          {line(t('حدّدت الوكالة الشروط', 'Terms set by the agency'), formatDay(doc.approved, lang, true))}
          {line(t('ورد التمويل', 'Funding received'), formatDay(doc.at, lang, true))}
          {line(t('ميزانية المكافآت', 'Rewards budget'), <Money v={budget} className="text-[17px]" />)}
          {line(t('عمولة الوكالة 10%', 'Agency fee 10%'), <Money v={fee(budget)} className="text-[17px]" />, example)}
          {line(t('ضريبة القيمة المضافة 15% على العمولة', 'VAT 15%, on the fee'), <Money v={vat(budget)} className="text-[17px]" />, example)}
          <div className="flex items-baseline justify-between gap-4 border-t-2 border-ink py-2.5 font-semibold"><dt>{t('الإجمالي', 'Total')}</dt><dd className="shrink-0 text-end"><Money v={budget + fee(budget) + vat(budget)} className="text-[19px]" /></dd></div>
          {settledAt && line(t('بقي لك بعد التسوية', 'Left after settlement'), <Money v={budget - spent} className="text-[17px]" />, formatDay(settledAt, lang, true))}
        </dl>
        <p className="border-t border-line-soft pt-3 text-micro text-muted">{t('هذا المستند ليس فاتورة ضريبية.', 'This is not a tax invoice.')}</p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <Button v="secondary" s="sm" className="max-md:h-11" onClick={() => demo('هذا الزر يفتح نافذة الطباعة لحفظ المستند PDF.', 'This button opens the print window to save the document as a PDF.')}>{t('اطبع أو احفظ PDF', 'Print or save a PDF')}</Button>
          <span dir="ltr" className="text-micro text-muted"><Count v={at + 1} /> / <Count v={docs.length} /></span>
        </div>
      </div>
    </section>
  );
}
