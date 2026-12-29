import { useState } from 'react';
import { useApp } from '@/app/state';
import { clipsAr } from '@/pages/campaign/parts';
import { formatAmount, formatCount, viewsCovered } from '@/data/rules';
import { Icon } from '@/ui/icons';
import { CalculatorDialog } from './Calculator';
import { Head, Section, TileButton, TileLink } from './base';

/** An example rate and an example average, in one place. Neither is a price of ours. */
const RATE = 500;
const PER_CLIP = 50000;
const BUDGETS = [500000, 1000000, 2500000, 5000000];
const riyals = (h: number) => formatAmount(h).replace(/\.00$/, '');

export function Pricing() {
  const { t, href } = useApp();
  const [open, setOpen] = useState(false);
  const includes = [
    t('موجز وشروط مكتوبة تعتمدها قبل الإطلاق', 'A brief and written terms you approve before launch'),
    t('كليبرز راجعنا طلباتهم وحساباتهم', 'Clippers whose accounts we have reviewed'),
    t('نشر على المنصات التي تختارها في الموجز', 'Posting on the platforms you pick in the brief'),
    t('مراجعة بشرية لكل مقطع، والرفض بسبب مكتوب', 'A human review and a written reason per rejection'),
    t('احتساب المشاهدات المعتمدة وحدها', 'Approved views are the only ones counted'),
    t('مصدر كل عدد ووقت قراءته بجانبه', 'The source and reading time beside every count'),
    t('لوحة تتابع فيها المصروف والمحجوز والمتبقي', 'A dashboard showing what is spent, held and left'),
    t('تقرير ختامي، والمتبقي من ميزانية المكافآت لك', 'A closing report, and the unspent budget is yours'),
  ];
  const th = 'pb-3 text-small font-medium text-muted';
  return (
    <Section id="pricing">
      {(h) => (
        <div className="shell">
          <Head id={h} badge={t('الأسعار', 'Pricing')} title={t('السعر تحدده المشاهدات المعتمدة', 'Approved views set the price')}
            sub={<span className="block text-balance">{t('تحدد ميزانية المكافآت، ونتفق على سعر الألف مشاهدة. ولا يُصرف منها شيء على مقطع مرفوض.', 'You set the rewards budget and we agree a rate per 1,000 views. None of it is spent on a rejected clip.')}</span>} />
          <div className="mt-12 grid grid-cols-1 gap-x-16 gap-y-14 lg:mt-[84px] lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:gap-x-[120px] xl:px-8">
            <div data-reveal className="flex flex-col">
              <h3 id="pricing-table" className="h-item">{t('ما الذي تغطيه ميزانيتك', 'What your budget covers')}</h3>
              <p className="mt-2 text-[15px] leading-7 text-muted">{t(`مثال بسعر ${formatAmount(RATE)} ر.س لكل ألف مشاهدة معتمدة، وبمتوسط ${formatCount(PER_CLIP)} مشاهدة للمقطع.`, `An example at SAR ${formatAmount(RATE)} per 1,000 approved views, with an average of ${formatCount(PER_CLIP)} views per clip.`)}</p>
              <table aria-labelledby="pricing-table" className="mt-6 w-full border-collapse text-start lg:flex-1">
                <thead><tr className="border-b border-line align-bottom">
                  <th scope="col" className={`${th} text-start`}>{t('ميزانية المكافآت', 'Rewards budget')}</th>
                  <th scope="col" className={`${th} px-3 text-start`}>{t('مشاهدات تغطيها', 'Views it covers')}</th>
                  <th scope="col" className={`${th} text-end`}>{t('مقاطع تقريباً', 'Clips, roughly')}</th>
                </tr></thead>
                <tbody>
                  {BUDGETS.map((b) => { const views = viewsCovered(b, RATE), n = Math.floor(views / PER_CLIP); return (
                    <tr key={b} className="border-b border-line-soft">
                      <th scope="row" className="py-4 text-start text-[16px] font-normal whitespace-nowrap md:py-5"><span className="inline-flex items-baseline gap-1.5"><span className="fig text-[20px] md:text-[23px]">{riyals(b)}</span><span className="text-[13px] text-muted">{t('ر.س', 'SAR')}</span></span></th>
                      <td className="px-3 py-4 md:py-5"><span className="fig text-[18px] font-bold! text-muted md:text-[20px]">{formatCount(views)}</span></td>
                      <td className="py-4 text-end text-[15px] font-semibold whitespace-nowrap text-blue-700 md:py-5 md:text-[16px]">{t(clipsAr(n), `${formatCount(n)} clips`)}</td>
                    </tr>); })}
                </tbody>
              </table>
              <TileButton wide aria-haspopup="dialog" onClick={() => setOpen(true)} className="mt-8">{t('احسب ميزانيتك', 'Work out your own budget')}</TileButton>
              <p className="mx-auto mt-5 max-w-[68ch] text-center text-small leading-6 text-balance text-muted">{t('هذا مثال حسابي، وليس قائمة أسعار ولا وعداً بعدد مشاهدات. سعر الألف ورسوم الإدارة وضريبة القيمة المضافة تُكتب في عرض حملتك، وتعتمدها قبل الإطلاق.', 'This is worked arithmetic, not a price list and not a promise of views. The rate, the management fee and VAT are written in your campaign’s offer, which you approve before launch.')}</p>
            </div>

            <div data-reveal className="flex flex-col">
              <h3 className="h-item">{t('كل حملة تشمل', 'Every campaign includes')}</h3>
              <p className="mt-2 text-[15px] leading-7 text-muted">{t('لا باقات ولا درجات. هذه البنود في كل حملة، صغرت أو كبرت.', 'No packages and no tiers. Small or large, you get all of this.')}</p>
              <ul className="mt-6 grid flex-1 content-between gap-3.5">
                {includes.map((x) => <li key={x} className="flex items-start gap-3 text-[15px] leading-6 md:text-[16px]"><span className="grid size-6 shrink-0 place-items-center rounded-full text-blue-600 ring-1 ring-blue-300 ring-inset"><Icon name="check" size={14} strokeWidth={2.4} /></span>{x}</li>)}
              </ul>
              <TileLink wide href={href('home', 'booking')} className="mt-8">{t('احجز مكالمة', 'Book a call')}</TileLink>
            </div>
          </div>
          <CalculatorDialog open={open} onClose={() => setOpen(false)} />
        </div>
      )}
    </Section>
  );
}
