import { getTranslations } from 'next-intl/server';
import { reasonOptions } from '@/components/clips/reason-options';
import type { ReasonCode } from '@/lib/clips/types';
import type { Locale } from '@/lib/i18n/routing';
import { escalateFlagAction, resolveFlagAction, reverseClipAction } from '@/lib/rewards/actions';
import type { ClipRewardDetail, Flag } from '@/lib/rewards/narrow';
import { flagOffer } from '@/lib/rewards/offers';
import { flagSeverities } from '@/lib/rewards/vocabulary';
import { Amount } from '@/components/campaigns/amount';
import { DefinitionList } from '@/components/campaigns/definition-list';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { DecisionDialog } from '@/components/clips/decision-dialog';
import { FlagFacts } from '@/components/rewards/flag-facts';
import { SelectField } from '@/components/ui/field';

/** One flag of the clip with what this person may do about it. */
export async function FlagCase({ flag, detail, reasons, locale }: { flag: Flag; detail: ClipRewardDetail; reasons: ReasonCode[]; locale: Locale }) {
  const t = await getTranslations('adminFlags.case');
  const tr = await getTranslations('rewards');
  const offer = flagOffer(flag, detail);
  const { reward } = detail;
  const words = { pending: t('sending'), cancel: t('cancel') };
  return (
    <li className="flex min-w-0 flex-col gap-3 border-b border-line-soft pb-5 last:border-0 last:pb-0">
      <FlagFacts flag={flag} locale={locale} />
      {offer.why ? <p className="text-small text-muted">{t(`why.${offer.why}`)}</p> : null}
      {offer.decide ? (
        <div className="flex flex-wrap gap-2">
          {offer.confirm ? (
            <ReasonDialog {...words} tone="danger" trigger={t('confirm')} title={t('confirmTitle')} body={t('confirmBody')} reasonLabel={t('note')} reasonHint={t('noteHint')} confirm={t('confirm')} action={resolveFlagAction} hidden={{ flag_id: flag.flag_id, outcome: 'confirmed' }} />
          ) : null}
          <ReasonDialog {...words} trigger={t('clear')} title={t('clearTitle')} body={t('clearBody')} reasonLabel={t('note')} reasonHint={t('noteHint')} confirm={t('clear')} action={resolveFlagAction} hidden={{ flag_id: flag.flag_id, outcome: 'cleared' }} />
          <ReasonDialog {...words} triggerVariant="text" trigger={t('severity')} title={t('severityTitle')} reasonLabel={t('note')} reasonHint={t('noteHint')} confirm={t('severitySave')} action={escalateFlagAction} hidden={{ flag_id: flag.flag_id }}>
            <SelectField
              id={`severity-${flag.flag_id}`}
              name="severity"
              label={t('severityLabel')}
              options={flagSeverities.filter((value) => value !== flag.severity).map((value) => ({ value, label: tr(`severity.${value}`) }))}
            />
          </ReasonDialog>
        </div>
      ) : null}
      {offer.reverse ? (
        <div>
          <DecisionDialog
            {...words}
            tone="danger"
            trigger={t('reverse')}
            title={t('reverseTitle')}
            body={
              <>
                <p>{t('reverseBody')}</p>
                <DefinitionList
                  items={(['held', 'released'] as const).map((name) => ({ label: tr(`money.${name}`), value: <Amount halalas={reward[name]} simulated={reward.is_simulated} locale={locale} /> }))}
                />
              </>
            }
            reasons={reasonOptions(reasons, locale)}
            reasonLabel={t('reverseReason')}
            reasonPlaceholder={t('choose')}
            noteLabel={t('reverseNote')}
            noteHint={t('reverseNoteHint')}
            confirm={t('reverse')}
            action={reverseClipAction}
            hidden={{ flag_id: flag.flag_id }}
          />
        </div>
      ) : null}
    </li>
  );
}
