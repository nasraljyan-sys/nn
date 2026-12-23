import 'server-only';
import { cookies } from 'next/headers';
import type { BrandMembership, SessionContext } from './context';

/**
 * Which client organisation the advertiser dashboard shows, for a person who belongs to
 * several. The cookie only remembers a choice and gives no right: it is looked up among the
 * organisations the database says are theirs, and anything else falls back to the first.
 */
export const brandCookie = 'cm_org';

export async function shownBrand(context: SessionContext): Promise<BrandMembership | undefined> {
  if (context.brands.length < 2) return context.brands[0];
  const chosen = (await cookies()).get(brandCookie)?.value;
  return context.brands.find(({ org_id }) => org_id === chosen) ?? context.brands[0];
}
