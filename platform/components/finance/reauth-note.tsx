import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { textLinkClass } from '@/components/auth/auth-shell';

/** Money leaves only after a recent second step (SECURITY-PLAN §3.1): where to take it, before the server refuses. */
export async function ReauthNote({ next, enrolled = true }: { next: string; enrolled?: boolean }) {
  const t = await getTranslations('moneyParts.reauth');
  return (
    <p className="text-small text-muted">
      {t(enrolled ? 'body' : 'setupBody')}{' '}
      <Link href={{ pathname: enrolled ? '/mfa' : '/mfa/setup', query: { next } }} className={textLinkClass}>
        {t(enrolled ? 'link' : 'setup')}
      </Link>
    </p>
  );
}
