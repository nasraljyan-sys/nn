import { Link } from '@/lib/i18n/navigation';
import { buttonClass } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';

/** The way back from a page to its list, for `PageHeader`'s `action`. */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className={`${buttonClass('text')} max-sm:-ms-4`}>
      <Icon name="arrow" flip className="size-5 rotate-180" />
      {label}
    </Link>
  );
}
