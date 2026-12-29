import { describe, expect, it } from 'vitest';
import { clientSections as neededBy } from '../../scripts/client-messages.mjs';
import { clientSections, pickSections, type ClientArea } from '@/lib/i18n/client-sections';
import { messages } from '@/lib/i18n/messages';

/** Every page folder, and the area whose texts its layout sends. */
const areas: [folder: string, area: ClientArea][] = [
  ['layout.tsx', 'root'],
  ['not-found.tsx', 'root'],
  ['error.tsx', 'root'],
  ['(panel)/error.tsx', 'root'],
  ['(site)/error.tsx', 'site'],
  ['(auth)', 'auth'],
  ['(site)', 'home'],
  ['(site)/layout.tsx', 'site'],
  ['(site)/join', 'site'],
  ['(site)/contact', 'site'],
  ['(panel)/account', 'account'],
  ['(panel)/admin', 'admin'],
  ['(panel)/brand', 'brand'],
  ['(panel)/clipper', 'clipper'],
  ['(dev)', 'dev'],
];

const covers = (sent: readonly string[], needed: string) => sent.some((s) => needed === s || needed.startsWith(`${s}.`));

describe('the texts a page sends to the browser', () => {
  it.each(areas)('%s has every text its browser code reads', (folder, area) => {
    const missing = neededBy(folder).filter((needed) => !covers(clientSections[area], needed));
    expect(missing).toEqual([]);
  });

  it('names only texts that exist, in both languages', () => {
    for (const list of Object.values(clientSections)) {
      expect(() => pickSections(messages.ar, list)).not.toThrow();
      expect(() => pickSections(messages.en, list)).not.toThrow();
    }
  });

  it('keeps each part at its own place and leaves the rest out', () => {
    const picked = pickSections(messages.ar, ['panel.error', 'common']);
    expect(Object.keys(picked).sort()).toEqual(['common', 'panel']);
    expect(picked.panel).toEqual({ error: messages.ar.panel.error });
  });
});
