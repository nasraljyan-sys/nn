import { useState } from 'react';
import { useApp, type Page } from '@/app/state';
import { Icon } from '@/ui/icons';
import { cx, Dialog } from '@/ui/kit';

/** The strip above the product: moves between the screens under review. Not part of the design. */
export function PreviewBar({ device, setDevice }: { device: 'desktop' | 'mobile'; setDevice: (d: 'desktop' | 'mobile') => void }) {
  const { t, page, lang, setLang, href, go, motion, motionChoice, setMotion } = useApp();
  const [why, setWhy] = useState(false);
  const pages: { id: Page; label: string }[] = [
    { id: 'home', label: t('الرئيسية', 'Homepage') },
    { id: 'advertiser', label: t('لوحة المعلن', 'Advertiser') },
    { id: 'clipper', label: t('لوحة الكليبر', 'Clipper') },
    { id: 'admin', label: t('لوحة الإدارة', 'Admin') },
    { id: 'campaign', label: t('تفاصيل الحملة', 'Campaign') },
  ];
  const chip = 'inline-flex h-8 items-center gap-1.5 rounded-chip px-2.5 text-micro font-semibold transition-colors';
  return (
    <div className="on-dark sticky top-0 z-[60] h-(--bar) border-b border-surface/12 bg-ink text-surface">
      <div className="flex h-full items-center gap-2 px-3 md:px-4">
        <span className="shrink-0 text-micro font-semibold text-blue-300 max-sm:hidden"><span className="hidden xl:inline">{t('معاينة خاصة، ', 'Private preview, ')}</span>{t('بيانات تجريبية', 'demo data')}</span>
        <nav aria-label={t('شاشات المعاينة', 'Preview screens')} className="hidden gap-0.5 md:flex xl:ms-3">
          {pages.map((x) => <a key={x.id} href={href(x.id)} aria-current={page === x.id ? 'page' : undefined} className={cx(chip, page === x.id ? 'bg-surface text-ink' : 'text-blue-on hover:bg-surface/12')}>{x.label}</a>)}
        </nav>
        <label className="relative md:hidden"><span className="sr-only">{t('الشاشة', 'Screen')}</span>
          <select value={page} onChange={(e) => go(e.target.value as Page)} className="h-9 appearance-none rounded-chip bg-surface/12 ps-2.5 pe-8 text-micro font-semibold text-surface [&>option]:text-ink">{pages.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select>
          <Icon name="down" size={14} className="pointer-events-none absolute inset-y-0 end-2.5 my-auto" />
        </label>
        <div className="ms-auto flex items-center gap-1">
          <button type="button" onClick={() => setWhy(true)} className={cx(chip, 'text-blue-on hover:bg-surface/12')}><span className={cx('size-2 rounded-full', motion === 'full' ? 'bg-focus' : 'bg-blue-300')} />{motion === 'full' ? t('حركة كاملة', 'Full motion') : t('حركة هادئة', 'Calm motion')}</button>
          <div role="group" aria-label={t('حجم العرض', 'Screen size')} className="hidden rounded-chip bg-surface/10 lg:flex">
            {(['desktop', 'mobile'] as const).map((d) => <button key={d} type="button" aria-pressed={device === d} onClick={() => setDevice(d)} className={cx(chip, device === d ? 'bg-surface text-ink' : 'text-blue-on')}><Icon name={d === 'desktop' ? 'desktop' : 'phone'} size={15} />{d === 'desktop' ? t('حاسوب', 'Desktop') : t('جوال', 'Phone')}</button>)}
          </div>
          <button type="button" lang={lang === 'ar' ? 'en' : 'ar'} onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} className={cx(chip, 'bg-surface/10 text-surface hover:bg-surface/20')}><Icon name="globe" size={15} />{lang === 'ar' ? 'English' : 'العربية'}</button>
        </div>
      </div>
      <Dialog open={why} onClose={() => setWhy(false)} title={t('الحركة: ما الذي تغيّر؟', 'Motion: what changed?')}>
        <div className="grid gap-4 text-ink">
          <p>{t('قاعدة التصميم التي اعتمدتها سابقاً تمنع التمرير الناعم والحركة المتكررة. طلبك الجديد يحتاجهما، فخالفتُ القاعدة في الصفحة الرئيسية فقط، في ثلاثة مواضع:', 'The design rule you approved earlier forbids smooth scrolling and repeating motion. Your new brief needs both, so the homepage, and only the homepage, departs from it in three places:')}</p>
          <ol className="grid gap-2 ps-5 [list-style:decimal]">
            <li>{t('التمرير ناعم على الحاسوب.', 'Scrolling is smoothed on desktop.')}</li>
            <li>{t('قصة «رحلة الحلقة» تتقدم مع التمرير.', 'The “journey of an episode” story moves with the scroll.')}</li>
            <li>{t('المقطع الظاهر يعمل وحده بلا صوت ويتكرر.', 'The clip in view plays by itself, muted, and repeats.')}</li>
          </ol>
          <p className="text-small text-muted">{t('اختر «هادئة» لترى الصفحة كما تكون لو بقيت القاعدة القديمة. ومن يفعّل «تقليل الحركة» في جهازه يراها هادئة دائماً.', 'Choose “Calm” to see the page with the old rule kept. Anyone whose device asks for reduced motion always gets the calm version.')}</p>
          <div role="group" className="grid grid-cols-2 gap-2">
            {(['full', 'calm'] as const).map((m) => <button key={m} type="button" data-autofocus={motionChoice === m ? '' : undefined} aria-pressed={motionChoice === m} onClick={() => { setMotion(m); setWhy(false); }} className={cx('min-h-12 rounded-control font-semibold ring-inset transition-colors', motionChoice === m ? 'bg-blue-600 text-surface' : 'ring-1 ring-line hover:bg-line-soft')}>{m === 'full' ? t('حركة كاملة', 'Full motion') : t('حركة هادئة', 'Calm motion')}</button>)}
          </div>
        </div>
      </Dialog>
    </div>
  );
}
