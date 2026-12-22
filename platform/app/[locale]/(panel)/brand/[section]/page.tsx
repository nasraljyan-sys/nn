import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { PlannedSection } from '@/components/panel/planned-section';

export default async function BrandSectionPage(props: PageProps<{ section: string }>) {
  const { params } = await pageStart(props);
  const { context } = await requireBrand(`/brand/${params.section}`);
  return <PlannedSection panel="brand" section={params.section} context={context} />;
}
