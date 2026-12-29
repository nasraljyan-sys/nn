import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { DOTS, Logo, PLAY } from '@/components/ui/logo';
import { LanguageSwitch } from '@/components/ui/language-switch';

/**
 * The frame of every account screen: the brand, the language switch, the form, and the screen's
 * one blue stage with its message beside it (under the form on a phone, where the form comes first).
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
    <div className="flex min-h-[calc(100dvh-var(--bar))] flex-col bg-surface">
      <header className="shell flex h-18 shrink-0 items-center justify-between gap-4 md:h-20">
        <Link href="/" className="flex min-h-11 items-center rounded-control">
          <Logo label={t('brand')} />
        </Link>
        <LanguageSwitch />
      </header>
      <div className="shell grid flex-1 content-start gap-8 pb-6 md:grid-cols-2 md:content-stretch md:gap-10 md:pb-10 lg:gap-16">
        <main id="main" className="mx-auto flex w-full max-w-[460px] flex-col gap-7 py-4 md:justify-center md:py-8">
          <div className="flex flex-col gap-2.5">
            <h1 className="font-display text-[clamp(30px,3.2vw,42px)] leading-[1.18] font-extrabold text-balance">{title}</h1>
            {lead ? <p className="lead">{lead}</p> : null}
          </div>
          {children}
          {footer ? <div className="text-small flex flex-col gap-2 border-t border-line pt-5 text-muted">{footer}</div> : null}
        </main>
        <aside className="flex flex-col justify-between gap-10 overflow-hidden rounded-stage bg-blue-600 text-surface md:order-first md:min-h-[600px]">
          <div className="flex flex-col gap-3 p-[clamp(20px,3.4vw,48px)] md:pb-0">
            <p className="font-display text-[clamp(26px,3.6vw,50px)] leading-[1.16] font-extrabold text-balance">{stageTitle}</p>
            <p className="max-w-[40ch] text-[16px] leading-[1.75] text-pretty text-blue-on md:text-[18px]">{stageLead}</p>
          </div>
          <Sign />
        </aside>
      </div>
    </div>
  );
}

/** The logo itself, large and cut by the edge of the stage. The words above it say everything. */
function Sign() {
  return (
    <svg viewBox="835 40 300 320" aria-hidden="true" className="hidden h-[min(52vh,500px)] self-end fill-surface md:block">
      <path d={DOTS} className="fill-blue-300" />
      <path d={PLAY} />
    </svg>
  );
}

export const textLinkClass = 'font-semibold text-blue-700 underline underline-offset-4';
