import { getTranslations } from 'next-intl/server';
import { getSessionContext, homePathOf } from '@/lib/auth/context';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { siteMetadata } from '@/lib/site-metadata';
import { createClient } from '@/lib/supabase/server';
import { Alert } from '@/components/ui/alert';
import { TextLink, TileLink } from '@/components/ui/tile';
import { BluePanel, FormLayout, PageBody, PageIntro, PanelSteps, Ticks } from '@/components/site/site-shell';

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
      <PageIntro badge={t('badge')} title={t('title')} lead={t('lead')} />
      <FormLayout
        side={
          <BluePanel>
            <h2 className="font-display text-[clamp(26px,2.8vw,38px)] leading-[1.18] font-bold text-balance">{t('stageTitle')}</h2>
            <p className="max-w-[45ch] text-[16px] leading-[1.75] text-blue-on">{t('stageLead')}</p>
            <h3 className="text-small mt-3 font-bold">{t('stepsTitle')}</h3>
            <PanelSteps items={(['s1', 's2', 's3'] as const).map((key) => t(key))} />
          </BluePanel>
        }
      >
        {!open && !context ? <Alert tone="info">{t('closed')}</Alert> : null}
        <section className="flex flex-col gap-4">
          <h2 className="h-item">{t('needTitle')}</h2>
          <Ticks items={(['n1', 'n2', 'n3', 'n4'] as const).map((key) => t(key))} />
        </section>
        {next ? (
          <div className="flex flex-col sm:flex-row">
            <TileLink href={next.href}>{next.label}</TileLink>
          </div>
        ) : null}
        {!context ? (
          <p className="text-small border-t border-line-soft pt-5 text-muted">
            {t('haveAccount')} <TextLink href="/login?next=/clipper/application">{t('signIn')}</TextLink>
          </p>
        ) : null}
      </FormLayout>
    </PageBody>
  );
}
