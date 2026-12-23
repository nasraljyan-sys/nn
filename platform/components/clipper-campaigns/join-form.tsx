'use client';

import { useActionState, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useAnswer, useFirstError } from '@/components/campaigns/use-answer';
import { Alert } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { Check } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { joinCampaignAction } from '@/lib/campaigns/actions';
import { DoneNote } from './done-note';

/**
 * Joining a campaign, and accepting a later version of its instructions: the same command.
 * The version sent is the one this page showed. When a newer one was published meanwhile, the
 * database refuses, so nobody accepts a text they were not shown (BR-8.2).
 *
 * Success takes the card away, so the page goes on drawing this with `offer` null and what
 * was done is said here.
 */
export function JoinForm({ campaignId, version, offer, joined }: { campaignId: string; version: number; offer: 'join' | 'accept_new_version' | null; joined: boolean }) {
  const t = useTranslations('clipperCampaigns.page.join');
  const [done, setDone] = useState<{ offer: 'join' | 'accept_new_version'; version: number } | null>(null);
  const [state, action] = useActionState<Awaited<ReturnType<typeof joinCampaignAction>>, FormData>(async (previous, form) => {
    const answer = await joinCampaignAction(previous, form);
    if (answer?.ok && offer) setDone({ offer, version });
    return answer;
  }, null);
  const { formError, fieldError, valueOf } = useAnswer(state, ['accept_terms']);
  const form = useFirstError(state);

  if (offer === null) {
    return done && joined ? <DoneNote>{t(done.offer === 'join' ? 'done' : 'newDone', { version: done.version })}</DoneNote> : null;
  }
  const later = offer === 'accept_new_version';
  // A refused form comes back empty from the browser; the box keeps its tick.
  const ticked = valueOf('accept_terms') !== '';
  return (
    <section id="join" className="scroll-mt-24">
      <Card title={t(later ? 'newTitle' : 'title')} lead={t(later ? 'newLead' : 'lead')}>
        <form ref={form} action={action} noValidate className="flex flex-col gap-4">
          {formError ? <Alert tone="no">{formError}</Alert> : null}
          <input type="hidden" name="campaign_id" value={campaignId} />
          <input type="hidden" name="terms_version" value={version} />
          <Check
            key={String(ticked)}
            name="accept_terms"
            value="1"
            required
            defaultChecked={ticked}
            label={t(later ? 'newAccept' : 'accept', { version })}
            error={fieldError('accept_terms')}
          />
          <div>
            <SubmitButton pendingLabel={t(later ? 'newPending' : 'pending')}>{t(later ? 'newSubmit' : 'submit')}</SubmitButton>
          </div>
        </form>
      </Card>
    </section>
  );
}
