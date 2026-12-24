import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { getSessionContext, homePathOf } from '@/lib/auth/context';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { siteMetadata } from '@/lib/site-metadata';
import { createClient } from '@/lib/supabase/server';
import { Alert } from '@/components/ui/alert';
import { buttonClass } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Stage } from '@/components/ui/stage';
import { textLinkClass } from '@/components/auth/auth-shell';
import { PageBody, PageIntro } from '@/components/site/site-shell';

export const generateMetadata = siteMetadata('joinClipper');

/**
 * How a clipper joins. The application itself is filled in after creating an account
 * (it belongs to a person, and the team answers it inside the dashboard), so this page
 * explains what is needed and sends the visitor to the right next step.
 */
export default async function JoinClipperPage(props: PageProps) {
  await pageStart(props);
  const t = await getTranslations('site.joinClipper');
  const context = await getSessionContext();
  const supabase = await createClient();
  const { data } = await supabase.rpc('signup_options');
  const open = (data as { clipper_signup?: string } | null)?.clipper_signup === 'application';

  let next: { href: string; label: string } | null;
  if (context?.clipper?.status === 'applied') next = { href: '/clipper/application', label: t('continue') };
  else if (context) next = { href: homePathOf(context), label: t('open') };
  else next = open ? { href: '/signup/clipper', label: t('start') } : null;

  return (
    <PageBody>
      <PageIntro title={t('title')} lead={t('lead')} />
      <div className="grid items-start gap-6 desk:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Stage title={t('stageTitle')} titleAs="h2">
          <p className="text-body max-w-[45ch] text-blue-on">{t('stageLead')}</p>
          {next ? (
            <div className="mt-2">
              <Link href={next.href} className={buttonClass('on-stage')}>
                {next.label}
              </Link>
            </div>
          ) : null}
        </Stage>
        <div className="flex flex-col gap-6 rounded-card bg-surface p-[clamp(16px,4vw,32px)] shadow-card">
          {!open && !context ? <Alert tone="info">{t('closed')}</Alert> : null}
          <section className="flex flex-col gap-3">
            <h2 className="t-h3">{t('needTitle')}</h2>
            <ul className="flex flex-col gap-2">
              {(['n1', 'n2', 'n3', 'n4'] as const).map((key) => (
                <li key={key} className="text-body flex items-start gap-3 text-muted">
                  <span className="mt-1 text-blue-700">
                    <Icon name="check" />
                  </span>
                  {t(key)}
                </li>
              ))}
            </ul>
          </section>
          <section className="flex flex-col gap-3 border-t border-line-soft pt-5">
            <h2 className="t-h3">{t('stepsTitle')}</h2>
            <ol className="flex flex-col gap-2">
              {(['s1', 's2', 's3'] as const).map((key, index) => (
                <li key={key} className="text-body flex items-start gap-3 text-muted">
                  <span aria-hidden="true" className="num flex size-7 shrink-0 items-center justify-center rounded-chip bg-blue-100 text-[15px] font-extrabold text-blue-700">
                    {index + 1}
                  </span>
                  {t(key)}
                </li>
              ))}
            </ol>
          </section>
          {!context ? (
            <p className="text-small border-t border-line-soft pt-4 text-muted">
              {t('haveAccount')}{' '}
              <Link href="/login?next=/clipper/application" className={textLinkClass}>
                {t('signIn')}
              </Link>
            </p>
          ) : null}
        </div>
      </div>
    </PageBody>
  );
}
