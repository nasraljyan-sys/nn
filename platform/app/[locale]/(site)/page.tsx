import { pageStart, type PageProps } from '@/lib/auth/page';
import { siteMetadata } from '@/lib/site-metadata';
import { HomePage } from '@/components/home/home-page';

export const generateMetadata = siteMetadata('home');

export default async function Page(props: PageProps) {
  await pageStart(props);
  return <HomePage />;
}
