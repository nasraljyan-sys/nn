import { useState } from 'react';
import { useApp } from '@/app/state';
import { clip } from '@/data/demo';
import { ScreenHead } from '@/shell/PanelShell';
import { Icon } from '@/ui/icons';
import { Button, cx, Empty, Money, Segmented } from '@/ui/kit';
import { Poster } from '@/video/viewer';
import { addDays, arrival, notices, TODAY, useClipper, type Notice } from './store';
import { Txt, useDay } from './parts';

export function NoticesScreen() {
  const { t } = useApp();
  const day = useDay();
  const { read, markRead, unread } = useClipper();
  const [show, setShow] = useState<'all' | 'unread'>('all');
  const list = notices.filter((n) => show === 'all' || !read.has(n.id));
  const days = [...new Set(list.map((n) => n.day))];
  const name = (iso: string) => (iso === TODAY ? t('اليوم', 'Today') : iso === addDays(TODAY, -1) ? t('أمس', 'Yesterday') : day(iso));
  return (
    <div className="mx-auto max-w-[940px]">
      <ScreenHead title={t('الإشعارات', 'Notifications')} />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Segmented label={t('المعروض', 'Show')} value={show} onChange={setShow} options={[{ v: 'all', label: t('كل الإشعارات', 'All') }, { v: 'unread', label: <>{t('غير المقروءة', 'Unread')}<span className="fig">{unread}</span></> }]} />
        <Button v="ghost" icon="check" disabled={!unread} onClick={() => markRead(notices.map((n) => n.id))}>{t('اعتبرها كلها مقروءة', 'Mark all as read')}</Button>
      </div>
      {!list.length ? <div className="rounded-card bg-surface ring-1 ring-line"><Empty icon="bell" title={t('قرأت كل الإشعارات', 'You are up to date')} body={t('الإشعارات السابقة محفوظة في القائمة الكاملة.', 'Earlier notifications are kept in the full list.')} action={<Button v="secondary" onClick={() => setShow('all')}>{t('اعرض الكل', 'Show all')}</Button>} /></div> : (
        <div className="divide-y divide-line overflow-hidden rounded-card bg-surface ring-1 ring-line">
          {days.map((d) => (
            <section key={d} aria-label={name(d)} className="md:grid md:grid-cols-[116px_minmax(0,1fr)]">
              <h2 className="px-4 pt-4 text-small font-semibold text-muted md:px-5 md:pt-5"><Txt>{name(d)}</Txt></h2>
              <ul className="divide-y divide-line-soft">{list.filter((n) => n.day === d).map((n) => <Item key={n.id} n={n} fresh={!read.has(n.id)} />)}</ul>
            </section>
          ))}
        </div>
      )}
      <p role="status" className="sr-only">{unread ? t(`غير المقروءة: ${unread}`, `Unread: ${unread}`) : t('لا جديد', 'Nothing new')}</p>
    </div>
  );
}
function Item({ n, fresh }: { n: Notice; fresh: boolean }) {
  const { t, p, href } = useApp();
  const { markRead, openClip } = useClipper();
  const media = n.media ?? (n.clip ? clip(n.clip).media : undefined);
  const go = () => { markRead([n.id]); if (n.to.clip) openClip(n.to.clip); if (n.to.campaign) arrival.id = n.to.campaign; };
  return (
    <li>
      <a href={href('clipper', n.to.sub)} onClick={go} className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-3 -outline-offset-4 transition-colors hover:bg-paper md:px-5">
        {media ? <span className="relative block aspect-[9/16] w-10 overflow-hidden rounded-[7px] bg-ink"><Poster media={media} /></span> : <span aria-hidden="true" className="grid size-10 place-items-center text-blue-600"><Icon name={n.icon ?? 'bell'} size={26} /></span>}
        <span className="min-w-0">
          <span className={cx('block leading-snug', fresh ? 'font-semibold' : 'text-ink')}><Txt>{p(n.title)}</Txt></span>
          <span className="mt-1 block text-small text-muted"><Txt>{p(n.body)}</Txt></span>
          {n.amount !== undefined && <span className="mt-1 block md:hidden"><Money v={n.amount} className="text-[17px]" /></span>}
        </span>
        <span className="flex items-center gap-5 self-stretch">
          {n.amount !== undefined && <span className="max-md:hidden"><Money v={n.amount} className="text-[19px]" /></span>}
          <span className="flex flex-col items-end justify-between self-stretch py-1 text-micro text-muted"><span className="fig font-bold">{n.time}</span>{fresh ? <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700"><span aria-hidden="true" className="size-2 rounded-full bg-blue-600" />{t('جديد', 'New')}</span> : <Icon name="chevron" size={15} />}</span>
        </span>
      </a>
    </li>
  );
}
