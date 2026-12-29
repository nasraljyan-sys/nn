import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ClientTexts } from '@/components/ui/client-texts';

/** Forms and links meant for one person: none of them belongs in a search engine. */
export const metadata: Metadata = { robots: { index: false } };

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <ClientTexts area="auth">{children}</ClientTexts>;
}
