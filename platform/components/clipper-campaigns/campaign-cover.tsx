import type { ReactNode } from 'react';

/** The logo's cut, drawn large at four places, in the brand's colours (compare `ClipThumb`). Points of a 320 × 220 box. */
const covers = [
  { base: 'fill-blue-600', cuts: [{ fill: 'fill-blue-700', points: '118,220 182,0 262,0 198,220' }, { fill: 'fill-ink', points: '232,220 296,0 320,0 320,220' }] },
  { base: 'fill-blue-700', cuts: [{ fill: 'fill-blue-600', points: '150,220 214,0 320,0 320,220' }, { fill: 'fill-ink', points: '104,220 168,0 194,0 130,220' }] },
  { base: 'fill-ink', cuts: [{ fill: 'fill-blue-600', points: '96,220 160,0 250,0 186,220' }, { fill: 'fill-blue-700', points: '206,220 270,0 320,0 320,220' }] },
  { base: 'fill-blue-600', cuts: [{ fill: 'fill-ink', points: '196,220 260,0 320,0 320,220' }, { fill: 'fill-blue-700', points: '66,220 130,0 158,0 94,220' }] },
] as const;

function coverOf(seed: string) {
  let sum = 0;
  for (const letter of seed) sum = (sum * 31 + letter.charCodeAt(0)) % 9973;
  return covers[sum % covers.length] ?? covers[0];
}

const over = { base: 'fill-ink', cuts: [{ fill: 'fill-muted/45', points: '118,220 182,0 262,0 198,220' }] } as const;

/**
 * The picture of a campaign, which has none of its own: the logo's cut in the brand's
 * colours. Which one follows from the campaign's id, so it is always the same; nothing is
 * fetched. What stands on it is white, which reads on every colour used here.
 */
export function CampaignCover({ seed, quiet = false, className = '', children }: { seed: string; /** Without colour: the campaign is over. */ quiet?: boolean; className?: string; children?: ReactNode }) {
  const { base, cuts } = quiet ? over : coverOf(seed);
  return (
    <div className={`relative isolate overflow-hidden text-surface ${className}`}>
      <svg aria-hidden="true" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 -z-10 size-full rtl:-scale-x-100">
        <rect width="320" height="220" className={base} />
        {cuts.map((cut) => (
          <polygon key={cut.points} points={cut.points} className={cut.fill} />
        ))}
      </svg>
      {children}
    </div>
  );
}
