import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { plannedMetadata } from '@/lib/panel/metadata';
import { PlannedSection } from '@/components/panel/planned-section';

export const generateMetadata = plannedMetadata('clipper');

export default async function ClipperSectionPage(props: PageProps<{ section: string }>) {
  const { params } = await pageStart(props);
  const context = await requireClipper(`/clipper/${params.section}`);
  return <PlannedSection panel="clipper" section={params.section} context={context} />;
}
