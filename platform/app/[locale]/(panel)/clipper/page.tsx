import { getTranslations } from 'next-intl/server';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { StatusChip, type ChipTone } from '@/components/ui/status-chip';
import { ComingNext } from '@/components/panel/coming-next';
import { PanelShell, Stage } from '@/components/panel/panel-shell';

const tones: Record<string, ChipTone> = { applied: 'wait', approved: 'ok', suspended: 'no', banned: 'no' };

export default async function ClipperHomePage(props: PageProps) {
  await pageStart(props);
  const context = await requireClipper('/clipper');
  const t = await getTranslations('panel');
  const status = context.clipper?.status ?? 'applied';
  return (
    <PanelShell context={context} panel="clipper" current="overview">
      <Stage eyebrow={t('clipper.eyebrow')} title={t('greeting', { name: context.full_name ?? '' })}>
        <div className="flex flex-col gap-2">
          <div>
            <StatusChip tone={tones[status] ?? 'mute'}>{t(`clipper.status.${status}`)}</StatusChip>
          </div>
          <p className="text-body max-w-[60ch] text-blue-on">{t(`clipper.statusLead.${status}`)}</p>
        </div>
      </Stage>
      <ComingNext panel="clipper" />
    </PanelShell>
  );
}
