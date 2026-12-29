import type { ReactNode } from 'react';
import { ClientTexts } from '@/components/ui/client-texts';

export default function ClipperLayout({ children }: { children: ReactNode }) {
  return <ClientTexts area="clipper">{children}</ClientTexts>;
}
