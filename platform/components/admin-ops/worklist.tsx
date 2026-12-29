import { getTranslations } from 'next-intl/server';
import type { Operations } from '@/lib/administration/narrow';
import { queues as places } from '@/lib/administration/vocabulary';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import { surfaceClass } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { rowActClass } from './row-act';
import { Waited } from './waited';

/** What waits for this person, the longest waiting first: a line for each kind of work, and one quiet line for the kinds with nothing in them. */
export async function Worklist({ queues, locale }: { queues: Operations['queues']; locale: Locale }) {
  const t = await getTranslations('adminHome');
  const waiting = queues.filter((queue) => queue.count > 0).sort((a, b) => (a.since ?? '').localeCompare(b.since ?? ''));
  const clear = queues.filter((queue) => queue.count === 0);
  return (
    <section aria-labelledby="work" className={`${surfaceClass} overflow-hidden`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-line-soft px-4 py-3">
        <h2 id="work" className="t-h4">
          {t('queuesTitle')}
        </h2>
        {waiting.length > 1 ? <p className="text-label text-muted">{t('queuesOrder')}</p> : null}
      </div>
      {waiting.length > 0 ? (
        <ul className="divide-y divide-line-soft">
          {waiting.map((queue) => {
            const { href, icon } = places[queue.queue];
            return (
              <li key={queue.queue}>
                <Link
                  href={href}
                  className="group/row grid min-h-15 grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-x-3 px-4 py-2 transition-colors duration-100 hover:bg-paper focus-visible:-outline-offset-3 md:min-h-13 md:grid-cols-[auto_minmax(0,1fr)_3rem_8.5rem_6.5rem] md:gap-x-4"
                >
                  <Icon name={icon} className="size-5 text-muted" />
                  <span className="flex min-w-0 flex-col">
                    <span className="text-body leading-snug font-semibold">{t(`queues.${queue.queue}`)}</span>
                    {queue.since ? (
                      <span className="text-label text-muted md:hidden">
                        <Waited since={queue.since} locale={locale} sentence />
                      </span>
                    ) : null}
                  </span>
                  <span className="num text-end text-[20px] leading-none font-extrabold">{formatCount(queue.count)}</span>
                  <span className="text-label text-muted max-md:hidden">{queue.since ? <Waited since={queue.since} locale={locale} sentence /> : null}</span>
                  <span className={`${rowActClass} max-md:hidden`}>{t(`act.${queue.queue}`)}</span>
                  <Icon name="arrow" flip className="size-4 text-muted md:hidden" />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-body px-4 py-8 text-center text-muted">{t('nothing')}</p>
      )}
      {clear.length > 0 ? (
        <div className="text-label flex flex-wrap items-center gap-x-4 border-t border-line-soft px-4 py-1.5 text-muted">
          <span id="work-clear">{t('clear')}</span>
          <ul aria-labelledby="work-clear" className="contents">
            {clear.map((queue) => (
              <li key={queue.queue}>
                <Link href={places[queue.queue].href} className="inline-flex min-h-11 items-center underline-offset-4 hover:text-ink hover:underline lg:min-h-8">
                  {t(`queues.${queue.queue}`)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
