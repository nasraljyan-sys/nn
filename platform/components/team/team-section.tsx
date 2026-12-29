import type { ReactNode } from 'react';
import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { revokeInviteAction } from '@/lib/auth/actions';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { agencyRoles, brandPermissions, brandRoles } from '@/lib/validation/auth';
import { textLinkClass } from '@/components/auth/auth-shell';
import { ActionButton } from '@/components/ui/action-button';
import { Alert } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { StatusChip } from '@/components/ui/status-chip';
import { InviteForm, type Option } from './invite-form';
import { MemberEditor } from './member-editor';

/** An e-mail address that prefers to break after its «@» when the line is too short for it. */
function Address({ children }: { children: string }) {
  const at = children.lastIndexOf('@') + 1;
  return (
    <bdi dir="ltr">
      {children.slice(0, at)}
      <wbr />
      {children.slice(at)}
    </bdi>
  );
}

/**
 * A team: its members, the invitations still open, and — for those allowed — the forms to
 * invite, change and remove. What is shown here is a courtesy; the database decides what
 * each of these actions may do, whoever calls them.
 *
 * A client's team has the whole width of its page: the members in the main column and the
 * invitation beside them. The agency's stands in a column of its own page, one under another.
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
  children,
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
  /** What follows the members in their column. */
  children?: ReactNode;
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

  const beside = kind === 'brand' && canInvite;

  return (
    // The room it is given decides, not the screen: the agency shows a client's team in a narrower column.
    <div className="@container min-w-0">
      <div className={`grid min-w-0 gap-4 md:gap-5 ${beside ? '@4xl:grid-cols-[minmax(0,1fr)_364px] @4xl:grid-rows-[auto_1fr] @4xl:items-start' : ''}`}>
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
          {members && members.length > 0 ? (
            <ul className="flex flex-col divide-y divide-line-soft border-t border-line-soft">
              {members.map((member) => (
                <li key={member.membership_id} className="flex flex-wrap items-center gap-x-3 gap-y-2.5 py-3 last:pb-0">
                  <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-control bg-blue-100 font-display text-[18px] font-extrabold text-blue-700">
                    {[...member.full_name.trim()][0]}
                  </span>
                  <div className="flex min-w-0 flex-1 basis-40 flex-col">
                    <span className="text-body font-semibold">
                      {member.full_name}
                      {member.user_id === selfId ? <span className="font-normal text-muted"> · {t('you')}</span> : null}
                    </span>
                    <span className="text-label [overflow-wrap:anywhere] text-muted">
                      <Address>{member.email}</Address>
                    </span>
                  </div>
                  <span className="flex flex-wrap gap-1.5 max-md:order-last max-md:w-full md:max-w-[55%] md:justify-end">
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
          ) : null}
          {canInvite || canEdit ? (
            <div className="flex min-w-0 flex-col gap-1 border-t border-line-soft pt-4">
              <h3 className="text-small font-semibold">{t('pendingTitle')}</h3>
              {invitations && invitations.length > 0 ? (
                <ul className="flex flex-col divide-y divide-line-soft">
                  {invitations.map((invitation) => (
                    <li key={invitation.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5 last:pb-0">
                      <div className="flex min-w-0 flex-col">
                        <span className="text-small font-semibold [overflow-wrap:anywhere]">
                          <Address>{invitation.email}</Address>
                        </span>
                        <span className="text-label text-muted">
                          {invitation.roles.map((role) => tr(role)).join(' · ')} · {t('expires', { date: formatDate(invitation.expires_at, locale) })}
                        </span>
                      </div>
                      <ActionButton action={revokeInviteAction} hidden={{ invitation_id: invitation.id }} label={t('revoke')} pending={tc('pending')} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-small text-muted">{t('pendingEmpty')}</p>
              )}
            </div>
          ) : null}
        </Card>

        {canInvite ? (
          <Card title={t('inviteTitle')} lead={t('inviteLead')} className={beside ? '@4xl:row-span-2' : ''}>
            <InviteForm orgId={orgId} roles={inviteRoles.map(roleOption)} permissions={invitePermissions.map(permissionOption)} multipleRoles={kind === 'agency'} />
          </Card>
        ) : null}
        {children}
      </div>
    </div>
  );
}
