import { useMemo, useState, type ReactNode } from 'react';
import ar from '@platform/lib/i18n/messages/ar/site.json';
import en from '@platform/lib/i18n/messages/en/site.json';
import { BRAND, useApp } from '@/app/state';
import { duhaTop } from '@/data/demo';
import { formatAmount } from '@/data/rules';
import { MIN_WITHDRAWAL } from '@/pages/clipper/store';
import { Icon, Mark } from '@/ui/icons';
import { buttonClass, cx, Segmented } from '@/ui/kit';
import { poster } from '@/video/player';
import { solve } from './Hero';
import { ContactButton, JoinButton } from './Requests';

type Group = 'b' | 'c' | 'g';
/** The approved draft answers, read from the platform's own text files. */
export function Faq() {
  const { t, lang } = useApp();
  const [g, setG] = useState<Group>('b');
  const [open, setOpen] = useState<string | null>('b1');
  const link = 'font-semibold text-blue-700 underline underline-offset-4';
  // Three draft answers speak of things still to be announced. This preview already shows them, so it answers for itself.
  const here: Record<string, ReactNode> = {
    c6: t(`تصير المكافأة متاحة للسحب بعد مدة انتظار مكتوبة في شروط الحملة. أقل مبلغ للسحب في هذه المعاينة ${formatAmount(MIN_WITHDRAWAL)} ر.س، ويراجع الفريق كل طلب قبل صرفه.`, `A reward can be withdrawn after a waiting period written in the campaign terms. The least you can withdraw in this preview is ${formatAmount(MIN_WITHDRAWAL)} SAR, and the team reviews each request before it is paid.`),
    g2: t('في هذه المعاينة: تيك توك وإنستغرام ويوتيوب. ومنصات كل حملة مكتوبة في شروطها، وتُعتمد القائمة النهائية قبل الإطلاق.', 'In this preview: TikTok, Instagram and YouTube. Each campaign names its own platforms in its terms, and the final list is settled before launch.'),
    g3: <>{t('اكتب لنا من ', 'Write to us through ')}<ContactButton className={link} />{t('. يصل طلبك للفريق ونرد عليك بالبريد.', '. Your message reaches the team and we reply by email.')}</>,
  };
  const items = Object.entries((lang === 'ar' ? ar : en).faq.items as Record<string, { q: string; a: string }>).filter(([k]) => k.startsWith(g));
  return (
    <section id="faq" className="bg-surface py-14 lg:py-24" aria-label={t('الأسئلة الشائعة', 'Common questions')}>
      <div className="shell grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16">
        <div className="grid content-start justify-items-start gap-5 lg:sticky lg:top-[calc(var(--bar)+110px)] lg:self-start">
          <h2 data-reveal className="d-1">{t('أسئلة قبل البدء', 'Before you start')}</h2>
          <Segmented value={g} onChange={(v) => { setG(v); setOpen(`${v}1`); }} label={t('الفئة', 'Audience')} options={[{ v: 'b', label: t('للمعلنين', 'Advertisers') }, { v: 'c', label: t('للكليبرز', 'Clippers') }, { v: 'g', label: t('عام', 'General') }]} />
        </div>
        <ul key={g} className="animate-fade border-b border-line">
          {items.map(([k, x]) => {
            const on = open === k;
            return (
              <li key={k} className="border-t border-line">
                <h3><button type="button" aria-expanded={on} aria-controls={`faq-${k}`} onClick={() => setOpen(on ? null : k)} className="flex w-full items-center justify-between gap-5 py-5 text-start font-display text-[20px] leading-snug font-extrabold hover:text-blue-700 md:text-[23px]">{x.q.replaceAll('Clip Mode', BRAND[lang])}<Icon name="plus" size={22} strokeWidth={2.2} className={cx('text-blue-600 transition-transform duration-300', on && 'rotate-45')} /></button></h3>
                <div id={`faq-${k}`} inert={!on} className={cx('grid transition-[grid-template-rows] duration-350 ease-out-soft', on ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}><p className="overflow-hidden"><span className="block max-w-[62ch] pb-6 text-muted">{here[k] ?? x.a.replaceAll('Clip Mode', BRAND[lang])}</span></p></div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function Closing() {
  const { t, p, href } = useApp();
  return (
    <>
      <section data-tone="blue" className="on-dark relative overflow-hidden bg-blue-600 text-surface" aria-label={t('ابدأ', 'Start')}>
        <div className="shell relative z-10 grid gap-6 pt-16 lg:pt-24">
          <h2 className="d-hero text-[clamp(min(10.2vw,38px),5.6vw,82px)]! leading-[1.32]! ltr:leading-[1.12]!"><span className="block">{t('ادفع على المشاهدة الموثّقة،', 'Pay for verified views,')}</span> <span className="block">{t('لا على الوعد', 'not for promises')}</span></h2>
          <div className="flex flex-wrap gap-2.5"><a href={href('advertiser', 'new')} className={buttonClass('white', 'lg')}>{t('ابدأ حملتك', 'Start a campaign')}<Icon name="arrow" size={19} /></a><JoinButton /></div>
        </div>
        <div className="shell"><Columns n={4} W={358} H={220} className="mt-12 md:hidden" /><Columns n={7} W={1280} H={430} className="-mt-[2vw] hidden md:block lg:-mt-[170px]" /></div>
      </section>
      <footer data-tone="ink" className="on-dark bg-ink text-blue-on">
        <div className="shell flex flex-wrap items-center gap-x-8 gap-y-4 py-8 text-small">
          <a href={href('home')} className="flex items-center gap-2.5 text-surface"><Mark size={26} /><span className="font-display text-[21px] leading-none font-black">{p(BRAND)}</span></a>
          <nav aria-label={t('روابط التذييل', 'Footer links')} className="flex flex-wrap gap-x-5">{([['advertiser', t('لوحة المعلن', 'Advertiser')], ['clipper', t('لوحة الكليبر', 'Clipper')], ['campaign', t('مثال حملة', 'Sample campaign')]] as const).map(([k, l]) => <a key={k} href={href(k)} className="inline-flex min-h-11 items-center hover:text-surface">{l}</a>)}<ContactButton className="inline-flex min-h-11 items-center hover:text-surface" /></nav>
          <span className="text-micro text-blue-300 md:ms-auto">{t('الشروط والخصوصية ورقم السجل التجاري تُضاف قبل الإطلاق', 'Terms, privacy and the commercial registration number are added before launch')}</span>
        </div>
      </footer>
    </>
  );
}

/** The hero's columns again, drawn on a W by H board and kept in proportion at any width: as tall as their views, never thinner than 9:16. */
function Columns({ n, W, H, className }: { n: number; W: number; H: number; className: string }) {
  const { dir } = useApp();
  const cols = useMemo(() => {
    const row = (n === 7 ? [10, 8, 6, 5, 2, 1, 0] : [6, 4, 1, 0]).map((i) => duhaTop[i]!);
    return solve(row.map((c) => c.views), W, H).map((b, i) => ({ ...b, c: row[i]! }));
  }, [n, W, H]);
  return (
    <div aria-hidden="true" data-reveal="children" className={cx('relative', className)} style={{ aspectRatio: `${W} / ${H}` }}>
      {cols.map((b) => <span key={b.c.id} className="absolute bottom-0 overflow-hidden rounded-t-[8px] bg-blue-700 md:rounded-t-card" style={{ [dir === 'rtl' ? 'right' : 'left']: `${(b.x / W) * 100}%`, width: `${(b.w / W) * 100}%`, height: `${(b.h / H) * 100}%` }}><img src={poster(b.c.media)} alt="" loading="lazy" className="absolute inset-x-0 top-0 aspect-[9/16] w-full object-cover" /></span>)}
    </div>
  );
}
