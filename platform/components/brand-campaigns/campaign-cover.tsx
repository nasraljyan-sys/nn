import { TileArt } from '@/components/results/tile-art';
import { Icon } from '@/components/ui/icon';

const sizes = { md: 'h-16 w-9', lg: 'h-[92px] w-13' } as const;

/** Tells one campaign from the next in a list: a tile of the brand's own, always the same for the same campaign. A draft has none yet. */
export function CampaignCover({ id, draft = false, size = 'md', onInk = false }: { id: string; draft?: boolean; size?: keyof typeof sizes; /** On the dark head it needs an edge of its own. */ onInk?: boolean }) {
  if (draft) {
    return (
      <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-[8px] border border-dashed ${onInk ? 'border-surface/40 text-blue-on' : 'border-muted/50 text-muted'} ${sizes[size]}`}>
        <Icon name="plus" className="size-4" />
      </span>
    );
  }
  return (
    <span aria-hidden="true" className={`block shrink-0 overflow-hidden rounded-[8px] ${onInk ? 'ring-1 ring-surface/30' : ''} ${sizes[size]}`}>
      <TileArt seed={id} />
    </span>
  );
}
