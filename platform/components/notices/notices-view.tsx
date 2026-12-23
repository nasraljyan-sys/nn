import { getTranslations } from 'next-intl/server';
import type { Panel } from '@/lib/auth/context';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { openNoticeAction, readAllNoticesAction } from '@/lib/notices/actions';
import { myNotices, myUnread, type Notice } from '@/lib/notices/data';
import { linkOf } from '@/lib/notices/vocabulary';
import { CommandButton } from '@/components/campaigns/command-button';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { LocalText } from '@/components/campaigns/long-text';
import { Pager } from '@/components/campaigns/pager';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { Stage } from '@/components/ui/stage';
import { StatusChip } from '@/components/ui/status-chip';

/** A person's notifications in one panel: the same page in each of the three. */
export async function NoticesView({ panel, unread, page, locale }: { panel: Panel; unread: boolean; page: number; locale: Locale }) {
  const t = await getTranslations('notices');
  const [list, counts] = await Promise.all([myNotices(panel, { unread, page }), myUnread()]);
  const waiting = counts[panel] ?? 0;
  const pathname = `/${panel}/notifications`;
  return (
    <>
      <Stage compact titleAs="h2" title={t('stage', { count: waiting, shown: formatCount(waiting) })}>
        <p className="text-body max-w-[60ch] text-blue-on">{t(waiting > 0 ? 'stageLead' : 'stageClear')}</p>
      </Stage>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <FilterLinks
          label={t('filter')}
          pathname={pathname}
          param="show"
          current={unread ? 'unread' : undefined}
          options={[
            { value: undefined, label: t('all') },
            { value: 'unread', label: t('unread') },
          ]}
        />
        {waiting > 0 ? <CommandButton action={readAllNoticesAction} hidden={{ panel }} label={t('readAll')} pending={t('reading')} variant="secondary" /> : null}
      </div>
      {list.rows.length > 0 ? (
        <Card>
          <ul aria-label={t('title')} className="flex min-w-0 flex-col divide-y divide-line-soft">
            {list.rows.map((notice) => (
              <NoticeRow key={notice.id} notice={notice} panel={panel} locale={locale} />
            ))}
          </ul>
        </Card>
      ) : (
        <EmptyState
          icon="bell"
          title={t(unread ? 'empty.unreadTitle' : 'empty.title')}
          body={t(unread ? 'empty.unreadBody' : 'empty.body')}
          action={
            unread ? (
              <Link href={pathname} className={buttonClass('secondary')}>
                {t('empty.showAll')}
              </Link>
            ) : undefined
          }
        />
      )}
      <Pager pathname={pathname} query={{ show: unread ? 'unread' : undefined }} page={page} hasPrevious={list.hasPrevious} hasNext={list.hasNext} />
    </>
  );
}

/** Pressing one marks it read and goes where it leads; one that is read and leads nowhere is only text. */
async function NoticeRow({ notice, panel, locale }: { notice: Notice; panel: Panel; locale: Locale }) {
  const t = await getTranslations('notices');
  const leads = linkOf(notice.link) !== null;
  const fresh = notice.read_at === null;
  const content = (
    <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
      <span className="flex flex-wrap items-center gap-2">
        <span className={fresh ? 'font-bold' : 'font-semibold'}>
          <LocalText ar={notice.title_ar} en={notice.title_en} locale={locale} />
        </span>
        {fresh ? <StatusChip tone="info">{t('new')}</StatusChip> : null}
      </span>
      {notice.body_ar?.trim() ? (
        <span className="text-small max-w-[70ch] text-muted">
          <LocalText ar={notice.body_ar} en={notice.body_en} locale={locale} />
        </span>
      ) : null}
      <span className="text-label text-muted">{formatDateTime(notice.created_at, locale)}</span>
    </span>
  );
  return (
    <li className="min-w-0 py-1">
      {leads || fresh ? (
        <form action={openNoticeAction}>
          <input type="hidden" name="panel" value={panel} />
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="notice_id" value={notice.id} />
          <button
            type="submit"
            className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-control px-2 py-3 text-start transition-colors duration-100 hover:bg-line-soft"
          >
            {content}
            {leads ? <Icon name="arrow" flip className="size-5 shrink-0 text-blue-700" /> : <span className="text-label shrink-0 font-semibold text-blue-700">{t('markRead')}</span>}
          </button>
        </form>
      ) : (
        <div className="px-2 py-3">{content}</div>
      )}
    </li>
  );
}
