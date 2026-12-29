'use client';

import { PageError } from '@/components/ui/page-error';

/** The page failed and the frame around it did not: the header and the footer stay. */
export default function SiteError({ error, retry }: { error: unknown; retry: () => void }) {
  return <PageError error={error} retry={retry} framed />;
}
