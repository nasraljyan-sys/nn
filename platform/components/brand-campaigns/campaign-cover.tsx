import { Icon } from '@/components/ui/icon';

const sizes = { md: 'h-16 w-9', lg: 'h-[92px] w-13' } as const;

/** Marks a campaign in a list: a plain tile with a sign, whether or not the agency has given it a cover for the public pages. */
export function CampaignCover({ draft = false, size = 'md', onInk = false }: { draft?: boolean; size?: keyof typeof sizes; /** On the dark head it needs an edge of its own. */ onInk?: boolean }) {
  const look = draft
    ? `border border-dashed ${onInk ? 'border-surface/40 text-blue-on' : 'border-muted/50 text-muted'}`
    : onInk ? 'bg-blue-600 text-surface ring-1 ring-surface/30' : 'bg-blue-100 text-blue-700';
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-[8px] ${look} ${sizes[size]}`}>
      <Icon name={draft ? 'plus' : 'megaphone'} className="size-4" />
    </span>
  );
}
