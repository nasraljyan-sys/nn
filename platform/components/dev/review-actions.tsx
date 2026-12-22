import { getTranslations } from 'next-intl/server';
import { SelectField, TextAreaField } from '@/components/ui/field';
import { DemoConfirm } from './demo-pieces';

/**
 * The three decisions of a review row as they will be asked for (BR-3.5): accepting is one
 * confirmation; requesting an edit and rejecting need a reason and a sentence. Here they
 * carry nothing out — the review itself is built in the clip review module.
 */
export async function DemoReviewActions({ id, handle, allowEdit = true }: { id: string; handle: string; allowEdit?: boolean }) {
  const t = await getTranslations('gallery');
  const tc = await getTranslations('common');
  const reasonFields = (
    <>
      <SelectField
        id={`reason-${id}`}
        name="reason"
        label={t('reason')}
        placeholder={t('reasonChoose')}
        options={[
          { value: 'copy', label: t('reason1') },
          { value: 'brief', label: t('reason2') },
          { value: 'account', label: t('reason3') },
        ]}
      />
      <TextAreaField id={`explain-${id}`} name="explain" label={t('explain')} rows={3} />
    </>
  );
  const handleTag = `@${handle}`;
  return (
    <>
      <DemoConfirm
        trigger={t('accept')}
        triggerVariant="primary"
        title={t('dlgTitle')}
        confirm={t('dlgConfirm')}
        cancel={tc('cancel')}
        doneMessage={t('dlgDemo')}
      >
        <p>{t('dlgBody')}</p>
      </DemoConfirm>
      {allowEdit ? (
        <DemoConfirm
          trigger={t('edit')}
          title={t('editTitle', { handle: handleTag })}
          confirm={t('edit')}
          cancel={tc('cancel')}
          doneMessage={t('dlgDemo')}
        >
          <p>{t('editBody')}</p>
          <TextAreaField id={`edit-${id}`} name="explain" label={t('explain')} rows={3} />
        </DemoConfirm>
      ) : null}
      <DemoConfirm
        trigger={t('reject')}
        triggerVariant="danger"
        tone="danger"
        title={t('rejectTitle', { handle: handleTag })}
        confirm={t('reject')}
        cancel={tc('cancel')}
        doneMessage={t('dlgDemo')}
      >
        <p>{t('rejectBody')}</p>
        {reasonFields}
      </DemoConfirm>
    </>
  );
}
