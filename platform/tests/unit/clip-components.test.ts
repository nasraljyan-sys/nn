import { formatDateTime } from '@/lib/format';
import { createElement as h, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Round } from '@/lib/clips/types';
import { accountStates, clipStatuses, opinionDecisions } from '@/lib/clips/vocabulary';
import { messages } from '@/lib/i18n/messages';
import { renderServer } from './server-texts';
import { renderWithTexts } from './with-texts';

vi.mock('next-intl/server', async () => (await import('./server-texts')).serverTexts);
// The application's link needs the framework; the mark tells it from a plain anchor.
vi.mock('@/lib/i18n/navigation', async () => {
  const react = await import('react');
  return { Link: ({ children, ...props }: { href: string; children?: ReactNode }) => react.createElement('a', { ...props, 'data-link': '' }, children) };
});

const { ClipCountsList } = await import('@/components/clips/clip-counts-list');
const { ClipFacts } = await import('@/components/clips/clip-facts');
const { ClipInstructions } = await import('@/components/clips/clip-instructions');
const { ClipLink } = await import('@/components/clips/clip-link');
const { ClipRounds } = await import('@/components/clips/clip-rounds');
const { ClipRow } = await import('@/components/clips/clip-row');
const { DecisionDialog } = await import('@/components/clips/decision-dialog');
const { Handle } = await import('@/components/clips/handle');
const { AccountStateChip, ClipStatusChip, OpinionChip, ResubmittedChip } = await import('@/components/clips/status-chips');
const { TimeLeft, WaitedSince } = await import('@/components/clips/time-left');

const locales = ['ar', 'en'] as const;
const url = 'https://www.tiktok.com/@sample/video/7000000000000000000';
/** The words of a page, as a reader sees them. */
const words = (html: string) => html.replace(/<[^>]+>/g, '').replaceAll('&#x27;', "'");
const tagsOf = (html: string) => new Set([...html.matchAll(/<([a-z0-9]+)/g)].map((match) => match[1]));

describe('the chips', () => {
  it.each(locales)('say every state in words (%s)', async (locale) => {
    const t = messages[locale].clips;
    for (const status of clipStatuses) expect(words(await renderServer(locale, h(ClipStatusChip, { status })))).toBe(t.status[status]);
    for (const state of accountStates) expect(words(await renderServer(locale, h(AccountStateChip, { state })))).toBe(t.accountState[state]);
    for (const opinion of opinionDecisions) expect(words(await renderServer(locale, h(OpinionChip, { opinion })))).toBe(t.opinion[opinion]);
    expect(words(await renderServer(locale, h(OpinionChip, { opinion: null })))).toBe(t.opinion.none);
    expect(words(await renderServer(locale, h(ResubmittedChip)))).toBe(t.resubmitted);
  });
});

describe('a submitted address', () => {
  it.each(locales)('is only ever a link that opens elsewhere and passes nothing on (%s)', async (locale) => {
    const link = await renderServer(locale, h(ClipLink, { url, platform: 'tiktok' }));
    const profile = await renderServer(locale, h(Handle, { handle: 'sample', profileUrl: 'https://www.tiktok.com/@sample' }));
    const row = await renderServer(locale, h(ClipRow, { platform: 'tiktok', url, title: 'T', meta: 'M' }));
    for (const html of [link, profile, row]) {
      expect(html).toContain('target="_blank" rel="noopener noreferrer nofollow"');
      expect(html).toContain(messages[locale].clipParts.link.newTab);
      expect(html).not.toContain('data-link');
      for (const tag of ['iframe', 'img', 'video', 'source', 'embed', 'object']) expect(tagsOf(html), tag).not.toContain(tag);
    }
    expect(link).toContain(`href="${url}"`);
    expect(link).toContain(`<bdi dir="ltr">${url}</bdi>`);
    expect(words(link)).toContain(messages[locale].clips.openOn.replace('{platform}', messages[locale].platforms.tiktok));
  });

  it('that is not a plain web address is text, and never markup', async () => {
    for (const bad of ['javascript:alert(1)', 'data:text/html,<b>x</b>', '//example.com/x', 'https://a@b.example.com/x', '"><script>x</script>']) {
      const html = await renderServer('en', h(ClipLink, { url: bad, platform: 'x' }));
      expect(html, bad).not.toContain('<a');
      expect(html, bad).not.toContain('<script');
      expect(html, bad).not.toContain('<b>');
      expect(await renderServer('en', h(Handle, { handle: 'sample', profileUrl: bad })), bad).not.toContain('<a');
    }
  });

  it('a handle without a profile is text, left to right', async () => {
    expect(await renderServer('ar', h(Handle, { handle: 'sample' }))).toMatch(/^<span[^>]*><bdi dir="ltr">@sample<\/bdi><\/span>$/);
  });
});

