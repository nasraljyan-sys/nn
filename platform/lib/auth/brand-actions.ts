'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { getLocale } from 'next-intl/server';
import { redirect } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { sessionCookieOptions } from '@/lib/supabase/cookies';
import { brandCookie } from './brand-choice';
import { getSessionContext } from './context';

/** Shows another of the person's own organisations, from its overview: the open page may not exist there. */
export async function chooseBrandAction(form: FormData): Promise<void> {
  const wanted = form.get('org_id');
  const brand = (await getSessionContext())?.brands.find(({ org_id }) => org_id === wanted);
  if (brand) {
    (await cookies()).set(brandCookie, brand.org_id, { ...sessionCookieOptions, maxAge: 60 * 60 * 24 * 180 });
    revalidatePath('/[locale]/(panel)', 'layout');
  }
  redirect({ href: '/brand', locale: (await getLocale()) as Locale });
}
