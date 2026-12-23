import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import { activityDetails, activityHas } from '@/lib/campaigns/narrow';
import { campaignTone, clientTone, clipperTone, fundingTone, participantTone } from '@/lib/campaigns/tones';
import {
  activityKeys,
  applicationStatuses,
  assetKinds,
  campaignStatuses,
  clientStatuses,
  clipperStatuses,
  completionReasons,
  feeTypes,
  fundingMethods,
  fundingStates,
  participantStatuses,
  platforms,
  pricingModels,
  recordStatuses,
  sides,
  timelineKinds,
  vatBases,
} from '@/lib/campaigns/vocabulary';
import { errorCodes, missingWords } from '@/lib/errors';
import { messages } from '@/lib/i18n/messages';
import { clientFields, draftFields, instructionsFields, termsFields } from '@/lib/validation/campaigns';

const languages = ['ar', 'en'] as const;
type Texts = { [key: string]: string | Texts };

const section = (language: (typeof languages)[number], name: keyof (typeof messages)['ar']): Texts => messages[language][name] as Texts;
const group = (language: (typeof languages)[number], name: string): Record<string, string> => section(language, 'campaigns')[name] as Record<string, string>;

function keysOf(value: Texts, prefix = ''): string[] {
  return Object.entries(value).flatMap(([key, child]) => (typeof child === 'string' ? [`${prefix}${key}`] : keysOf(child, `${prefix}${key}.`)));
}
function textsOf(value: Texts): string[] {
  return Object.values(value).flatMap((child) => (typeof child === 'string' ? [child] : textsOf(child)));
}

const arabicLetter = /[\u0621-\u064a]/;

/** Every list of fixed words, under the group of `campaigns` that holds its texts. */
const groups = {
  status: campaignStatuses,
  pricing: pricingModels,
  fee: feeTypes,
  kind: assetKinds,
  participant: participantStatuses,
  clipperStatus: clipperStatuses,
  clientStatus: clientStatuses,
  completion: completionReasons,
  funding: fundingStates,
  record: recordStatuses,
  method: fundingMethods,
  vatBase: vatBases,
  side: sides,
  activity: activityKeys,
  missing: missingWords,
} as const;

const termLabels = [
  'requested_budget',
  'objective',
  'audience_note',
  'category',
  'platforms',
  'pricing_model',
  'rate_per_1000',
  'fixed_reward',
  'rewards_budget',
  'fee_model',
  'fee_amount',
  'min_views',
  'clip_cap',
  'clipper_cap',
  'noCap',
  'starts_at',
  'ends_at',
  'review_reserve_pct',
  'close_submissions_pct',
  'earning_window_days',
  'hold_days',
  'days',
  'client_can_review',
  'audience_rule',
  'yes',
  'no',
  'notSet',
];

const module4Codes = [
  'INVALID_STATE',
  'REASON_REQUIRED',
  'CAMPAIGN_INCOMPLETE',
  'TERMS_INCOMPLETE',
  'CAMPAIGN_ENDED',
  'CAMPAIGN_NOT_FUNDED',
  'CAMPAIGN_NOT_STARTED',
  'CAMPAIGN_CLOSED',
  'TERMS_OUTDATED',
  'CLIPPER_NOT_APPROVED',
  'SETTLE_BLOCKED',
  'FILE_TYPE_NOT_ALLOWED',
  'FILE_TOO_LARGE',
  'TOO_MANY_FILES',
  'UPLOAD_NOT_FOUND',
  'ALREADY_DECIDED',
  'ALREADY_FUNDED',
  'FUNDING_INSUFFICIENT',
  'SIMULATION_ONLY',
  'VAT_BASE_UNSET',
  'IDEMPOTENCY_KEY_REUSED',
  'CAMPAIGN_LOCKED',
  'INVALID_TRANSITION',
  'TERMS_FROZEN',
];

