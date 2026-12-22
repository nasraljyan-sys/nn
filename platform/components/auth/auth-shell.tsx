import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { Logo } from '@/components/ui/logo';
import { LanguageSwitch } from '@/components/ui/language-switch';

/**
 * The frame of every account screen: the brand, the language switch, the screen's one blue
 * stage carrying its message, and the form beside it (under it on a phone).
 */
export async function AuthShell({
  stageTitle,
  stageLead,
  title,
  lead,
  children,
  footer,
}: {
  stageTitle: string;
  stageLead: string;
  title: string;
  lead?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const t = await getTranslations('common');
  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-6 px-[clamp(16px,4vw,48px)] py-6">
      <header className="flex items-center justify-between gap-4">
        <Link href="/" className="rounded-control">
          <Logo label={t('brand')} />
        </Link>
        <LanguageSwitch />
      </header>
      <div className="grid items-stretch gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <aside className="flex flex-col justify-end gap-3 rounded-stage bg-blue-600 p-[clamp(20px,4vw,40px)] text-surface md:min-h-[520px]">
          <p className="font-display text-[clamp(28px,4vw,44px)] leading-[1.2] font-extrabold">{stageTitle}</p>
          <p className="text-body max-w-[40ch] text-blue-on">{stageLead}</p>
        </aside>
        <main id="main" className="flex flex-col gap-6 rounded-card bg-surface p-[clamp(20px,4vw,40px)] shadow-card">
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-[clamp(26px,3vw,32px)] leading-[1.25] font-extrabold">{title}</h1>
            {lead ? <p className="text-body text-muted">{lead}</p> : null}
          </div>
          {children}
          {footer ? <div className="text-small flex flex-col gap-2 border-t border-line-soft pt-5 text-muted">{footer}</div> : null}
        </main>
      </div>
    </div>
  );
}

export const textLinkClass = 'font-semibold text-blue-700 underline underline-offset-4';
