import { getTranslations } from 'next-intl/server';
import { Card } from './panel-shell';

/**
 * Says plainly what this dashboard does today and what arrives in later modules, so an
 * empty dashboard is never mistaken for a finished one (CLAUDE.md rule 9).
 */
export async function ComingNext({ panel }: { panel: 'admin' | 'brand' | 'clipper' }) {
  const t = await getTranslations('panel');
  return (
    <Card title={t('nextTitle')}>
      <p className="text-body text-muted">{t(`${panel}.next`)}</p>
    </Card>
  );
}
