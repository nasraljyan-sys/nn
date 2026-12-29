import type { ReactNode } from 'react';
import { ClientTexts } from '@/components/ui/client-texts';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <ClientTexts area="auth">{children}</ClientTexts>;
}
