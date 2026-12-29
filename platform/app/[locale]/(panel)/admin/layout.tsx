import type { ReactNode } from 'react';
import { ClientTexts } from '@/components/ui/client-texts';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <ClientTexts area="admin">{children}</ClientTexts>;
}
