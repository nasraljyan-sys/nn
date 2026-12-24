import { useApp } from '@/app/state';
import { PanelShell } from '@/shell/PanelShell';
import { Billing } from './Billing';
import { Campaigns } from './Campaigns';
import { Clips } from './Clips';
import { NewCampaign } from './NewCampaign';
import { Overview } from './Overview';
import { Reports } from './Reports';
import { useStore, waiting } from './store';

export default function Advertiser() {
  const { t, sub } = useApp();
  const { opinions } = useStore();
  const left = waiting.filter((x) => !opinions[x.id]).length;
  return (
    <PanelShell page="advertiser" who={t('عبدالعزيز', 'Abdulaziz')} role={t('معلن، قهوة الضحى', 'Advertiser, Duha Coffee')} tabs={['', 'clips', 'campaigns', 'reports']} within={{ new: { of: 'campaigns', label: t('طلب حملة', 'Request a campaign') } }}
      groups={[
        { items: [
          { sub: '', icon: 'home', label: t('نظرة عامة', 'Overview') },
          { sub: 'campaigns', icon: 'megaphone', label: t('الحملات', 'Campaigns') },
          { sub: 'clips', icon: 'clip', label: t('المقاطع', 'Clips'), count: left },
          { sub: 'reports', icon: 'chart', label: t('التقارير', 'Reports') },
          { sub: 'billing', icon: 'receipt', label: t('الفواتير', 'Billing') },
        ] },
        { title: t('الحساب', 'Account'), items: [
          { sub: 'messages', icon: 'message', label: t('الرسائل', 'Messages'), later: true },
          { sub: 'notifications', icon: 'bell', label: t('الإشعارات', 'Notifications'), later: true },
          { sub: 'team', icon: 'users', label: t('الفريق', 'Team'), later: true },
        ] },
      ]}>
      {sub === '' && <Overview />}
      {sub === 'campaigns' && <Campaigns />}
      {sub === 'clips' && <Clips />}
      {sub === 'reports' && <Reports />}
      {sub === 'billing' && <Billing />}
      {sub === 'new' && <NewCampaign />}
    </PanelShell>
  );
}
