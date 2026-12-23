import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import { platforms } from '@/lib/campaigns/vocabulary';
import { accountTone, clipTone, opinionTone } from '@/lib/clips/tones';
import { accountStates, brandShows, clipStatuses, opinionDecisions, reviewDecisions } from '@/lib/clips/vocabulary';
import { detailChoices, type ErrorCode } from '@/lib/errors';
import { messages } from '@/lib/i18n/messages';
import { accountFields, checkFields, decisionFields, resubmitFields, submitFields } from '@/lib/validation/clips';

const languages = ['ar', 'en'] as const;
type Texts = { [key: string]: string | Texts };
const section = (language: (typeof languages)[number], name: keyof (typeof messages)['ar']): Texts => messages[language][name] as Texts;
const textsOf = (value: Texts): string[] => Object.values(value).flatMap((child) => (typeof child === 'string' ? [child] : textsOf(child)));
const arabicLetter = /[\u0621-\u064a]/;

const groups = {
  status: clipStatuses,
  accountState: accountStates,
  decision: reviewDecisions,
  decided: [...reviewDecisions, 'expired'],
  opinion: [...opinionDecisions, 'none'],
  show: brandShows,
  consent: ['label', 'draft'],
} as const;
const single = ['noReading', 'openOn', 'resubmitted'];

const module5Codes: ErrorCode[] = [
  'CLIP_DUPLICATE',
  'CLIP_LINK_INVALID',
  'CLIP_LINK_SHORT',
  'CLIP_LINK_UNSUPPORTED',
  'PLATFORM_NOT_IN_CAMPAIGN',
  'NOT_JOINED',
  'SUBMISSIONS_CLOSED',
  'ACCOUNT_NOT_VERIFIED',
  'ACCOUNT_MISMATCH',
  'FIX_WINDOW_CLOSED',
  'REASON_INVALID',
  'CLIENT_REVIEW_OFF',
  'ACCOUNT_TAKEN',
  'TOO_MANY_ACCOUNTS',
  'ACCOUNT_IN_USE',
];
const sentences = [...module5Codes, ...Object.entries(detailChoices).flatMap(([code, words]) => words.map((word) => `${code}_${word}`))];
// Fields nobody types into: the forms carry them, and a wrong one gets the general sentence.
const silent = ['clip_id', 'account_id', 'decision', 'verdict'];
const fields = [...submitFields, ...resubmitFields, ...decisionFields, ...accountFields, ...checkFields].filter((name) => !silent.includes(name));

describe('the words of the clip screens', () => {
  it('has a text in both languages for every value of every list, and no text left over', () => {
    for (const language of languages) {
      const clips = section(language, 'clips');
      expect(Object.keys(clips).sort(), language).toEqual([...Object.keys(groups), ...single].sort());
      for (const [name, list] of Object.entries(groups)) {
        const texts = clips[name] as Record<string, string>;
        expect(Object.keys(texts).sort(), `${language} clips.${name}`).toEqual([...list].sort());
        for (const value of list) expect(texts[value], `${language} clips.${name}.${value}`).toBeTruthy();
      }
    }
  });

  it('gives every state its tone', () => {
    expect(Object.keys(clipTone).sort()).toEqual([...clipStatuses].sort());
    expect(Object.keys(accountTone).sort()).toEqual([...accountStates].sort());
    expect(Object.keys(opinionTone).sort()).toEqual([...opinionDecisions, 'none'].sort());
  });

  it('names the platform a clip opens on', () => {
    for (const language of languages) {
      const t = createTranslator({ locale: language, messages: messages[language] });
      for (const platform of platforms) expect(t('clips.openOn', { platform: t(`platforms.${platform}`) })).toContain(t(`platforms.${platform}`));
    }
  });
});

describe('the sentences of a refusal', () => {
  it('stand in both languages for every new code, every known detail and every field a person fills', () => {
    expect(module5Codes).toHaveLength(15);
    for (const language of languages) {
      for (const key of sentences) expect(section(language, 'errors')[key], `${language} errors.${key}`).toBeTruthy();
      for (const name of fields) expect(section(language, 'fieldErrors')[name], `${language} fieldErrors.${name}`).toBeTruthy();
      // A sentence for a detail nobody sends would never be read.
      const detailed = Object.keys(section(language, 'errors')).filter((key) => /_[a-z]/.test(key));
      expect(detailed.sort(), language).toEqual(sentences.filter((key) => /_[a-z]/.test(key)).sort());
    }
  });

  it('are written in the language of their file, and plainly', () => {
    for (const language of languages) {
      const written = [...textsOf(section(language, 'clips')), ...sentences.map((key) => section(language, 'errors')[key] as string)];
      for (const text of written) {
        if (language === 'ar') expect(text, text).toMatch(arabicLetter);
        else expect(text, text).not.toMatch(arabicLetter);
        expect(text, text).not.toMatch(/!/);
      }
    }
  });
});
