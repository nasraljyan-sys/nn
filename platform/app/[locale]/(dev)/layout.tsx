import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { isProduction } from '@/lib/env';
import { ClientTexts } from '@/components/ui/client-texts';

/**
 * Pages for the team — the component gallery and the admin model. They show invented
 * figures and buttons that do nothing, so they do not exist in production.
 */
export default function DevLayout({ children }: { children: ReactNode }) {
  if (isProduction) notFound();
  return <ClientTexts area="dev">{children}</ClientTexts>;
}