describe('the decision dialog', () => {
  const dialog = (part: Partial<Parameters<typeof DecisionDialog>[0]> = {}) =>
    h(DecisionDialog, {
      trigger: 'Reject',
      tone: 'danger',
      title: 'Reject it?',
      reasons: [{ code: 'R1', label: 'Against the brief' }],
      reasonLabel: 'Reason',
      reasonPlaceholder: 'Choose',
      noteLabel: 'Note',
      confirm: 'Reject',
      pending: 'Rejecting',
      cancel: 'Go back',
      action: async () => null,
      hidden: { clip_id: 'c1', decision: 'reject' },
      ...part,
    });

  it.each(locales)('posts the reason and the note under the names the action reads (%s)', (locale) => {
    const html = renderWithTexts(locale, dialog());
    expect(html).toMatch(/<select[^>]*name="reason_code"/);
    expect(html).toContain('<option value="R1">Against the brief</option>');
    expect(html).toMatch(/<textarea[^>]*name="review_note"/);
    expect(html).toContain('type="hidden" name="clip_id" value="c1"');
    expect(html).toContain('type="hidden" name="decision" value="reject"');
    expect(html).not.toContain(messages[locale].common.optional);
  });

  it('asks for no reason when there is none to choose, and says when the note is optional', () => {
    const html = renderWithTexts('en', dialog({ reasons: [], noteRequired: false }));
    expect(html).not.toContain('reason_code');
    expect(html).toMatch(/<textarea[^>]*name="review_note"/);
    expect(words(html)).toContain(messages.en.common.optional);
  });
});

describe('the history of a clip', () => {
  const round = (part: Partial<Round>): Round => ({ at: '2026-12-20T09:30:00Z', side: 'agency', decision: 'approve', reason_code: null, reason_label_ar: null, reason_label_en: null, note: null, by_name: null, by_system: false, ...part });
  const change = round({ decision: 'request_changes', reason_code: 'F1', reason_label_ar: 'سبب', reason_label_en: 'A missing hashtag', note: 'Add <b>it</b>', by_name: 'Sara' });
  const shown = (rounds: Round[], audience: 'agency' | 'clipper' = 'agency') => renderServer('en', h(ClipRounds, { rounds, audience, locale: 'en', empty: 'Nothing yet' }));

  it('says what was decided, why and what was written, as text', async () => {
    const html = await shown([change]);
    for (const part of [messages.en.clips.decided.request_changes, 'A missing hashtag', messages.en.campaigns.side.agency, formatDateTime('2026-12-20T09:30:00Z', 'en')]) expect(words(html)).toContain(part);
    expect(html).toContain('Add &lt;b&gt;it&lt;/b&gt;');
  });

  it('names who decided to the agency and never to the clipper (P7, S4)', async () => {
    expect(await shown([change])).toContain('Sara');
    expect(await shown([change], 'clipper')).not.toContain('Sara');
  });

  it('BR-3.7 quotes the client as an opinion, not as a decision', async () => {
    const html = words(await shown([round({ side: 'brand', decision: 'reject' })]));
    expect(html).toContain(messages.en.clips.opinion.reject);
    expect(html).not.toContain(messages.en.clips.decided.reject);
  });

  it('BR-3.6 says once that the time ran out, by the system', async () => {
    const html = words(await shown([round({ side: 'system', decision: 'reject', reason_code: 'R6', reason_label_ar: 'LABEL', reason_label_en: 'LABEL', note: 'NOTE', by_system: true })]));
    expect(html).toContain(messages.en.clips.decided.expired);
    expect(html).toContain(messages.en.campaigns.side.system);
    expect(html).not.toMatch(/LABEL|NOTE/);
  });

  it('says so when there is nothing', async () => {
    expect(words(await shown([]))).toBe('Nothing yet');
  });
});

