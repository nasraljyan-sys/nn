import type { ReactNode } from 'react';
import type { Locale } from '@/lib/i18n/routing';
import type { ClipFigure } from '@/lib/results/narrow';
import { Amount } from '@/components/campaigns/amount';
import { ClipViews } from './figures';

/** In a list of clips: the clip's state, its views once a reading was approved, and to the clipper what they earned. */
export function ClipOutcome({ status, result, locale }: { status: ReactNode; result?: ClipFigure; locale: Locale }) {
  return (
    <div className="flex min-w-0 flex-col items-start gap-2">
      <span className="flex flex-wrap items-center gap-1.5">{status}</span>
      {result?.figure ? <ClipViews figure={result.figure} locale={locale} /> : null}
      {result?.earned ? (
        <span className="text-small">
          <Amount halalas={result.earned} simulated={result.is_simulated} locale={locale} />
        </span>
      ) : null}
    </div>
  );
}
