import { pageStart, type PageProps } from '@/lib/auth/page';
import { siteMetadata } from '@/lib/site-metadata';
import { HomePage } from '@/components/home/home-page';
import { ClientTexts } from '@/components/ui/client-texts';

export const generateMetadata = siteMetadata('home');

export default async function Page(props: PageProps) {
  await pageStart(props);
  return (
    <ClientTexts area="home">
      <HomePage />
    </ClientTexts>
  );
}
