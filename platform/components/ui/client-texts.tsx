import type { ReactNode } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { clientSections, pickSections, type ClientArea } from '@/lib/i18n/client-sections';

/** Hands the browser the texts one area needs, in place of any that a wider area handed it. */
export async function ClientTexts({ area, children }: { area: ClientArea; children: ReactNode }) {
  return <NextIntlClientProvider messages={pickSections(await getMessages(), clientSections[area])}>{children}</NextIntlClientProvider>;
}
