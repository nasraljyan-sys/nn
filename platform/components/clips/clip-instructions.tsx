import { getTranslations } from 'next-intl/server';
import type { ClipperTerms } from '@/lib/campaigns/types';
import type { Locale } from '@/lib/i18n/routing';
import { Fold } from '@/components/campaigns/fold';
import { VersionBody } from '@/components/campaigns/instructions-view';

/**
 * The instructions a clip was submitted under, closed until asked for. Not `InstructionsView`:
 * that one says of its first version that it is in force now, and the clip's may no longer be.
 */
export async function ClipInstructions({ instructions, locale }: { instructions: ClipperTerms; locale: Locale }) {
  const t = await getTranslations('clipParts.instructions');
  return (
    <Fold summary={t('summary', { version: instructions.version })}>
      <VersionBody version={instructions} locale={locale} />
    </Fold>
  );
}
