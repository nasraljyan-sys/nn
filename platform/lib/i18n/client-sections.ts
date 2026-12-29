import type { Messages } from 'next-intl';

/**
 * The texts each part of the platform sends to the browser. A server component reads its texts on
 * the server; only the ones a component reads in the browser have to travel with the page, and
 * sending all of them made every page carry the texts of every other.
 *
 * An entry is a section or a part of one ('panel.error'). When a browser component starts reading
 * another section, add it here: `node scripts/client-messages.mjs` prints what each part needs, and
 * tests/unit/client-messages.test.ts fails when a list is short.
 */
const forms = ['common', 'errors', 'fieldErrors'] as const;
/** What components/ui/page-error.tsx says besides `errors`. */
const failed = ['notFound', 'panel.error'] as const;

export const clientSections = {
  /** The frame around every page, and what stands in place of one that failed. */
  root: ['errors', ...failed],
  auth: [...forms, 'auth.common', 'auth.mfa'],
  site: [...forms, ...failed, 'platforms', 'site'],
  home: [...forms, ...failed, 'platforms', 'site', 'home', 'market'],
  account: [...forms, 'account', 'auth.common'],
  admin: [
    ...forms,
    'platforms',
    'adminCampaignDeal',
    'adminCampaigns.page.manager',
    'adminClients.form',
    'adminFlags.raise',
    'adminLedger.adjust',
    'adminReview.keys',
    'adminSettings.form',
    'adminSettings.reasons',
    'adminViews',
    'adminWithdrawals.refunds',
    'audience.form',
    'auth.common',
    'campaignParts',
    'campaigns',
    'home.fields',
    'learning.form',
    'noticeTexts.form',
    'rewards',
    'support.assign',
    'support.reply',
    'team',
  ],
  brand: [...forms, 'platforms', 'adminClients.form', 'auth.common', 'brandCampaigns.new', 'campaignParts', 'campaigns', 'home.fields', 'results.board', 'support.categories', 'support.form', 'support.reply', 'team'],
  clipper: [
    ...forms,
    'platforms',
    'accounts.mine.add',
    'adminViews.proof',
    'appeals.mine',
    'application',
    'audience.form',
    'campaignParts',
    'campaigns.missing',
    'clipperCampaigns.page',
    'clipperClips.page.fix',
    'clipperClips.submit.form',
    'clipperWithdrawals.method',
    'clipperWithdrawals.request',
    'clips.consent',
    'support.categories',
    'support.form',
    'support.reply',
  ],
  dev: [...forms, 'platforms', 'campaignParts', 'campaigns', 'gallery', 'home.fields'],
} as const satisfies Record<string, readonly string[]>;

export type ClientArea = keyof typeof clientSections;

type Tree = { [key: string]: string | Tree };

/** Only the named parts of the texts, each at the place it had. */
export function pickSections(all: Messages, wanted: readonly string[]): Messages {
  const picked: Tree = {};
  for (const name of wanted) {
    let from: string | Tree | undefined = all as unknown as Tree;
    let to = picked;
    const steps = name.split('.');
    steps.forEach((step, i) => {
      from = typeof from === 'object' ? from[step] : undefined;
      if (from === undefined) throw new Error(`No texts under "${name}"`);
      if (i === steps.length - 1) to[step] = from;
      else to = (to[step] ??= {}) as Tree;
    });
  }
  return picked as unknown as Messages;
}
