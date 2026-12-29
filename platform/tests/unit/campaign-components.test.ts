import { createElement as h, Fragment, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { CampaignRow, ClipperCampaign, ContentItem, TermsVersion, TimelineEntry } from '@/lib/campaigns/types';
import { timelineEntryOf } from '@/lib/campaigns/narrow';
import { acceptedTypes } from '@/lib/campaigns/vocabulary';
import { messages } from '@/lib/i18n/messages';
import { renderServer } from './server-texts';
import { renderWithTexts } from './with-texts';

vi.mock('next-intl/server', async () => (await import('./server-texts')).serverTexts);
// The application's link and router need the framework; a plain anchor shows where a link points.
vi.mock('@/lib/i18n/navigation', async () => {
  const react = await import('react');
  return {
    Link: ({ children, ...props }: { href: string; children?: ReactNode }) => react.createElement('a', props, children),
    useRouter: () => ({ refresh: () => {} }),
  };
});
vi.mock('@/lib/campaigns/content-actions', () => ({ prepareUploadAction: vi.fn(), attachUploadAction: vi.fn(), addLinkAction: vi.fn(), removeAssetAction: vi.fn(), setAssetVisibilityAction: vi.fn(), setCoverAction: vi.fn(), removeCoverAction: vi.fn() }));
vi.mock('@/lib/campaigns/actions', () => ({ createDraftAction: vi.fn(), updateDraftAction: vi.fn() }));

const { ActivityList } = await import('@/components/campaigns/activity-list');
const { Amount } = await import('@/components/campaigns/amount');
const { ClipperContentList, ContentList } = await import('@/components/campaigns/content-list');
const { ContentUploader } = await import('@/components/campaigns/content-uploader');
const { DoneAlert } = await import('@/components/campaigns/done-alert');
const { DraftForm } = await import('@/components/campaigns/draft-form');
const { FilterLinks } = await import('@/components/campaigns/filter-links');
const { InstructionsView } = await import('@/components/campaigns/instructions-view');
const { LocalText, LongText } = await import('@/components/campaigns/long-text');
const { MissingList } = await import('@/components/campaigns/missing-list');
const { Pager } = await import('@/components/campaigns/pager');
const { PercentBar } = await import('@/components/campaigns/percent-bar');
const { Period } = await import('@/components/campaigns/period');
const { ReasonDialog } = await import('@/components/campaigns/reason-dialog');
const { SectionNav } = await import('@/components/campaigns/section-nav');
const { ClipperTermsList, TermsList } = await import('@/components/campaigns/terms-list');

const en = messages.en;
/** The words of a page, as a reader sees them. */
const words = (html: string) => html.replace(/<[^>]+>/g, '').replaceAll('&#x27;', "'");
const terms = en.campaigns.terms;

const campaign = {
  id: 'c1',
  title_ar: 'title',
  title_en: null,
  objective: null,
  audience_note: null,
  category: null,
  platforms: ['tiktok'],
  requested_budget: 5_000_000,
  pricing_model: 'cpm',
  rate_per_1000: 500,
  fixed_reward: null,
  rewards_budget: 4_000_000,
  fee_model: { type: 'percent_min', percent: 12.5, minimum: 300_000 },
  fee_amount: 555_500,
  min_views: 1_000,
  clip_cap: 75_000,
  clipper_cap: null,
  starts_at: '2026-12-27T21:00:00Z',
  ends_at: '2027-02-28T20:59:59Z',
  earning_window_days: 30,
  hold_days: 7,
  review_reserve_pct: 10,
  close_submissions_pct: 90,
  client_can_review: true,
  audience_rule: null,
} as unknown as CampaignRow;

describe('the terms lists', () => {
  it('show the agency how the budget is run, and the client not', async () => {
    const agency = await renderServer('en', h(TermsList, { campaign, show: 'agency', locale: 'en' }));
    const brand = await renderServer('en', h(TermsList, { campaign, show: 'brand', locale: 'en' }));
    for (const label of [terms.review_reserve_pct, terms.close_submissions_pct]) {
      expect(agency).toContain(label);
      expect(brand).not.toContain(label);
    }
    for (const html of [agency, brand]) {
      expect(html).toContain('40,000.00');
      expect(html).toContain('12.5%');
      expect(html).toContain('3,000.00');
      expect(html).toContain(terms.noCap);
      // The first and the last day, in Riyadh.
      expect(html).toContain('28 Dec 2026');
      expect(html).toContain('28 Feb 2027');
    }
  });

  it('show only the prices the pricing model uses, and nothing before there are terms', async () => {
    const cpm = await renderServer('en', h(TermsList, { campaign, show: 'brand', locale: 'en' }));
    expect(cpm).toContain(terms.rate_per_1000);
    expect(cpm).not.toContain(terms.fixed_reward);
    const fixed = await renderServer('en', h(TermsList, { campaign: { ...campaign, pricing_model: 'fixed', fixed_reward: 2_500 }, show: 'brand', locale: 'en' }));
    expect(fixed).toContain(terms.fixed_reward);
    expect(fixed).not.toContain(terms.rate_per_1000);
    expect(await renderServer('en', h(TermsList, { campaign: { ...campaign, pricing_model: null }, show: 'agency', locale: 'en' }))).toBe('');
  });

  it('never tell a clipper the budget or the fee, even when handed the whole campaign (BR-8.3)', async () => {
    const html = await renderServer('en', h(ClipperTermsList, { campaign: campaign as unknown as ClipperCampaign, locale: 'en' }));
    expect(html).toContain('5.00');
    for (const secret of [terms.rewards_budget, terms.requested_budget, terms.fee_model, terms.fee_amount, terms.review_reserve_pct, terms.close_submissions_pct, '40,000.00', '50,000.00', '5,555.00', '3,000.00', '12.5']) expect(html, secret).not.toContain(secret);
  });
});

const item = (part: Partial<ContentItem>): ContentItem => ({
  id: 'a1',
  kind: 'raw',
  title: 'Episode',
  url: null,
  file_id: null,
  mime: null,
  size_bytes: null,
  visible_to_clippers: true,
  created_at: '2026-12-20T09:30:00Z',
  added_by_name: 'Noura',
  added_by_side: 'brand',
  ...part,
});
const list = (items: ContentItem[], can = { remove: false, toggle: false }, showVisibility = false) => renderServer('en', h(ContentList, { items, can, showVisibility, locale: 'en', empty: 'Nothing yet' }));

describe('the content lists', () => {
  it('open only plain web addresses, away from this page; anything else is text', async () => {
    const good = await list([item({ url: 'https://files.example.com/raw' })]);
    expect(good).toContain('href="https://files.example.com/raw"');
    expect(good).toContain('rel="noopener noreferrer nofollow"');
    expect(good).toContain('target="_blank"');
    for (const url of ['javascript:alert(1)', 'data:text/html,x', 'ftp://example.com/x', '//example.com', 'files.example.com']) {
      const html = await list([item({ url })]);
      expect(html, url).not.toContain('<a ');
      expect(html, url).toContain(url);
    }
  });

  it('offer a file as a download by its id, naming its title, with no referrer', async () => {
    const html = await list([item({ file_id: 'f1', mime: 'application/pdf', size_bytes: 1_258_291 })]);
    expect(html).toContain('href="/api/files/f1?l=en"');
    expect(html).toContain('referrerPolicy="no-referrer"');
    expect(words(html)).toContain(`${en.campaignParts.file.download} Episode`);
    expect(html).toContain('PDF');
    expect(html).toContain('1.2 MB');
    expect(html).not.toMatch(/<(img|video|iframe|embed|object)\b/);
  });

  it('offer only what the page allows, and send the opposite of the present visibility', async () => {
    const texts = en.campaignParts.content;
    const none = await list([item({})]);
    expect(none).not.toContain('<button');
    expect(none).not.toContain(texts.visible);
    const shown = await list([item({})], { remove: true, toggle: true }, true);
    expect(shown).toContain(texts.visible);
    expect(shown).toContain(texts.hide);
    expect(shown).toContain(texts.remove);
    expect(shown).toContain('name="visible" value="0"');
    const hidden = await list([item({ visible_to_clippers: false })], { remove: false, toggle: true }, true);
    expect(hidden).toContain(texts.hidden);
    expect(hidden).toContain('name="visible" value="1"');
    expect(hidden).not.toContain(texts.remove);
  });

  it('tell a clipper what an item is, not who added it', async () => {
    const html = await renderServer('en', h(ClipperContentList, { items: [item({ url: 'https://files.example.com/raw' })], locale: 'en', empty: '' }));
    expect(html).toContain('Episode');
    expect(html).not.toContain('Noura');
    expect(html).not.toContain('<button');
  });

  it('say which picture is the cover and who allowed it, and offer the cover only for a picture', async () => {
    const campaign = { id: 'c1', cover_file_id: 'f1', cover_allowed_by: 'Huda' };
    const picture = (file_id: string) => item({ url: null, file_id, mime: 'image/png', size_bytes: 9 });
    const html = (items: ContentItem[], set: boolean, remove: boolean) => renderServer('en', h(ContentList, { items, can: { remove: false, toggle: false }, cover: { campaign, set, remove }, showVisibility: false, locale: 'en', empty: '' }));
    const chosen = await html([picture('f1')], true, true);
    expect(chosen).toContain('Allowed by: <bdi>Huda</bdi>');
    expect(chosen).toContain('Remove the cover');
    expect(chosen).not.toContain('Make it the cover');
    expect(await html([picture('f2')], true, true)).toContain('Make it the cover');
    for (const other of [item({ url: 'https://files.example.com/raw' }), item({ url: null, file_id: 'f3', mime: 'video/mp4', size_bytes: 9 })]) expect(await html([other], true, true)).not.toContain('Make it the cover');
    // The client sees which one it is, and decides nothing.
    const forClient = await html([picture('f1'), picture('f2')], false, false);
    expect(forClient).toContain('Allowed by');
    expect(forClient).not.toContain('<button');
  });

  it('say so when there is nothing', async () => {
    expect(await list([])).toContain('Nothing yet');
  });
});

const step = (kind: string, part: Partial<TimelineEntry> = {}): TimelineEntry => ({
  at: '2026-12-20T09:30:00Z',
  kind: kind as TimelineEntry['kind'],
  from_status: null,
  to_status: null,
  reason: null,
  actor_name: null,
  actor_side: null,
  on_behalf: null,
  subject: null,
  content_kind: null,
  terms_version: null,
  amount: null,
  simulated: null,
  ...part,
});
const activity = (entry: TimelineEntry) => renderServer('en', h(ActivityList, { entries: [entry], locale: 'en' }));

describe('the activity list', () => {
  it('words the reason of a completion, and quotes any other', async () => {
    const completed = await activity(step('state', { from_status: 'active', to_status: 'completed', reason: 'budget_exhausted' }));
    expect(completed).toContain(en.campaigns.completion.budget_exhausted);
    expect(completed).not.toContain('budget_exhausted');
    expect(completed).not.toContain('<blockquote');
    const returned = await activity(step('state', { from_status: 'in_review', to_status: 'draft', reason: 'manual' }));
    expect(returned).toMatch(/<blockquote.*manual.*<\/blockquote>/);
  });

  it('keeps names apart from the sentence, and never reads them as markup', async () => {
    const html = await activity(step('content_added', { subject: '<b>x</b>', content_kind: 'raw', actor_name: 'Noura', actor_side: 'brand' }));
    expect(html).toContain('<bdi>&lt;b&gt;x&lt;/b&gt;</bdi>');
    expect(html).toContain(en.campaigns.kind.raw);
    expect(html).toContain(en.campaigns.side.brand);
  });

  it('says that simulated money is simulated, and gives a step nobody took to the system', async () => {
    const html = await activity(step('funding_confirmed', { amount: 4_500_000, simulated: true }));
    expect(html).toContain('45,000.00');
    expect(html).toContain(en.common.simulated);
    expect(html).toContain(en.campaigns.side.system);
    expect(await activity(step('funding_confirmed', { amount: 4_500_000, simulated: false }))).not.toContain(en.common.simulated);
  });

  it('has a sentence for a step it does not know', async () => {
    // As it arrives: the loaders pass every row through `timelineEntryOf`.
    const entry = timelineEntryOf({ at: '2026-12-20T09:30:00Z', kind: 'something_new' });
    expect(entry && (await activity(entry))).toContain(en.campaigns.activity.other);
  });
});

describe('long text and instructions', () => {
  it('fall back to the Arabic, marked as such, and show tags as text', () => {
    const both = renderWithTexts('en', h(LongText, { ar: 'AR', en: '<script>x</script>', locale: 'en' }));
    expect(both).toContain('&lt;script&gt;');
    expect(both).not.toContain('lang=');
    const only = renderWithTexts('en', h(LongText, { ar: 'AR', en: '  ', locale: 'en' }));
    expect(only).toContain('lang="ar" dir="rtl"');
    expect(only).toContain('AR');
    expect(renderWithTexts('ar', h(LongText, { ar: 'AR', en: 'EN', locale: 'ar' }))).not.toContain('EN');
  });

  it('show the version in force first whatever the order given, the others newest first, and what was accepted', async () => {
    const version = (n: number): TermsVersion => ({ version: n, body_ar: `body-${n}`, body_en: null, requirements: { hashtags: n === 2 ? ['ad'] : [], disclosure: false }, change_note: null, published_at: '2026-12-20T09:30:00Z' });
    const html = await renderServer('en', h(InstructionsView, { versions: [version(1), version(3), version(2)], current: 3, accepted: 2, locale: 'en' }));
    expect(['body-3', 'body-2', 'body-1'].map((body) => html.indexOf(body))).toEqual(['body-3', 'body-2', 'body-1'].map((body) => html.indexOf(body)).sort((a, b) => a - b));
    expect(html.match(/<details/g)).toHaveLength(2);
    expect(html).toContain('#ad');
    expect(html).toContain('You accepted version 2; a newer version');
    expect(html).not.toContain(en.campaignParts.instructions.disclosureText);
    expect(await renderServer('en', h(InstructionsView, { versions: [], current: null, locale: 'en' }))).toBe('');
  });
});

describe('addresses of lists', () => {
  it('page with the other values kept, the first page without a number, and an anchor of its own', async () => {
    const html = await renderServer('en', h(Pager, { pathname: '/x', query: { status: 'active', page: '2', done: undefined }, page: 2, hasPrevious: true, hasNext: true }));
    expect(html).toContain('href="/x?status=active"');
    expect(html).toContain('href="/x?status=active&amp;page=3"');
    const second = await renderServer('en', h(Pager, { pathname: '/x', query: { page: '4' }, page: 1, hasPrevious: false, hasNext: true, param: 'activity', anchor: 'log' }));
    expect(second).toContain('href="/x?page=4&amp;activity=2#log"');
    expect(second.match(/<a /g)).toHaveLength(1);
    expect(await renderServer('en', h(Pager, { pathname: '/x', query: {}, page: 1, hasPrevious: false, hasNext: false }))).toBe('');
  });

  it('filter from the first page again, marking the present choice', () => {
    const html = renderWithTexts('en', h(FilterLinks, { label: 'Status', pathname: '/x', param: 'status', current: undefined, options: [{ value: undefined, label: 'All' }, { value: 'draft', label: 'Draft' }], keep: { org: 'o1', page: '3', status: 'active' } }));
    expect(html).toContain('href="/x?org=o1"');
    expect(html).toContain('href="/x?org=o1&amp;status=draft"');
    expect(html).not.toContain('page=');
    expect(html.match(/aria-current="true"/g)).toHaveLength(1);
  });
});

describe('small pieces', () => {
  it('a title in the other script keeps to the side of the page, inside a line that does not turn', () => {
    expect(renderWithTexts('en', h(LocalText, { ar: 'AR', en: null, locale: 'en' }))).toBe('<span><bdi lang="ar" dir="rtl">AR</bdi></span>');
    expect(renderWithTexts('en', h(LocalText, { ar: 'AR', en: 'EN', locale: 'en' }))).toBe('<span><bdi>EN</bdi></span>');
  });

  it('a range of days breaks between its two days and never inside one', () => {
    for (const locale of ['ar', 'en'] as const) {
      const html = renderWithTexts(locale, h(Period, { start: '2026-12-23T09:00:00Z', end: '2027-01-22T09:00:00Z', locale }));
      const days = [...html.matchAll(/<span class="whitespace-nowrap">([^<]+)<\/span>/g)].map(([, day]) => day);
      expect(days, locale).toHaveLength(2);
      expect(days[0], locale).toContain('2026');
      expect(days[1], locale).toContain('2027');
      expect(html.replace(/<span[^>]*>[^<]*<\/span>/g, ''), locale).toBe(' ');
    }
  });

  it('the menu of a long page leads to its cards by plain anchors', () => {
    const html = renderWithTexts('en', h(SectionNav, { label: 'Menu', sections: [{ id: 'content', label: 'Content' }] }));
    expect(html).toContain('aria-label="Menu"');
    expect(html).toContain('href="#content"');
  });

  it('an amount says it is simulated, and one nobody set is not a zero', async () => {
    expect(await renderServer('en', h(Amount, { halalas: 0, locale: 'en' }))).toContain('0.00');
    expect(await renderServer('en', h(Amount, { halalas: 100, locale: 'en', simulated: true }))).toContain(en.common.simulated);
    const none = await renderServer('en', h(Amount, { halalas: null, locale: 'en' }));
    expect(none).toContain(en.campaignParts.amount.notSet);
    expect(none).not.toContain('0.00');
  });

  it('the result of an earlier action comes only from the words of the page', () => {
    const messagesOfPage = { created: 'Saved.' };
    expect(renderWithTexts('en', h(DoneAlert, { done: 'created', messages: messagesOfPage }))).toContain('Saved.');
    for (const done of ['other', 'constructor', '__proto__', 'toString', '', null, undefined]) expect(renderWithTexts('en', h(DoneAlert, { done, messages: messagesOfPage })), String(done)).toBe('');
  });

  it('a percentage stays between 0 and 100, and an unknown one draws no bar', () => {
    const bar = (percent: number | null) => renderWithTexts('en', h(PercentBar, { label: 'Left', percent, valueText: 'V', emptyText: 'Not started' }));
    expect(bar(62)).toContain('value="62"');
    expect(bar(140)).toContain('value="100"');
    expect(bar(-3)).toContain('value="0"');
    expect(bar(null)).toContain('Not started');
    expect(bar(null)).not.toContain('<progress');
  });

  it('what is missing is listed in words, and nothing when nothing is', () => {
    const html = renderWithTexts('en', h(MissingList, { words: ['objective', 'raw_content'] }));
    expect(words(html)).toContain(en.campaigns.missing.objective);
    expect(words(html)).toContain(en.campaigns.missing.raw_content);
    expect(renderWithTexts('en', h(MissingList, { title: 'T', words: [] }))).toBe('');
  });
});

const rules = { types: [...acceptedTypes], limits_mb: { video: 1024, image: 20, document: 10 }, max_items: 60 };

describe('the forms', () => {
  it('say before the first attempt what may be uploaded and how much room is left', () => {
    for (const locale of ['ar', 'en'] as const) {
      const html = renderWithTexts(locale, h(ContentUploader, { campaignId: 'c1', rules, itemsLeft: 57 }));
      for (const word of ['MP4', 'MOV', 'JPG', 'PNG', 'WebP', 'PDF', '57', messages[locale].campaignParts.upload.linkAdvice]) expect(html, `${locale} ${word}`).toContain(word);
      expect(html).toContain(`accept="${acceptedTypes.join(',')}"`);
    }
  });

  it('offer no upload when there is no room', () => {
    const html = renderWithTexts('en', h(ContentUploader, { campaignId: 'c1', rules, itemsLeft: 0 }));
    expect(html).not.toContain('<form');
    expect(words(html)).toContain(en.errors.TOO_MANY_FILES);
  });

  it('keep their ids apart when the same dialog is drawn twice, as in the two layouts of a table', () => {
    const dialog = (key: string) =>
      h(ReasonDialog, { key, trigger: 'Return', title: 'Return it?', reasonLabel: 'Reason', confirm: 'Return', pending: 'Returning', cancel: 'Keep', action: async () => null, hidden: { campaign_id: 'c1' } });
    const html = renderWithTexts('en', h(Fragment, null, dialog('a'), dialog('b')));
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    expect(html).toContain('type="hidden" name="campaign_id" value="c1"');
  });

  it('a draft form carries who it is for: a chosen client, a given one, or the draft it edits', () => {
    const chosen = renderWithTexts('en', h(DraftForm, { mode: 'create', panel: 'admin', locale: 'en', clients: [{ id: 'o1', name: 'One' }, { id: 'o2', name: 'Two' }], selectedClient: 'o2' }));
    expect(chosen).toMatch(/<select[^>]*name="org_id"/);
    expect(chosen).toContain('<option value="o2" selected="">Two</option>');
    expect(chosen).not.toContain('type="hidden" name="org_id"');
    const given = renderWithTexts('en', h(DraftForm, { mode: 'create', panel: 'brand', locale: 'en', orgId: 'o1' }));
    expect(given).toContain('type="hidden" name="org_id" value="o1"');
    const edit = renderWithTexts('en', h(DraftForm, { mode: 'edit', panel: 'brand', locale: 'en', campaign }));
    expect(edit).toContain('type="hidden" name="campaign_id" value="c1"');
    expect(edit).not.toContain('org_id');
    expect(edit).toContain('value="50,000.00"');
    expect(edit).toMatch(/checked="" name="platforms" value="tiktok"|name="platforms"[^>]*checked=""[^>]*value="tiktok"|name="platforms"[^>]*value="tiktok"[^>]*checked=""/);
  });
});
