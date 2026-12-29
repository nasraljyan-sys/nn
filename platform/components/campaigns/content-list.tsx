import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { removeAssetAction, removeCoverAction, setAssetVisibilityAction } from '@/lib/campaigns/content-actions';
import { coverTypes } from '@/lib/campaigns/cover';
import type { CampaignRow, ClipperContentItem, ContentItem } from '@/lib/campaigns/types';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { httpUrl } from '@/lib/validation/site';
import { ActionButton } from '@/components/ui/action-button';
import { Icon } from '@/components/ui/icon';
import { StatusChip } from '@/components/ui/status-chip';
import { CoverDialog } from './cover-dialog';
import { FileLink } from './file-link';

/**
 * Where an item leads: a stored file to download, or somebody's link. A link opens only when
 * it is a plain web address; anything else is shown as the text it is.
 */
async function ItemTarget({ item, locale }: { item: ClipperContentItem; locale: Locale }) {
  const t = await getTranslations('campaignParts.content');
  if (item.file_id !== null) return <FileLink fileId={item.file_id} title={item.title} mime={item.mime ?? ''} sizeBytes={item.size_bytes ?? 0} locale={locale} />;
  if (item.url === null) return null;
  if (!httpUrl.safeParse(item.url).success) {
    return (
      <p className="text-small py-2 break-all text-muted">
        <bdi dir="ltr">{item.url}</bdi>
      </p>
    );
  }
  return (
    <a href={item.url} target="_blank" rel="noopener noreferrer nofollow" className="text-small group inline-flex min-h-11 max-w-full min-w-0 items-center gap-x-2 font-semibold text-blue-700">
      <Icon name="external" />
      <span className="shrink-0 underline-offset-4 group-hover:underline">{t('open')}</span>
      {/* Cut at its end, so that the site it leads to is always the part that shows. */}
      <span dir="ltr" className="text-label min-w-0 truncate font-normal text-muted">
        {item.url.replace(/^https?:\/\//i, '')}
      </span>
      <span className="sr-only">({t('newTab')})</span>
    </a>
  );
}

async function ItemRow({ item, locale, chip, meta, actions }: { item: ClipperContentItem; locale: Locale; chip?: ReactNode; meta?: ReactNode; actions?: ReactNode }) {
  const t = await getTranslations('campaignParts.content');
  const tk = await getTranslations('campaigns.kind');
  return (
    <li className="flex min-w-0 flex-col gap-3 border-b border-line-soft py-4 first:pt-0 last:border-0 last:pb-0 desk:flex-row desk:items-start desk:justify-between desk:gap-6">
      <div className="flex min-w-0 gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-blue-100 text-blue-700">
          <Icon name={item.file_id !== null ? 'file' : 'link'} />
        </span>
        <div className="flex min-w-0 flex-col">
          <p className="text-body font-semibold [overflow-wrap:anywhere]">{item.title?.trim() ? <bdi>{item.title}</bdi> : <span className="text-muted">{t('untitled')}</span>}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <StatusChip tone="mute">{tk(item.kind)}</StatusChip>
            {chip}
          </div>
          <ItemTarget item={item} locale={locale} />
          {meta}
        </div>
      </div>
      {actions ? <div className="flex flex-wrap items-start gap-2 desk:shrink-0 desk:justify-end">{actions}</div> : null}
    </li>
  );
}

/**
 * A campaign's content for the agency and the client: what it is, how to open it, who added
 * it and when. What `can` offers is decided by the page (lib/campaigns/offers.ts); the
 * database decides again.
 */
export async function ContentList({
  items,
  can,
  cover,
  showVisibility,
  locale,
  empty,
}: {
  items: ContentItem[];
  can: { remove: boolean; toggle: boolean };
  /** Which of the pictures is the campaign's cover in public, and whether this person chooses it. */
  cover?: { campaign: Pick<CampaignRow, 'id' | 'cover_file_id' | 'cover_allowed_by'>; set: boolean; remove: boolean };
  /** Says beside each item whether clippers get it. */
  showVisibility: boolean;
  locale: Locale;
  empty: string;
}) {
  if (items.length === 0) return <p className="text-body text-muted">{empty}</p>;
  const t = await getTranslations('campaignParts.content');
  const tv = await getTranslations('campaignParts.cover');
  const ts = await getTranslations('campaigns.side');
  const tc = await getTranslations('common');
  const addedBy = (item: ContentItem) => {
    if (item.added_by_name !== null && item.added_by_side !== null) {
      return t.rich('addedBy', { person: item.added_by_name, side: ts(item.added_by_side), name: (chunks) => <bdi>{chunks}</bdi> });
    }
    return item.added_by_side === null ? item.added_by_name : t('addedBySide', { side: ts(item.added_by_side) });
  };
  return (
    <ul className="flex min-w-0 flex-col">
      {items.map((item) => {
        const by = addedBy(item);
        const shown = cover && item.file_id !== null && item.file_id === cover.campaign.cover_file_id ? cover : null;
        const offered = cover?.set && !shown && item.mime !== null && coverTypes.includes(item.mime) ? cover : null;
        return (
          <ItemRow
            key={item.id}
            item={item}
            locale={locale}
            chip={
              <>
                {showVisibility ? <StatusChip tone={item.visible_to_clippers ? 'ok' : 'wait'}>{t(item.visible_to_clippers ? 'visible' : 'hidden')}</StatusChip> : null}
                {shown ? <StatusChip tone="info">{tv('chip')}</StatusChip> : null}
              </>
            }
            meta={
              <div className="text-label text-muted">
                <p>
                  {by}
                  {by ? ' · ' : null}
                  <time dateTime={item.created_at}>{formatDateTime(item.created_at, locale)}</time>
                </p>
                {shown && shown.campaign.cover_allowed_by !== null ? <p>{tv.rich('by', { person: shown.campaign.cover_allowed_by, name: (chunks) => <bdi>{chunks}</bdi> })}</p> : null}
              </div>
            }
            actions={
              can.toggle || can.remove || offered || shown?.remove ? (
                <>
                  {offered ? <CoverDialog campaignId={offered.campaign.id} assetId={item.id} allowedBy={offered.campaign.cover_allowed_by} /> : null}
                  {shown?.remove ? (
                    <ActionButton action={removeCoverAction} hidden={{ campaign_id: shown.campaign.id }} label={tv('remove')} pending={tv('removing')} confirm={{ question: tv('removeAsk'), yes: tv('removeYes'), no: tv('removeNo') }} />
                  ) : null}
                  {can.toggle ? (
                    <ActionButton
                      action={setAssetVisibilityAction}
                      hidden={{ asset_id: item.id, visible: item.visible_to_clippers ? '0' : '1' }}
                      label={t(item.visible_to_clippers ? 'hide' : 'show')}
                      pending={tc('saving')}
                    />
                  ) : null}
                  {can.remove ? (
                    <ActionButton
                      action={removeAssetAction}
                      hidden={{ asset_id: item.id }}
                      label={t('remove')}
                      pending={t('removing')}
                      variant="danger"
                      confirm={{ question: t('removeAsk'), yes: t('removeYes'), no: t('removeNo') }}
                    />
                  ) : null}
                </>
              ) : null
            }
          />
        );
      })}
    </ul>
  );
}

/** What a clipper who joined may download: the item and the way to it, not who added it. */
export async function ClipperContentList({ items, locale, empty }: { items: ClipperContentItem[]; locale: Locale; empty: string }) {
  if (items.length === 0) return <p className="text-body text-muted">{empty}</p>;
  return (
    <ul className="flex min-w-0 flex-col">
      {items.map((item) => (
        <ItemRow key={item.id} item={item} locale={locale} />
      ))}
    </ul>
  );
}
