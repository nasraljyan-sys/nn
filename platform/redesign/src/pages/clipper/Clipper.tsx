import { useApp } from '@/app/state';
import { PanelShell, type NavGroup } from '@/shell/PanelShell';
import { CampaignsScreen } from './CampaignsScreen';
import { ClipsScreen } from './ClipsScreen';
import { HomeScreen } from './HomeScreen';
import { NoticesScreen } from './NoticesScreen';
import { Sheets } from './parts';
import { ClipperStore, useClipper } from './store';
import { SubmitScreen } from './SubmitScreen';
import { WalletScreen } from './WalletScreen';

export default function Clipper() { return <ClipperStore><Screens /></ClipperStore>; }

function Screens() {
  const { t, sub } = useApp();
  const { unread } = useClipper();
  const groups: NavGroup[] = [
    { items: [
      { sub: '', icon: 'home', label: t('الرئيسية', 'Home') },
      { sub: 'campaigns', icon: 'megaphone', label: t('الحملات', 'Campaigns') },
      { sub: 'clips', icon: 'clip', label: t('مقاطعي', 'My clips') },
      { sub: 'wallet', icon: 'wallet', label: t('المحفظة', 'Wallet') },
      { sub: 'notifications', icon: 'bell', label: t('الإشعارات', 'Notifications'), ...(unread ? { count: unread } : {}) },
    ] },
    { title: t('حسابك', 'Your account'), items: [
      { sub: 'accounts', icon: 'link', label: t('حساباتي', 'My accounts'), later: true },
      { sub: 'learn', icon: 'book', label: t('التعلّم', 'Learning'), later: true },
      { sub: 'support', icon: 'support', label: t('الدعم', 'Support'), later: true },
    ] },
  ];
  return (
    <PanelShell page="clipper" groups={groups} tabs={['', 'campaigns', 'clips', 'wallet']} within={{ submit: { of: 'clips', label: t('تسليم مقطع', 'Submit a clip') } }} who={t('ريان', 'Rayan')} role={t('كليبر معتمد', 'Approved clipper')}>
      {sub === 'campaigns' ? <CampaignsScreen /> : sub === 'clips' ? <ClipsScreen /> : sub === 'wallet' ? <WalletScreen /> : sub === 'submit' ? <SubmitScreen /> : sub === 'notifications' ? <NoticesScreen /> : <HomeScreen />}
      <Sheets />
    </PanelShell>
  );
}
