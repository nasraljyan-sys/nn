import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AppProvider, embedded, useApp } from './app/state';
import { Home } from './pages/home/Home';
import { PreviewBar } from './shell/PreviewBar';
import { cx, Skeleton, ToastHost } from './ui/kit';
import { ViewerProvider } from './video/viewer';

const Advertiser = lazy(() => import('./pages/advertiser/Advertiser'));
const Clipper = lazy(() => import('./pages/clipper/Clipper'));
const Admin = lazy(() => import('./pages/admin/Admin'));
const CampaignPage = lazy(() => import('./pages/campaign/CampaignPage'));

export function App() { return <AppProvider><Root /></AppProvider>; }

function Root() {
  const { page, lang, dir } = useApp();
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const phone = device === 'mobile' && !embedded;
  return (
    <div style={{ '--bar': embedded ? '0px' : '44px' } as React.CSSProperties} dir={dir} className={cx('min-h-svh', page === 'home' ? 'bg-surface' : 'bg-paper')}>
      {!embedded && <PreviewBar device={device} setDevice={setDevice} />}
      {phone ? <PhoneFrame /> : (
        <ViewerProvider key={lang}>
          {page === 'home' && <Home />}
          <Suspense fallback={<div className="shell grid gap-4 py-10"><Skeleton className="h-10 w-64" /><Skeleton className="h-64" /></div>}>
            {page === 'advertiser' && <Advertiser />}
            {page === 'clipper' && <Clipper />}
            {page === 'admin' && <Admin />}
            {page === 'campaign' && <CampaignPage />}
          </Suspense>
        </ViewerProvider>
      )}
      <ToastHost />
    </div>
  );
}

/** The same pages in a 390-pixel window, so the phone layout is the real one and not a drawing. */
function PhoneFrame() {
  const { page, sub, lang, motionChoice, t } = useApp();
  const ref = useRef<HTMLIFrameElement>(null);
  const hash = `#${lang === 'en' ? 'en-' : ''}${page}${sub ? `-${sub}` : ''}`;
  const [first] = useState(hash);
  const send = () => ref.current?.contentWindow?.postMessage({ type: 'laqta-motion', motion: motionChoice }, '*');
  useEffect(send);
  const [src, setSrc] = useState(first);
  useEffect(() => { setSrc(hash); }, [hash]);
  return (
    <div className="grid min-h-[calc(100svh-44px)] place-items-center bg-line-soft p-6">
      <div className="rounded-[44px] bg-ink p-2.5 shadow-float"><iframe key={src} ref={ref} onLoad={send} src={`./frame.html${src}`} title={t('عرض الجوال', 'Phone view')} className="block h-[min(800px,calc(100svh-120px))] w-[390px] rounded-[34px] bg-surface" /></div>
    </div>
  );
}
