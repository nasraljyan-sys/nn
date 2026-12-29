import { useId, type ReactNode } from 'react';
import { BRAND, useApp } from '@/app/state';
import { Icon, Mark } from '@/ui/icons';
import { useDemoAction } from '@/ui/kit';
import { phoneWide, TileLink } from './base';
import { useOpenLists } from './FooterHooks';
import { scrollToY } from './motion';
import { ContactButton, JoinButton } from './Requests';

/** Name and one line, the two ways in, five lists of links, the legal line, and the name again at full width. */
export function Footer() {
  const { t, p, lang, href, motion } = useApp();
  const demo = useDemoAction();
  const open = useOpenLists();
  const link = 'inline-flex min-h-10 items-center text-start text-[15px] leading-snug text-muted transition-colors hover:text-blue-700';
  const to = (sub: string, label: string) => <a href={href('home', sub)} className={link}>{label}</a>;
  const page = (k: 'advertiser' | 'clipper' | 'campaign', label: string) => <a href={href(k)} className={link}>{label}</a>;
  const lists: { title: string; items: ReactNode[] }[] = [
    { title: t('الخدمات', 'Services'), items: [to('process', t('إدارة الحملة كاملة', 'Full campaign management')), to('features', t('القص والنشر', 'Clipping and posting')), to('safety', t('حماية علامتك', 'Brand protection')), to('dashboards', t('تقارير المشاهدات', 'View reports')), to('pricing', t('الأسعار', 'Pricing'))] },
    { title: t('الحملات', 'Campaigns'), items: [to('results', t('نماذج حملات', 'Sample campaigns')), to('audience', t('بودكاست وبرامج', 'Podcasts and shows')), to('audience', t('مطاعم ومقاهٍ', 'Restaurants and cafés')), to('audience', t('رياضة وفعاليات', 'Sport and events')), to('audience', t('سياحة ورحلات', 'Travel and trips')), to('audience', t('تقنية وتطبيقات', 'Tech and apps'))] },
    { title: t('المنصات', 'Platforms'), items: [to('features', t('تيك توك', 'TikTok')), to('features', t('ريلز إنستغرام', 'Instagram Reels')), to('features', t('شورتس يوتيوب', 'YouTube Shorts')), to('clips', t('مقاطع الكليبرز', 'Clips by our clippers'))] },
    { title: t('الشركة', 'Company'), items: [to('about', t('من نحن', 'About')), to('booking', t('احجز مكالمة', 'Book a call')), <ContactButton className={link} />, <JoinButton className={link} />] },
    { title: t('المساعدة', 'Help'), items: [to('faq', t('الأسئلة الشائعة', 'Common questions')), to('guides', t('أدلة البدء', 'Starting guides')), to('compare', t('مقارنة الخيارات', 'Compare the options')), page('advertiser', t('دخول المعلن', 'Advertiser sign-in')), page('clipper', t('دخول الكليبر', 'Clipper sign-in'))] },
  ];
  const list = (items: ReactNode[]) => <ul className="grid">{items.map((x, i) => <li key={i} className="flex">{x}</li>)}</ul>;
  const label = useId();
  const legal = 'inline-flex min-h-11 items-center hover:text-ink';
  return (
    <footer aria-label={t('تذييل الموقع', 'Site footer')} className="relative overflow-hidden bg-linear-to-b from-surface from-55% to-blue-100">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-blue-600 [mask-image:linear-gradient(to_right,transparent_4%,#000_50%,transparent_96%)]" />
      <div className="shell pt-12 md:pt-16">
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-7">
          <div className="max-w-[330px]">
            <a href={href('home')} onClick={(e) => { e.preventDefault(); scrollToY(0, motion); }} className="inline-flex min-h-11 items-center gap-3"><Mark size={42} /><span className="font-display text-[30px] leading-none font-extrabold">{p(BRAND)}</span></a>
            <p className="mt-3 text-[15px] leading-[1.75] text-muted text-pretty">{t('وكالة سعودية تنشر محتواك الطويل مقاطع قصيرة، وتحاسبك على المشاهدات المعتمدة.', 'A Saudi agency that posts your long content as short clips, and counts only approved views.')}</p>
          </div>
          <div className="flex items-center gap-2 max-sm:w-full max-sm:flex-col sm:gap-5">
            <TileLink href={href('home', 'booking')} className={phoneWide}>{t('احجز مكالمة', 'Book a call')}</TileLink>
            <JoinButton className="inline-flex min-h-13 items-center justify-center rounded-[13px] px-3 text-[16px] font-semibold text-blue-700 underline sm:pe-0 decoration-blue-300 decoration-1 underline-offset-[6px] hover:decoration-blue-700 max-sm:w-full" />
          </div>
        </div>

        <nav aria-labelledby={label} className="mt-9 border-t border-line md:mt-12 md:pt-10">
          <h2 id={label} className="pt-6 pb-3 text-[13px] font-semibold text-muted md:sr-only">{t('أقسام الموقع', 'Explore the site')}</h2>
          {open ? (
            <div className="grid grid-cols-3 gap-x-6 gap-y-9 lg:grid-cols-5">
              {lists.map((x) => <div key={x.title}><h3 className="mb-2.5 text-[15px] font-semibold">{x.title}</h3>{list(x.items)}</div>)}
            </div>
          ) : (
            <div className="border-b border-line">
              {lists.map((x) => (
                <details key={x.title} className="group border-t border-line">
                  <summary className="flex min-h-14 list-none items-center gap-2.5 [&::-webkit-details-marker]:hidden">
                    <h3 className="text-[16px] font-semibold">{x.title}</h3>
                    <span aria-hidden="true" className="fig text-[13px] text-muted">{x.items.length}</span>
                    <Icon name="down" size={18} className="ms-auto text-muted transition-transform duration-200 group-open:rotate-180" />
                  </summary>
                  <div className="pb-4">{list(x.items)}</div>
                </details>
              ))}
            </div>
          )}
        </nav>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-1 border-line text-[13px] text-muted md:mt-10 md:border-t md:pt-4">
          <p className="flex flex-wrap gap-x-4 gap-y-1"><span>© 2026 {p(BRAND)}</span><span>{t('رقم السجل التجاري يُضاف قبل الإطلاق', 'The commercial registration number is added before launch')}</span></p>
          <p className="flex gap-6">
            <button type="button" onClick={() => demo('الشروط مسودة تنتظر المراجعة القانونية، ولم تُنقل إلى هذه المعاينة.', 'The terms are a draft awaiting legal review. They were not brought into this preview.')} className={legal}>{t('الشروط', 'Terms')}</button>
            <button type="button" onClick={() => demo('سياسة الخصوصية مسودة تنتظر المراجعة القانونية، ولم تُنقل إلى هذه المعاينة.', 'The privacy policy is a draft awaiting legal review. It was not brought into this preview.')} className={legal}>{t('الخصوصية', 'Privacy')}</button>
          </p>
        </div>
      </div>
      <Wordmark first={BRAND[lang]} second={BRAND[lang === 'ar' ? 'en' : 'ar']} />
    </footer>
  );
}

/** The name in both scripts around our slash, as wide as the page and cut by its bottom edge. */
function Wordmark({ first, second }: { first: string; second: string }) {
  return (
    <div aria-hidden="true" className="shell mt-6 select-none md:mt-4">
      <div className="[container-type:inline-size]">
        <div className="flex h-[13.4cqw] items-start justify-between overflow-hidden font-display text-[16.5cqw] leading-[1.12] font-black">
          <span className="text-blue-300 opacity-70">{first}</span>
          <svg viewBox="0 0 100 140" className="mt-[1.5cqw] h-[15.4cqw] shrink-0 overflow-visible"><path d="M12 124 88 17.600" strokeWidth="24" strokeLinecap="round" className="stroke-blue-600" /></svg>
          <span className="text-blue-300 opacity-70">{second}</span>
        </div>
      </div>
    </div>
  );
}
