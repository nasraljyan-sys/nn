import { pageStart, type PageProps } from '@/lib/auth/page';
import { siteMetadata } from '@/lib/site-metadata';
import { LegalPage } from '@/components/site/legal-page';

export const generateMetadata = siteMetadata('legal.privacy');

export default async function Page(props: PageProps) {
  await pageStart(props);
  return <LegalPage doc="privacy" />;
}
