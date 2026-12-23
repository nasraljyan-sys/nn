import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { revokeInviteAction } from '@/lib/auth/actions';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { agencyRoles, brandPermissions, brandRoles } from '@/lib/validation/auth';
import { textLinkClass } from '@/components/auth/auth-shell';
import { Card } from '@/components/panel/panel-shell';
import { ActionButton } from '@/components/ui/action-button';
import { Alert } from '@/components/ui/alert';
import { StatusChip } from '@/components/ui/status-chip';
import { InviteForm, type Option } from './invite-form';
import { MemberEditor } from './member-editor';

/**
 * A team: its members, the invitations still open, and — for those allowed — the forms to
 * invite, change and remove. What is shown here is a courtesy; the database decides what
 * each of these actions may do, whoever calls them.
 */
export async function TeamSection({
  orgId,
  kind,
  selfId,
  canEdit,
  canInvite,
  inviteRoles,
  invitePermissions,
  reauthPath,
  membersEmpty,
}: {
  orgId: string;
  kind: 'agency' | 'brand';
  selfId: string;
  /** May change and remove members. */
  canEdit: boolean;
  canInvite: boolean;
  /** Roles this person may hand out when inviting. */
  inviteRoles: readonly string[];
  /** Brand permissions this person may hand out when inviting. */
  invitePermissions: readonly string[];
  /** Where to prove identity again when the database asks for it (agency team changes). */
  reauthPath?: string;
  /** What to say while nobody has joined yet: a client the agency has just added has no members. */
  membersEmpty?: string;
}) {
  const t = await getTranslations('team');
  const tr = await getTranslations('roles');
  const tp = await getTranslations('permissions');
  const tc = await getTranslations('auth.common');
  const locale = (await getLocale()) as Locale;
  const supabase = await createClient();

  const [{ data: members }, { data: invitations }] = await Promise.all([
    supabase.rpc('team_members', { p_org_id: orgId }),
    supabase
      .from('invitations')
      .select('id, email, roles, expires_at')
      .eq('org_id', orgId)
      .is('accepted_at', null)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false }),
  ]);

  const roleOption = (role: string): Option => ({ value: role, label: tr(role as (typeof agencyRoles)[number]) });
  const permissionOption = (permission: string): Option => ({
    value: permission,
    label: tp(`${permission as (typeof brandPermissions)[number]}.label`),
    hint: tp(`${permission as (typeof brandPermissions)[number]}.hint`),
  });
  const allRoles = (kind === 'agency' ? agencyRoles : brandRoles).map(roleOption);
  const allPermissions = kind === 'brand' ? brandPermissions.map(permissionOption) : [];
  const grantedOf = (permissions: unknown): string[] =>
    Object.entries((permissions ?? {}) as Record<string, unknown>)
      .filter(([, on]) => on === true)
      .map(([key]) => key);

  return (
    <>
      <Card title={t('membersTitle')}>
        {reauthPath ? (
          <p className="text-small text-muted">
            {t('reauthNote')}{' '}
            <Link href={{ pathname: '/mfa', query: { next: reauthPath } }} className={textLinkClass}>
              {t('reauthLink')}
            </Link>
          </p>
        ) : null}
        {membersEmpty && members?.length === 0 ? <Alert tone="info">{membersEmpty}</Alert> : null}
        <ul className="flex flex-col divide-y divide-line-soft">
          {(members ?? []).map((member) => (
            <li key={member.membership_id} className="flex flex-wrap items-start justify-between gap-4 py-4">
              <div className="flex min-w-0 flex-col gap-1">
                <span className="font-semibold">
                  {member.full_name}
                  {member.user_id === selfId ? <span className="text-muted"> · {t('you')}</span> : null}
                </span>
                <span dir="ltr" className="text-small text-start break-all text-muted">
                  {member.email}
                </span>
                <span className="flex flex-wrap gap-2">
                  {member.roles.map((role) => (
                    <StatusChip key={role} tone="info">
                      {tr(role)}
                    </StatusChip>
                  ))}
                  {grantedOf(member.permissions).map((permission) => (
                    <StatusChip key={permission} tone="mute">
                      {tp(`${permission as (typeof brandPermissions)[number]}.label`)}
                    </StatusChip>
                  ))}
                </span>
              </div>
              {canEdit ? (
                <MemberEditor
                  membershipId={member.membership_id}
                  name={member.full_name}
                  roles={allRoles}
                  permissions={allPermissions}
                  currentRoles={member.roles}
                  currentPermissions={grantedOf(member.permissions)}
                  multipleRoles={kind === 'agency'}
                />
              ) : null}
            </li>
          ))}
        </ul>
      </Card>

      {canInvite ? (
        <Card title={t('inviteTitle')}>
          <p className="text-small text-muted">{t('inviteLead')}</p>
          <InviteForm
            orgId={orgId}
            roles={inviteRoles.map(roleOption)}
            permissions={invitePermissions.map(permissionOption)}
            multipleRoles={kind === 'agency'}
          />
        </Card>
      ) : null}

      {canInvite || canEdit ? (
        <Card title={t('pendingTitle')}>
          {invitations && invitations.length > 0 ? (
            <ul className="flex flex-col divide-y divide-line-soft">
              {invitations.map((invitation) => (
                <li key={invitation.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                  <div className="flex min-w-0 flex-col gap-1">
                    <span dir="ltr" className="text-start font-semibold break-all">
                      {invitation.email}
                    </span>
                    <span className="text-small text-muted">
                      {invitation.roles.map((role) => tr(role)).join(' · ')} — {t('expires', { date: formatDate(invitation.expires_at, locale) })}
                    </span>
                  </div>
                  <ActionButton
                    action={revokeInviteAction}
                    hidden={{ invitation_id: invitation.id }}
                    label={t('revoke')}
                    pending={tc('pending')}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <Alert tone="info">{t('pendingEmpty')}</Alert>
          )}
        </Card>
      ) : null}
    </>
  );
}
