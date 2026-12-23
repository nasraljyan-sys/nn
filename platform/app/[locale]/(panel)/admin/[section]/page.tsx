import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { plannedMetadata } from '@/lib/panel/metadata';
import { PlannedSection } from '@/components/panel/planned-section';

export const generateMetadata = plannedMetadata('admin');

export default async function AdminSectionPage(props: PageProps<{ section: string }>) {
  const { params } = await pageStart(props);
  const context = await requireAgency(`/admin/${params.section}`);
  return <PlannedSection panel="admin" section={params.section} context={context} />;
}
