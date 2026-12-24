import type { ReactNode } from 'react';
import { ClientTexts } from '@/components/ui/client-texts';

export default function BrandLayout({ children }: { children: ReactNode }) {
  return <ClientTexts area="brand">{children}</ClientTexts>;
}