describe('time', () => {
  beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-20T10:00:00Z') }));
  afterEach(() => void vi.useRealTimers());

  it('tells the deadline and how far it is, in the largest unit', async () => {
    const left = async (locale: 'ar' | 'en', until: string) => words(await renderServer(locale, h(TimeLeft, { until, locale })));
    expect(await left('en', '2026-12-22T09:00:00Z')).toBe('22 Dec, 12:00 · 1 day left');
    expect(await left('en', '2026-12-20T13:30:00Z')).toContain('3 hours left');
    expect(await left('en', '2026-12-20T10:00:00Z')).toContain(messages.en.clipParts.time.passed);
    expect(await left('ar', '2026-12-22T10:00:00Z')).toContain('بقي يومان');
    expect(await left('ar', '2026-12-31T10:00:00Z')).toContain('بقي 11 يوماً');
    expect(await left('ar', '2026-12-20T09:00:00Z')).toContain(messages.ar.clipParts.time.passed);
  });

  it('tells how long somebody has been waiting', async () => {
    const waited = async (locale: 'ar' | 'en', since: string) => words(await renderServer(locale, h(WaitedSince, { since, locale })));
    expect(await waited('en', '2026-12-20T09:59:50Z')).toBe('Waiting for 1 minute');
    expect(await waited('en', '2026-12-17T10:00:00Z')).toBe('Waiting for 3 days');
    expect(await waited('ar', '2026-12-20T08:00:00Z')).toBe('ينتظر منذ ساعتين');
    expect(await waited('ar', '2026-12-17T10:00:00Z')).toBe('ينتظر منذ 3 أيام');
  });
});

describe('the facts, the counts and the instructions', () => {
  const clip = { platform: 'youtube', submitted_at: '2026-12-20T09:30:00Z', resubmitted_at: null, resubmission_count: 0, terms_version: 3 } as const;
  const rest = { campaign: { title_ar: 'حملة', title_en: 'Campaign' }, account: { handle: 'sample', profile_url: 'https://www.youtube.com/@sample' }, locale: 'en' } as const;

  it('say when a clip came back only when it did, and link to the campaign only where the reader may go', async () => {
    const facts = messages.en.clipParts.facts;
    const plain = await renderServer('en', h(ClipFacts, { clip, ...rest }));
    for (const part of ['YouTube', '@sample', 'Campaign', 'Version 3']) expect(words(plain)).toContain(part);
    expect(plain).not.toContain(facts.resubmitted);
    expect(plain).not.toContain('data-link');
    const again = await renderServer('en', h(ClipFacts, { clip: { ...clip, resubmitted_at: '2026-12-21T09:30:00Z', resubmission_count: 2 }, ...rest, campaignHref: '/admin/campaigns/c1' }));
    expect(words(again)).toContain('Resubmitted 2 times');
    expect(again).toContain('href="/admin/campaigns/c1"');
  });

  it.each(locales)('count only what was asked for (%s)', async (locale) => {
    const html = words(await renderServer(locale, h(ClipCountsList, { counts: { total: 9, waiting: 1_240, needs_changes: 7, approved: 0, rejected: 5, awaiting_opinion: 3 }, items: ['waiting', 'approved'] })));
    const { waiting, approved, rejected, awaiting } = messages[locale].clips.show;
    expect(html).toBe(`${waiting}1,240${approved}0`);
    expect(html).not.toContain(rejected);
    expect(html).not.toContain(awaiting);
  });

  it('give the version the clip was submitted under, without calling it the one in force', async () => {
    const html = await renderServer('en', h(ClipInstructions, { instructions: { campaign_id: 'c1', version: 3, body_ar: 'نص', body_en: 'Body text', requirements: { hashtags: ['tag'], disclosure: true }, change_note: null, published_at: '2026-12-20T09:30:00Z' }, locale: 'en' }));
    for (const part of ['version 3', 'Body text', '#tag', messages.en.campaignParts.instructions.disclosureText]) expect(words(html)).toContain(part);
    expect(words(html)).not.toContain(messages.en.campaignParts.instructions.current);
  });
});
