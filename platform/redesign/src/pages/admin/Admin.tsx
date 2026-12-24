import { lazy, Suspense } from 'react';
import { useApp } from '@/app/state';
import { PanelShell } from '@/shell/PanelShell';
import { Skeleton } from '@/ui/kit';
import { adminNav, adminTabs } from './nav';
import { AdminProvider, useAdmin, usePhone } from './shared';

const Work = lazy(() => import('./Work').then((m) => ({ default: m.Work })));
const Review = lazy(() => import('./Review').then((m) => ({ default: m.Review })));
const Campaigns = lazy(() => import('./Campaigns').then((m) => ({ default: m.Campaigns })));
const Clippers = lazy(() => import('./Clippers').then((m) => ({ default: m.Clippers })));
const Clients = lazy(() => import('./Clients').then((m) => ({ default: m.Clients })));
const Money = lazy(() => import('./Money').then((m) => ({ default: m.Money })));
const Withdrawals = lazy(() => import('./Withdrawals').then((m) => ({ default: m.Withdrawals })));
const Appeals = lazy(() => import('./Appeals').then((m) => ({ default: m.Appeals })));
const Content = lazy(() => import('./Content').then((m) => ({ default: m.Content })));
const System = lazy(() => import('./System').then((m) => ({ default: m.System })));

export default function Admin() {
  return <AdminProvider><Frame /></AdminProvider>;
}

function Frame() {
  const { t, sub } = useApp();
  const { counts } = useAdmin();
  const phone = usePhone();
  return (
    <PanelShell page="admin" dark groups={adminNav(t, counts, phone)} tabs={adminTabs} who={t('عبدالله', 'Abdullah')} role={t('مالك الوكالة', 'Agency owner')}>
      <Suspense fallback={<div className="grid gap-4"><Skeleton className="h-9 w-56" /><Skeleton className="h-14" /><Skeleton className="h-[420px]" /></div>}>
        <Screen sub={sub} />
      </Suspense>
    </PanelShell>
  );
}
function Screen({ sub }: { sub: string }) {
  switch (sub) {
    case 'review': return <Review />;
    case 'campaigns': return <Campaigns />;
    case 'clippers': return <Clippers />;
    case 'clients': return <Clients />;
    case 'ledger': return <Money />;
    case 'withdrawals': return <Withdrawals />;
    case 'appeals': return <Appeals />;
    case 'content': return <Content />;
    case 'settings': return <System view="settings" />;
    case 'audit': return <System view="audit" />;
    default: return <Work />;
  }
}
