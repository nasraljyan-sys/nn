import { afterEach, describe, expect, it, vi } from 'vitest';
import { objectionTo, sendFile, storageObjection, titleOf } from '@/components/campaigns/upload-steps';
import { acceptedTypes } from '@/lib/campaigns/vocabulary';

const MB = 1024 * 1024;
const rules = { types: [...acceptedTypes], limits_mb: { video: 1024, image: 20, document: 10 }, max_items: 60 };

describe('what the browser refuses before sending', () => {
  it('takes each accepted type up to and including the limit of its class, and nothing above it', () => {
    for (const [type, limit] of [['video/mp4', 1024], ['video/quicktime', 1024], ['image/png', 20], ['image/jpeg', 20], ['image/webp', 20], ['application/pdf', 10]] as const) {
      expect(objectionTo({ type, size: limit * MB }, rules), type).toBeNull();
      expect(objectionTo({ type, size: limit * MB + 1 }, rules), type).toBe('FILE_TOO_LARGE');
    }
  });

  it('refuses other types, a type the browser does not know, an empty file, and a type the settings took away', () => {
    for (const type of ['text/html', 'image/svg+xml', 'audio/mp4', '', 'constructor']) expect(objectionTo({ type, size: 10 }, rules), type).toBe('FILE_TYPE_NOT_ALLOWED');
    expect(objectionTo({ type: 'image/png', size: 0 }, rules)).toBe('FILE_TYPE_NOT_ALLOWED');
    expect(objectionTo({ type: 'video/quicktime', size: 10 }, { ...rules, types: ['video/mp4'] })).toBe('FILE_TYPE_NOT_ALLOWED');
  });
});

describe('the title a file gets', () => {
  it('is its own name when none was typed, the typed one otherwise, numbered among several', () => {
    expect(titleOf('  ', 'episode.mp4', 0, 1)).toBe('episode.mp4');
    expect(titleOf(' Episode ', 'a.mp4', 0, 1)).toBe('Episode');
    expect([0, 1].map((index) => titleOf('Episode', 'a.mp4', index, 2))).toEqual(['Episode 1', 'Episode 2']);
  });

  it('never exceeds what the server takes, and keeps the number', () => {
    expect(titleOf('', `${'a'.repeat(300)}.mp4`, 0, 1)).toHaveLength(160);
    const numbered = titleOf('a'.repeat(160), 'a.mp4', 11, 12);
    expect(numbered).toHaveLength(160);
    expect(numbered.endsWith('a 12')).toBe(true);
  });
});

describe("storage's refusal", () => {
  it('is read from the status, or from the body when the status says only 400', () => {
    expect(storageObjection(413, '')).toBe('FILE_TOO_LARGE');
    expect(storageObjection(415, 'not json')).toBe('FILE_TYPE_NOT_ALLOWED');
    expect(storageObjection(400, '{"statusCode":"413","error":"Payload too large"}')).toBe('FILE_TOO_LARGE');
    expect(storageObjection(400, '{"statusCode":415}')).toBe('FILE_TYPE_NOT_ALLOWED');
    for (const [status, body] of [[400, ''], [400, 'null'], [403, '{}'], [409, '{"statusCode":"409"}'], [500, '<html>']] as const) expect(storageObjection(status, body), body).toBe('UPLOAD_NOT_FOUND');
  });
});

describe('sending a file', () => {
  class FakeRequest {
    static last: FakeRequest;
    upload: { onprogress?: (event: { lengthComputable: boolean; loaded: number; total: number }) => void } = {};
    onload?: () => void;
    onerror?: () => void;
    onabort?: () => void;
    status = 0;
    responseText = '';
    headers: Record<string, string> = {};
    opened: string[] = [];
    sent: unknown;
    constructor() {
      FakeRequest.last = this;
    }
    open(...parts: string[]) {
      this.opened = parts;
    }
    setRequestHeader(name: string, value: string) {
      this.headers[name] = value;
    }
    send(body: unknown) {
      this.sent = body;
    }
    abort() {
      this.onabort?.();
    }
  }
  afterEach(() => vi.unstubAllGlobals());

  const start = () => {
    vi.stubGlobal('XMLHttpRequest', FakeRequest);
    const file = new File(['x'], 'a.png', { type: 'image/png' });
    const percents: number[] = [];
    const control = new AbortController();
    const result = sendFile('https://storage.example/signed', file, { onPercent: (percent) => percents.push(percent), signal: control.signal });
    return { file, percents, control, result, request: FakeRequest.last };
  };

  it('puts the file itself at the signed address, never over an existing one, and tells each percent once', async () => {
    const { file, percents, result, request } = start();
    expect(request.opened).toEqual(['PUT', 'https://storage.example/signed']);
    expect(request.headers).toEqual({ 'content-type': 'image/png', 'x-upsert': 'false' });
    expect(request.sent).toBe(file);
    for (const loaded of [0, 101, 105, 500, 1000]) request.upload.onprogress?.({ lengthComputable: true, loaded, total: 1000 });
    request.upload.onprogress?.({ lengthComputable: false, loaded: 5, total: 0 });
    expect(percents).toEqual([10, 50, 100]);
    request.status = 200;
    request.onload?.();
    expect(await result).toBe('sent');
  });

  it('tells a refusal, a lost connection and a cancelled upload apart', async () => {
    const refused = start();
    Object.assign(refused.request, { status: 400, responseText: '{"statusCode":"413"}' }).onload?.();
    expect(await refused.result).toBe('FILE_TOO_LARGE');
    const lost = start();
    lost.request.onerror?.();
    expect(await lost.result).toBe('UPLOAD_NOT_FOUND');
    const cancelled = start();
    cancelled.control.abort();
    expect(await cancelled.result).toBe('cancelled');
  });

  it('sends nothing when it was cancelled before it began', async () => {
    const request = vi.fn();
    vi.stubGlobal('XMLHttpRequest', request);
    expect(await sendFile('https://storage.example/signed', new File(['x'], 'a.png'), { onPercent: () => {}, signal: AbortSignal.abort() })).toBe('cancelled');
    expect(request).not.toHaveBeenCalled();
  });
});
