import type { ReactNode } from 'react';
import { SiteShell } from '@/components/site/site-shell';
import { ClientTexts } from '@/components/ui/client-texts';

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <ClientTexts area="site">
      <SiteShell>{children}</SiteShell>
    </ClientTexts>
  );
}
