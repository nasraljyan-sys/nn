import { pageStart, type PageProps } from '@/lib/auth/page';
import { clipsWithPreviews } from '@/lib/site/clip-previews';
import { someCampaigns } from '@/lib/site/campaigns';
import { fieldClips } from '@/lib/site/demo-campaigns';
import { postedOriginal } from '@/lib/site/posted-clips';
import { siteMetadata } from '@/lib/site-metadata';
import { HomePage } from '@/components/home/home-page';
import { ClientTexts } from '@/components/ui/client-texts';

export const generateMetadata = siteMetadata('home');

export default async function Page(props: PageProps) {
  const { locale } = await pageStart(props);
  const [clips, { campaigns, count }, fields] = await Promise.all([clipsWithPreviews(locale), someCampaigns(locale), fieldClips(locale)]);
  return (
    <ClientTexts area="home">
      <HomePage clips={clips} original={postedOriginal(locale)} campaigns={campaigns} count={count} fields={fields} />
    </ClientTexts>
  );
}