describe('the words of the campaign screens', () => {
  it('has a text in both languages for every value of every list, and no text left over', () => {
    for (const language of languages) {
      for (const [name, list] of Object.entries(groups)) {
        const texts = group(language, name);
        expect(Object.keys(texts).sort(), `${language} campaigns.${name}`).toEqual([...list].sort());
        for (const value of list) expect(texts[value], `${language} campaigns.${name}.${value}`).toBeTruthy();
      }
    }
  });

  it('holds exactly these groups, with identical keys in both languages', () => {
    for (const language of languages) {
      expect(Object.keys(section(language, 'campaigns')).sort(), language).toEqual([...Object.keys(groups), 'terms'].sort());
    }
    expect(keysOf(section('ar', 'campaigns')).sort()).toEqual(keysOf(section('en', 'campaigns')).sort());
  });

  it('labels every term of a campaign', () => {
    for (const language of languages) {
      const texts = group(language, 'terms');
      expect(Object.keys(texts).sort(), language).toEqual([...termLabels].sort());
      for (const label of termLabels) expect(texts[label], `${language} terms.${label}`).toBeTruthy();
    }
  });

  it('is written in the language of its file', () => {
    for (const text of textsOf(section('ar', 'campaigns'))) expect(text, text).toMatch(arabicLetter);
    for (const text of textsOf(section('en', 'campaigns'))) expect(text, text).not.toMatch(arabicLetter);
  });

  it('names the platforms, and the decisions on an application, where they already had a name', () => {
    for (const language of languages) {
      for (const platform of platforms) expect(section(language, 'platforms')[platform], `${language} ${platform}`).toBeTruthy();
      for (const status of applicationStatuses) expect(section(language, 'status')[status], `${language} ${status}`).toBeTruthy();
    }
  });

  it('gives every status its tone', () => {
    expect(Object.keys(campaignTone).sort()).toEqual([...campaignStatuses].sort());
    expect(Object.keys(participantTone).sort()).toEqual([...participantStatuses].sort());
    expect(Object.keys(clipperTone).sort()).toEqual([...clipperStatuses].sort());
    expect(Object.keys(clientTone).sort()).toEqual([...clientStatuses].sort());
    expect(Object.keys(fundingTone).sort()).toEqual([...fundingStates].sort());
  });
});

