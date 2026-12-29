import { getTranslations } from 'next-intl/server';
import type { Panel } from '@/lib/auth/context';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { openNoticeAction, readAllNoticesAction } from '@/lib/notices/actions';
import { myNotices, myUnread, type Notice } from '@/lib/notices/data';
import { linkOf } from '@/lib/notices/vocabulary';
import { allSections } from '@/lib/panel/nav';
import { CommandButton } from '@/components/campaigns/command-button';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { LocalText } from '@/components/campaigns/long-text';
import { Pager } from '@/components/campaigns/pager';
import { buttonClass } from '@/components/ui/button';
import { surfaceClass } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { byDay, clock, nearDay, shortDay } from './moments';

/** A person's notifications in one panel, day by day: the same page in each of the three. */
export async function NoticesView({ panel, unread, page, locale }: { panel: Panel; unread: boolean; page: number; locale: Locale }) {
  const t = await getTranslations('notices');
  const [list, counts] = await Promise.all([myNotices(panel, { unread, page }), myUnread()]);
  const waiting = counts[panel] ?? 0;
  const pathname = `/${panel}/notifications`;
  return (
    <div className="flex w-full max-w-[960px] min-w-0 flex-col gap-4">
      <p role="status" className="sr-only">
        {t('stage', { count: waiting, shown: formatCount(waiting) })}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <FilterLinks
          label={t('filter')}
          pathname={pathname}
          param="show"
          current={unread ? 'unread' : undefined}
          options={[
            { value: undefined, label: t('all') },
            { value: 'unread', label: t('unread'), count: waiting || undefined },
          ]}
        />
        {waiting > 0 ? <CommandButton action={readAllNoticesAction} hidden={{ panel }} label={t('readAll')} pending={t('reading')} variant="text" /> : null}
      </div>
      <div className={`${surfaceClass} overflow-hidden`}>
        {list.rows.length > 0 ? (
          byDay(list.rows, (notice) => notice.created_at).map(({ day, at, rows }) => {
            const near = nearDay(at, locale);
            return (
              <section key={day} aria-labelledby={`day-${day}`} className="border-b border-line last:border-0 md:grid md:grid-cols-[132px_minmax(0,1fr)]">
                <h2 id={`day-${day}`} className="text-small flex items-baseline gap-1.5 px-4 pt-3.5 font-semibold max-md:pb-1 md:flex-col md:items-start md:gap-0 md:px-5 md:pt-3">
                  {near ? <span>{near}</span> : null}
                  <span className={near ? 'text-label font-normal text-muted' : ''}>{shortDay(at, locale)}</span>
                </h2>
                <ul className="flex min-w-0 flex-col divide-y divide-line-soft">
                  {rows.map((notice) => (
                    <NoticeRow key={notice.id} notice={notice} panel={panel} locale={locale} />
                  ))}
                </ul>
              </section>
            );
          })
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
      </div>
      <Pager pathname={pathname} query={{ show: unread ? 'unread' : undefined }} page={page} hasPrevious={list.hasPrevious} hasNext={list.hasNext} />
    </div>
  );
}

/** The sign of the section a notification opens, as it stands in the menu. */
const iconOf = (panel: Panel, link: string | null) => {
  const section = link?.split('?')[0]?.split('/')[2];
  return (section && allSections(panel).find((item) => item.key === section)?.icon) || 'bell';
};

/** Pressing one marks it read and goes where it leads; one that is read and leads nowhere is only text. */
async function NoticeRow({ notice, panel, locale }: { notice: Notice; panel: Panel; locale: Locale }) {
  const t = await getTranslations('notices');
  const link = linkOf(notice.link);
  const leads = link !== null;
  const fresh = notice.read_at === null;
  const rowClass = `grid w-full grid-cols-[20px_minmax(0,1fr)_auto] items-start gap-x-3.5 px-4 py-3 text-start md:px-5 ${fresh ? 'bg-blue-100/40' : ''}`;
  const content = (
    <>
      <Icon name={iconOf(panel, link)} className={`mt-0.5 size-5 ${fresh ? 'text-blue-600' : 'text-muted'}`} />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className={`text-body leading-snug [overflow-wrap:anywhere] ${fresh ? 'font-bold' : 'font-medium'}`}>
          <LocalText ar={notice.title_ar} en={notice.title_en} locale={locale} />
        </span>
        {notice.body_ar?.trim() ? (
          <span className="text-small max-w-[70ch] [overflow-wrap:anywhere] text-muted">
            <LocalText ar={notice.body_ar} en={notice.body_en} locale={locale} />
          </span>
        ) : null}
        {fresh && !leads ? <span className="text-label font-semibold text-blue-700">{t('markRead')}</span> : null}
      </span>
      <span className="text-micro flex min-w-14 flex-col-reverse items-end gap-x-3 gap-y-1 pt-0.5 text-muted md:flex-row md:items-center md:justify-end">
        {fresh ? (
          <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700">
            <span aria-hidden="true" className="size-2 rounded-full bg-blue-600" />
            {t('new')}
          </span>
        ) : leads ? (
          <Icon name="chevron" className="size-4 ltr:-rotate-90 rtl:rotate-90" />
        ) : null}
        <time dateTime={notice.created_at} title={formatDateTime(notice.created_at, locale)}>
          <span className="num">{clock(notice.created_at)}</span>
        </time>
      </span>
    </>
  );
  return (
    <li className="min-w-0">
      {leads || fresh ? (
        <form action={openNoticeAction}>
          <input type="hidden" name="panel" value={panel} />
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="notice_id" value={notice.id} />
          <button type="submit" className={`${rowClass} min-h-11 cursor-pointer -outline-offset-4 transition-colors duration-100 hover:bg-paper`}>
            {content}
          </button>
        </form>
      ) : (
        <div className={rowClass}>{content}</div>
      )}
    </li>
  );
}
