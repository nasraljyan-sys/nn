import { getTranslations } from 'next-intl/server';
import type { ClipCounts } from '@/lib/clips/types';
import { formatCount } from '@/lib/money';
import { DefinitionList } from '@/components/campaigns/definition-list';

type CountName = Exclude<keyof ClipCounts, 'total'>;

/** How many of a campaign's clips stand where, with the words the lists are filtered by. `items` are those the reader is shown. */
export async function ClipCountsList({ counts, items }: { counts: ClipCounts; items: readonly CountName[] }) {
  const t = await getTranslations('clips.show');
  return (
    <DefinitionList
      columns={2}
      items={items.map((name) => ({ label: t(name === 'awaiting_opinion' ? 'awaiting' : name), value: <span className="num font-bold">{formatCount(counts[name])}</span> }))}
    />
  );
}