describe('the activity sentences', () => {
  const name = (chunks: string) => `<bdi>${chunks}</bdi>`;
  const render = (language: (typeof languages)[number], key: (typeof activityKeys)[number], has: string) =>
    createTranslator({ locale: language, messages: messages[language], namespace: 'campaigns.activity' }).markup(key, {
      has,
      subject: 'SUBJECT',
      kind: 'KIND',
      version: 7,
      name,
    });

  it('covers every step the database knows, the unknown one, and the draft opened for a client', () => {
    expect([...activityKeys].sort()).toEqual([...timelineKinds, 'created_on_behalf'].sort());
    expect(timelineKinds).toContain('other');
  });

  it('stands with every detail a step may carry, and without any', () => {
    for (const language of languages) {
      for (const key of activityKeys) {
        for (const has of activityDetails) {
          const text = render(language, key, has);
          expect(text, `${language} ${key} ${has}`).toBeTruthy();
          // Nothing of the pattern is left in what the person reads.
          expect(text, `${language} ${key} ${has}`).not.toMatch(/[{}]|select|plural|<name>/);
        }
      }
    }
  });

  it('shows the details it was given, the name marked as a name', () => {
    for (const language of languages) {
      for (const key of ['content_added', 'content_removed', 'content_shown', 'content_hidden'] as const) {
        expect(render(language, key, 'both'), `${language} ${key}`).toContain('<bdi>SUBJECT</bdi>');
        expect(render(language, key, 'both'), `${language} ${key}`).toContain('KIND');
        expect(render(language, key, 'kind'), `${language} ${key}`).toContain('KIND');
        expect(render(language, key, 'kind'), `${language} ${key}`).not.toContain('SUBJECT');
        expect(render(language, key, 'none'), `${language} ${key}`).not.toMatch(/SUBJECT|KIND/);
      }
      expect(render(language, 'instructions_published', 'version')).toContain('7');
      expect(render(language, 'instructions_published', 'none')).not.toContain('7');
      expect(render(language, 'participant_removed', 'subject')).toContain('<bdi>SUBJECT</bdi>');
      expect(render(language, 'participant_removed', 'none')).not.toContain('SUBJECT');
    }
  });

  it('is told which details a step carries', () => {
    const entry = (subject: string | null, content_kind: 'raw' | null, terms_version: number | null) => ({ subject, content_kind, terms_version });
    expect(activityHas(entry('Episode 12', 'raw', null))).toBe('both');
    expect(activityHas(entry(null, 'raw', null))).toBe('kind');
    expect(activityHas(entry('A clipper', null, null))).toBe('subject');
    expect(activityHas(entry(null, null, 3))).toBe('version');
    expect(activityHas(entry(null, null, null))).toBe('none');
  });

  it('counts days in both languages', () => {
    const days = (language: (typeof languages)[number], count: number) =>
      createTranslator({ locale: language, messages: messages[language], namespace: 'campaigns.terms' })('days', { count });
    expect(days('en', 1)).toBe('1 day');
    expect(days('en', 30)).toBe('30 days');
    expect(days('en', 0)).toBe('0 days');
    for (const count of [0, 1, 2, 3, 10, 11, 30, 90, 100, 365]) {
      const text = days('ar', count);
      expect(text, String(count)).toMatch(arabicLetter);
      expect(text, String(count)).not.toMatch(/[{}#\u0660-\u0669]/);
    }
    expect(days('ar', 3)).toMatch(/^3 /);
    expect(days('ar', 30)).toMatch(/^30 /);
  });
});

describe('the sentences of a refusal', () => {
  it('has a sentence in both languages for every code, the 24 of this module among them', () => {
    for (const code of module4Codes) expect(errorCodes, code).toContain(code);
    expect(module4Codes).toHaveLength(24);
    for (const language of languages) {
      for (const code of errorCodes) expect(section(language, 'errors')[code], `${language} ${code}`).toBeTruthy();
    }
  });

  it('ends the three sentences that introduce a list with a colon', () => {
    for (const language of languages) {
      for (const code of ['CAMPAIGN_INCOMPLETE', 'TERMS_INCOMPLETE', 'SETTLE_BLOCKED']) {
        expect(section(language, 'errors')[code], `${language} ${code}`).toMatch(/:$/);
      }
    }
  });

  it('has a sentence for every field a campaign form may be told is wrong, and a general one', () => {
    // Fields nobody types into: an id the form carries, and boxes that are either ticked or not.
    const silent = ['campaign_id', 'client_can_review', 'disclosure'];
    const typed = [
      'org_id',
      ...draftFields,
      'reason',
      'asset_url',
      'asset_kind',
      'asset_title',
      ...termsFields,
      ...instructionsFields,
      'amount',
      ...clientFields,
      'accept_terms',
    ].filter((name) => !silent.includes(name));
    for (const language of languages) {
      const texts = section(language, 'fieldErrors');
      expect(texts.invalid, `${language} invalid`).toBeTruthy();
      for (const name of typed) expect(texts[name], `${language} ${name}`).toBeTruthy();
    }
  });

  it('speaks plainly: no exclamation marks in what this module wrote', () => {
    for (const language of languages) {
      const written = [
        ...textsOf(section(language, 'campaigns')),
        ...module4Codes.map((code) => section(language, 'errors')[code] as string),
        ...textsOf(section(language, 'fieldErrors')),
        ...textsOf((section(language, 'auth').suspended as Texts) ?? {}),
        ...textsOf((section(language, 'panel').error as Texts) ?? {}),
      ];
      for (const text of written) expect(text, text).not.toMatch(/!/);
    }
  });
});

describe('the texts other screens were promised', () => {
  it('has the organisation variant of the suspended page and the error screen in both languages', () => {
    for (const language of languages) {
      const suspended = section(language, 'auth').suspended as Record<string, string>;
      for (const key of ['stageTitle', 'stageLead', 'title', 'lead', 'orgStageTitle', 'orgTitle', 'orgBody', 'orgOpenAdmin', 'orgOpenClipper']) {
        expect(suspended[key], `${language} auth.suspended.${key}`).toBeTruthy();
      }
      expect(suspended.orgBody, language).toContain('<name>{org}</name>');
      const error = section(language, 'panel').error as Record<string, string>;
      expect(error.title, language).toBeTruthy();
      expect(error.retry, language).toBeTruthy();
    }
  });

  it('has the home page texts the screen slices use', () => {
    for (const language of languages) {
      const panel = section(language, 'panel') as Record<string, { home: Record<string, string> }>;
      for (const key of ['emptyTitle', 'emptyBody', 'emptyAction', 'openCampaigns', 'noPermission']) expect(panel.brand?.home[key], `${language} brand.${key}`).toBeTruthy();
      for (const key of ['emptyTitle', 'emptyBody', 'rejectedTitle', 'rejectedBody', 'viewApplication', 'browseCampaigns']) {
        expect(panel.clipper?.home[key], `${language} clipper.${key}`).toBeTruthy();
      }
      expect(panel.admin?.home.emptyBody, `${language} admin.emptyBody`).toBeTruthy();
    }
  });

  it('opens the seven sections the later slices fill, empty for now or filled since', () => {
    for (const name of ['campaignParts', 'brandCampaigns', 'adminClients', 'adminClippers', 'adminCampaigns', 'adminCampaignDeal', 'clipperCampaigns'] as const) {
      expect(keysOf(section('ar', name)).sort(), name).toEqual(keysOf(section('en', name)).sort());
    }
  });
});
