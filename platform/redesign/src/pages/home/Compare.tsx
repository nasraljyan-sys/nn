import { BRAND, useApp } from '@/app/state';
import { Icon, Mark } from '@/ui/icons';
import { cx } from '@/ui/kit';
import { card, Head, Section } from './base';

/** A managed clip campaign beside the three other ways to get short clips. A table on wide screens, one card per question on phones. */
export function Compare() {
  const { t, p } = useApp();
  const options = [
    { name: p(BRAND), note: t('وكالة تدير الحملة عنك', 'An agency runs it for you') },
    { name: t('أدوات القص الآلي', 'Automatic clipping tools'), note: t('برنامج تستخدمه بنفسك', 'Software you run yourself') },
    { name: t('مونتير مستقل', 'A freelance editor'), note: t('شخص تتعاقد معه', 'One person you hire') },
    { name: t('سوق مفتوح للكليبرز', 'An open clipper marketplace'), note: t('منصة تديرها أنت', 'A platform you manage') },
  ];
  const rows: [string, string, string, string, string][] = [
    [t('من يقصّ', 'Who cuts the clips'), t('كليبرز معتمدون، ولكل منهم رؤيته', 'Approved clippers, each with their own eye'), t('البرنامج، بسرعة', 'The software, quickly'), t('شخص واحد', 'One person'), t('من ينضم من الكليبرز', 'Whoever joins')],
    [t('من ينشر', 'Who posts them'), t('الكليبرز، من حساباتهم الموثّقة', 'The clippers, from their verified accounts'), t('أنت، على حسابك', 'You, on your account'), t('أنت، على حسابك', 'You, on your account'), t('المشاركون، وتتابعهم أنت', 'The people who join, and you follow up')],
    [t('إلى من يصل', 'Who it reaches'), t('جمهور حسابات كثيرة غير حسابك', 'The audiences of many accounts besides yours'), t('متابعوك في الغالب', 'Mostly your own followers'), t('متابعوك في الغالب', 'Mostly your own followers'), t('يعتمد على من يشارك', 'It depends on who joins')],
    [t('المراجعة وحماية العلامة', 'Review and brand safety'), t('شخص يراجع كل مقطع وفق شروطك', 'A person checks every clip against your rules'), t('تراجع أنت ما تنشره', 'You check what you post'), t('تعتمد أنت كل نسخة', 'You approve each version'), t('تقع عليك في الغالب', 'Mostly up to you')],
    [t('كيف تدفع', 'How you pay'), t('على المشاهدات المعتمدة بسعر مكتوب، مع رسوم إدارة', 'For approved views at a written rate, plus a management fee'), t('اشتراك شهري في الغالب', 'Usually a monthly subscription'), t('بالمقطع أو بالساعة', 'By the clip or by the hour'), t('تموّل المكافآت وتتابعها بنفسك', 'You fund and follow the rewards yourself')],
    [t('وقت فريقك', 'Your team’s time'), t('موجز تعتمده، ثم متابعة من لوحتك', 'One brief to approve, then your dashboard'), t('النشر وقراءة النتائج', 'Posting and reading the results'), t('الشرح والنشر والمتابعة', 'Briefing, posting and follow-up'), t('تشغيل يومي', 'Running it day to day')],
  ];
  return (
    <Section id="compare">
      {(h) => (
        <div className="shell">
          <Head id={h} badge={t('المقارنة', 'Compare')} title={t('حملة مقاطع مُدارة، مقارنةً ببقية الخيارات', 'A managed clip campaign beside the other options')} sub={<span className="block text-balance">{t('لكل خيار مكانه: أداة القص سريعة، والمونتير يعرف أسلوبك، والسوق المفتوح يترك الإدارة لك. ما نضيفه نحن هو النشر من حسابات كثيرة، ومراجعة كل مقطع.', 'Each option has its place: a tool is fast, an editor learns your style, and an open marketplace leaves you in charge. What we add is posting from many accounts, and a check on every clip.')}</span>} />

          <div data-reveal className="mt-14 hidden lg:block">
            <table className="-mx-5 w-[calc(100%+40px)] table-fixed border-separate border-spacing-x-5 border-spacing-y-0 text-start">
              <caption className="sr-only">{t('مقارنة بين أربع طرق لنشر مقاطع قصيرة', 'Four ways to get short clips posted, compared')}</caption>
              <colgroup><col className="w-[19%]" /><col className="w-[23%]" /><col /><col /><col /></colgroup>
              <thead>
                <tr>
                  <td />
                  {options.map((o, i) => (
                    <th key={o.name} scope="col" className={cx('relative h-[132px] overflow-hidden rounded-t-stage p-6 text-start align-bottom font-normal', i ? 'bg-paper' : 'bg-ink text-surface')}>
                      {i === 0 && <Glow />}
                      <span className="relative grid gap-1">
                        <span className="h-item flex items-center gap-2.5 text-[21px]! font-bold">{i === 0 && <Mark size={26} />}{o.name}</span>
                        <span className={cx('text-[13px] leading-5', i ? 'text-muted' : 'text-blue-on')}>{o.note}</span>
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(([label, ...cells], r) => {
                  const last = r === rows.length - 1;
                  return (
                    <tr key={label}>
                      <th scope="row" className={cx('py-5.5 text-start align-top text-[16px] leading-[1.65] font-semibold', !last && 'border-b border-line')}>{label}</th>
                      {cells.map((c, i) => i === 0
                        ? <td key={i} className={cx('bg-blue-100 px-6 py-5.5 align-top text-[15px] leading-[1.75] font-semibold', last && 'rounded-b-stage pb-7')}>{c}</td>
                        : <td key={i} className={cx('px-6 py-5.5 align-top text-[15px] leading-[1.75] text-muted', !last && 'border-b border-line')}>{c}</td>)}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ul className="mt-10 grid gap-3 md:grid-cols-2 lg:hidden">
            {rows.map(([label, ...cells]) => (
              <li key={label} data-reveal className={cx(card, 'overflow-hidden')}>
                <h3 className="h-item px-5 pt-5 pb-4">{label}</h3>
                <dl>
                  {cells.map((c, i) => (
                    <div key={i} className={cx(i === 0 ? 'grid gap-0.5 bg-blue-100 px-5 py-3.5' : 'mx-5 grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-baseline gap-x-4 py-3', i > 1 && 'border-t border-line')}>
                      <dt className={cx('flex items-center gap-1.5 text-[13px] leading-5', i === 0 ? 'font-semibold text-blue-700' : 'text-muted')}>{i === 0 && <Icon name="check" size={15} strokeWidth={2.6} />}{options[i]!.name}</dt>
                      <dd className={cx('text-[15px] leading-[1.6]', i === 0 && 'font-semibold')}>{c}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-center text-micro text-muted lg:mt-9">{t('وصف عام لكل نوع من الخيارات، وقد يختلف مقدّم خدمة عن آخر.', 'A general description of each kind of option. One provider may differ from another.')}</p>
        </div>
      )}
    </Section>
  );
}

/** Blue light through slanted slats, at the angle of our mark. */
function Glow() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {([['-9%', 'w-12', 'bg-blue-300 blur-[10px]'], ['11%', 'w-14', 'bg-blue-600 blur-[8px]'], ['35%', 'w-7', 'bg-blue-600/80 blur-[12px]']] as const).map(([at, w, c]) => <span key={at} className={cx('absolute -top-[46%] h-[128%] rotate-[35.5deg] [mask-image:linear-gradient(#000_35%,transparent)]', w, c)} style={{ insetInlineEnd: at }} />)}
    </span>
  );
}
