import { getLocale, getTranslations } from 'next-intl/server';
import { chooseBrandAction } from '@/lib/auth/brand-actions';
import { shownBrand } from '@/lib/auth/brand-choice';
import type { SessionContext } from '@/lib/auth/context';
import type { Locale } from '@/lib/i18n/routing';
import { LocalText } from '@/components/campaigns/long-text';
import { Icon } from '@/components/ui/icon';

/** For a person in several client organisations: which one is shown, and the way to the others. */
export async function BrandSwitch({ context }: { context: SessionContext }) {
  const t = await getTranslations('results.account');
  const locale = (await getLocale()) as Locale;
  const shown = await shownBrand(context);
  return (
    <form action={chooseBrandAction} className="flex min-w-0 flex-col gap-1 border-b border-line pb-4">
      <p className="text-label px-3 font-semibold text-muted">{t('switch')}</p>
      <ul className="flex min-w-0 flex-col gap-1">
        {context.brands.map((brand) => {
          const current = brand.org_id === shown?.org_id;
          return (
            <li key={brand.org_id}>
              <button
                type="submit"
                name="org_id"
                value={brand.org_id}
                aria-current={current ? 'true' : undefined}
                className="text-small flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-start font-semibold text-muted transition-colors duration-100 hover:bg-line-soft hover:text-ink aria-[current=true]:text-ink"
              >
                <Icon name={current ? 'check' : 'building'} />
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <LocalText ar={brand.name_ar} en={brand.name_en} locale={locale} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </form>
  );
}
