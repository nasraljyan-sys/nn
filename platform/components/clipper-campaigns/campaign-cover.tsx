import type { ReactNode } from 'react';

/** The ground a campaign's own facts stand on. A campaign has no picture, and none is made up for it. */
export function CampaignCover({ quiet = false, className = '', children }: { /** Without colour: the campaign is over. */ quiet?: boolean; className?: string; children?: ReactNode }) {
  return <div className={`text-surface ${quiet ? 'bg-ink' : 'bg-blue-600'} ${className}`}>{children}</div>;
}
