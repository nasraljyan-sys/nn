import type { ReactNode } from 'react';
import { Link } from '@/lib/i18n/navigation';

/** The head of a part in the narrow column beside the work: its name, a mark for all of it, and the way to the whole. */
export function SideHead({ title, mark, link }: { title: string; mark?: ReactNode; link?: { href: string; label: string } }) {
  return (
    <div className="flex min-h-8 flex-wrap items-center gap-x-2">
      <h2 className="text-small font-bold">{title}</h2>
      {mark}
      {link ? (
        <Link href={link.href} className="text-label ms-auto -my-1.5 inline-flex min-h-11 items-center font-semibold text-blue-700 underline-offset-4 hover:underline lg:min-h-8">
          {link.label}
        </Link>
      ) : null}
    </div>
  );
}
