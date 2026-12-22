'use client';

import type { ReactNode } from 'react';
import { Link, usePathname } from '@/lib/i18n/navigation';

/** A link in the site navigation that knows when it is the open page. */
export function SiteNavLink({ href, children }: { href: string; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <Link
      href={href}
      aria-current={pathname === href ? 'page' : undefined}
      className="text-small inline-flex min-h-11 items-center rounded-control px-3 font-semibold text-muted transition-colors duration-100 hover:text-ink aria-[current=page]:bg-blue-100 aria-[current=page]:text-blue-700"
    >
      {children}
    </Link>
  );
}
