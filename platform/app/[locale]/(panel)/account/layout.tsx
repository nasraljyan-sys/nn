import type { ReactNode } from 'react';
import { ClientTexts } from '@/components/ui/client-texts';

export default function AccountLayout({ children }: { children: ReactNode }) {
  return <ClientTexts area="account">{children}</ClientTexts>;
}
