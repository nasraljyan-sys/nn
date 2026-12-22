import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { AuthShell, textLinkClass } from '@/components/auth/auth-shell';

/** Two doors: a brand that wants campaigns, or a clipper who wants to join the network. */
export default async function SignUpChoicePage(props: PageProps) {
  await pageStart(props);
  const t = await getTranslations('auth.signup');
  const doors = [
    { href: '/signup/brand', title: t('brandTitle'), lead: t('brandLead') },
    { href: '/signup/clipper', title: t('clipperTitle'), lead: t('clipperLead') },
  ];
  return (
    <AuthShell
      stageTitle={t('stageTitle')}
      stageLead={t('stageLead')}
      title={t('title')}
      lead={t('lead')}
      footer={
        <p>
          {t('haveAccount')}{' '}
          <Link href="/login" className={textLinkClass}>
            {t('signIn')}
          </Link>
        </p>
      }
    >
      <ul className="flex flex-col gap-4">
        {doors.map((door) => (
          <li key={door.href}>
            <Link
              href={door.href}
              className="flex flex-col gap-1 rounded-card border border-line p-5 transition-colors duration-100 hover:border-blue-300"
            >
              <span className="font-display text-xl leading-[1.3] font-extrabold">{door.title}</span>
              <span className="text-small text-muted">{door.lead}</span>
            </Link>
          </li>
        ))}
      </ul>
    </AuthShell>
  );
}
