import { getTranslations } from 'next-intl/server';
import { Icon } from '@/components/ui/icon';
import type { SectionName } from './sections';

/** Ways to the cards of this long page. On phones the row scrolls inside its own box. */
export async function SectionNav({ sections }: { sections: SectionName[] }) {
  const t = await getTranslations('adminCampaigns.page.nav');
  return (
    <nav aria-label={t('label')} className="min-w-0">
      {/* The padding leaves room for the focus ring, which the scrolling box would cut. */}
      <ul className="-mx-1.5 flex gap-2 overflow-x-auto p-1.5 desk:flex-wrap">
        {sections.map((section) => (
          <li key={section} className="shrink-0">
            {/* A plain anchor: the same page, so the browser itself moves the focus with it. */}
            <a
              href={`#${section}`}
              className="text-small inline-flex min-h-11 items-center gap-1.5 rounded-control border border-line bg-surface px-3 font-semibold whitespace-nowrap hover:border-blue-300"
            >
              {t(section)}
              <Icon name="chevron" className="size-4 text-muted" />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
