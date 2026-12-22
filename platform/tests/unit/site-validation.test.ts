import { describe, expect, it } from 'vitest';
import { fieldErrors } from '@/lib/validation/auth';
import * as v from '@/lib/validation/site';

const request = {
  full_name: 'سارة العتيبي',
  email: 'Sara@Example.com',
  phone: '',
  org_name: 'قهوة سديم',
  goal: 'تعريف بالمتجر الجديد',
  platforms: ['tiktok', 'instagram'],
  budget_range: '',
  content_url: '',
  consent: 'on',
};

describe('public form rules', () => {
  it('accepts a campaign request with only the required fields', () => {
    const parsed = v.campaignRequestInput.parse(request);
    expect(parsed.email).toBe('sara@example.com');
    expect(parsed.platforms).toEqual(['tiktok', 'instagram']);
  });

  it('names the field that is wrong', () => {
    const wrong = v.campaignRequestInput.safeParse({ ...request, goal: ' ', consent: '', platforms: ['facebook'], budget_range: 'huge', content_url: 'javascript:alert(1)', phone: 'call me' });
    expect(wrong.success).toBe(false);
    if (wrong.success) return;
    expect(Object.keys(fieldErrors(wrong.error)).sort()).toEqual(['budget_range', 'consent', 'content_url', 'goal', 'phone', 'platforms']);
  });

  it('accepts only http and https links', () => {
    for (const good of ['https://example.com', 'http://example.com/a?b=1', 'https://www.tiktok.com/@name/video/123']) {
      expect(v.httpUrl.safeParse(good).success, good).toBe(true);
    }
    for (const bad of ['example.com', 'ftp://example.com', 'javascript:alert(1)', 'https://', 'https:// example.com', `https://example.com/${'a'.repeat(500)}`]) {
      expect(v.httpUrl.safeParse(bad).success, bad).toBe(false);
    }
  });

  it('limits the lengths the database also limits', () => {
    expect(v.campaignRequestInput.safeParse({ ...request, goal: 'a'.repeat(1000) }).success).toBe(true);
    expect(v.campaignRequestInput.safeParse({ ...request, goal: 'a'.repeat(1001) }).success).toBe(false);
    const message = { full_name: 'x', email: 'x@example.com', phone: '', subject: '', consent: 'on' };
    expect(v.contactInput.safeParse({ ...message, message: 'a'.repeat(2000) }).success).toBe(true);
    expect(v.contactInput.safeParse({ ...message, message: 'a'.repeat(2001) }).success).toBe(false);
    expect(v.contactInput.safeParse({ ...message, message: '' }).success).toBe(false);
  });

  it('checks a clipper application: accounts, samples and both declarations', () => {
    const application = {
      display_name: 'ريان',
      country: '',
      city: '',
      bio: '',
      accounts: [{ platform: 'tiktok', handle: '@rayan.clips' }],
      sample_links: ['https://www.tiktok.com/@rayan.clips/video/1'],
      age: 'on',
      terms: 'on',
    };
    const parsed = v.clipperApplicationInput.parse(application);
    expect(parsed.accounts[0]!.handle).toBe('rayan.clips'); // the @ is dropped

    const refused = (change: object) => {
      const result = v.clipperApplicationInput.safeParse({ ...application, ...change });
      return result.success ? [] : Object.keys(fieldErrors(result.error));
    };
    expect(refused({ accounts: [] })).toEqual(['accounts']);
    expect(refused({ accounts: [{ platform: 'tiktok', handle: 'a b' }] })).toEqual(['accounts']);
    expect(refused({ accounts: [{ platform: 'myspace', handle: 'rayan' }] })).toEqual(['accounts']);
    expect(refused({ accounts: Array(4).fill({ platform: 'x', handle: 'rayan' }) })).toEqual(['accounts']);
    expect(refused({ sample_links: [] })).toEqual(['sample_links']);
    expect(refused({ sample_links: ['not a link'] })).toEqual(['sample_links']);
    expect(refused({ age: '' })).toEqual(['age']);
    expect(refused({ terms: '' })).toEqual(['terms']);
    expect(refused({ display_name: '' })).toEqual(['display_name']);
  });

  it('accepts only the three follow-up states', () => {
    const id = '6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
    for (const status of ['new', 'in_progress', 'closed']) expect(v.inquiryUpdateInput.safeParse({ id, status }).success).toBe(true);
    expect(v.inquiryUpdateInput.safeParse({ id, status: 'deleted' }).success).toBe(false);
    expect(v.inquiryUpdateInput.safeParse({ id: 'x', status: 'new' }).success).toBe(false);
  });
});
