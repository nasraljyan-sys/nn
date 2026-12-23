import { describe, expect, it } from 'vitest';
import { acceptedTypes, classOfMime, downloadName, extensionOfMime, HEAD_BYTES, isUploadPath, recogniseFileType } from '@/lib/campaigns/file-type';
import { lies, samples } from '../support/sample-files';

const iso = (brand: string) => Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from(`ftyp${brand}`, 'latin1'), Buffer.alloc(12)]);

describe('what a file is, from its first bytes', () => {
  it.each(acceptedTypes)('recognises %s, from the whole file and from its first 32 bytes', (type) => {
    const { buffer } = samples[type];
    expect(recogniseFileType(buffer)).toBe(type);
    expect(recogniseFileType(buffer.subarray(0, HEAD_BYTES))).toBe(type);
  });

  it.each(Object.entries(lies))('refuses %s', (_name, bytes) => {
    expect(recogniseFileType(bytes)).toBeNull();
  });

  it('takes the MP4 brands of the list and QuickTime, and no other file of the same container', () => {
    for (const brand of ['isom', 'iso2', 'iso4', 'iso5', 'iso6', 'mp41', 'mp42', 'avc1', 'M4V ', 'dash']) expect(recogniseFileType(iso(brand)), brand).toBe('video/mp4');
    expect(recogniseFileType(iso('qt  '))).toBe('video/quicktime');
    for (const brand of ['M4A ', 'M4B ', 'heic', 'heix', 'mif1', 'avif', 'crx ', 'ISOM', 'qt', '\0\0\0\0']) expect(recogniseFileType(iso(brand)), brand).toBeNull();
  });

  it('refuses an empty file and one cut off before its signature ends', () => {
    expect(recogniseFileType(new Uint8Array())).toBeNull();
    const needed = { 'application/pdf': 5, 'image/png': 8, 'image/jpeg': 3, 'image/webp': 12, 'video/mp4': 12, 'video/quicktime': 12 } as const;
    for (const type of acceptedTypes) {
      expect(recogniseFileType(samples[type].buffer.subarray(0, needed[type])), type).toBe(type);
      expect(recogniseFileType(samples[type].buffer.subarray(0, needed[type] - 1)), type).toBeNull();
    }
  });

  it('looks for a signature where it belongs, not somewhere in the file', () => {
    expect(recogniseFileType(Buffer.concat([lies.html, samples['application/pdf'].buffer]))).toBeNull();
    expect(recogniseFileType(Buffer.concat([Buffer.from([0]), samples['image/png'].buffer]))).toBeNull();
    expect(recogniseFileType(Buffer.from('RIFF\0\0\0\0WAVEfmt ', 'latin1'))).toBeNull();
  });
});

describe('the class and the extension of a type', () => {
  it('knows both for each accepted type and nothing for any other', () => {
    expect(acceptedTypes.map((type) => [type, classOfMime(type), extensionOfMime(type)])).toEqual([
      ['video/mp4', 'video', 'mp4'],
      ['video/quicktime', 'video', 'mov'],
      ['image/jpeg', 'image', 'jpg'],
      ['image/png', 'image', 'png'],
      ['image/webp', 'image', 'webp'],
      ['application/pdf', 'document', 'pdf'],
    ]);
    for (const type of ['', 'text/html', 'image/svg+xml', 'IMAGE/PNG', 'image/png; charset=utf-8', 'constructor']) {
      expect(classOfMime(type), type).toBeNull();
      expect(extensionOfMime(type), type).toBeNull();
    }
  });
});

describe('the path of an upload', () => {
  const id = '3f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b';
  it('is two ids and nothing else', () => {
    expect(isUploadPath(`${id}/${id}`)).toBe(true);
    for (const path of ['', id, `${id}/`, `/${id}/${id}`, `${id}/${id}/${id}`, `${id}/${id}.png`, `${id}/../${id}`, `${id}/${id}\n`, `${id}/${id}?x=1`, `${id.toUpperCase()}/${id}`]) {
      expect(isUploadPath(path), JSON.stringify(path)).toBe(false);
    }
  });
});

describe('the name of a download', () => {
  it('is the title in any language, with the extension of what the file is', () => {
    expect(downloadName('Episode 12 - final_cut', 'video/mp4')).toBe('Episode 12 - final_cut.mp4');
    expect(downloadName('الحلقة ١٢', 'video/quicktime')).toBe('الحلقة ١٢.mov');
  });

  it('drops everything that is not a letter, a digit, a space, a hyphen or an underscore', () => {
    expect(downloadName('../../etc/passwd', 'application/pdf')).toBe('etcpasswd.pdf');
    expect(downloadName('a\\b:c*d?"e<f>|g', 'image/png')).toBe('abcdefg.png');
    expect(downloadName('v1.2 (draft)', 'image/webp')).toBe('v12 draft.webp');
    expect(downloadName('two\r\nlines\tand   gaps', 'image/jpeg')).toBe('two lines and gaps.jpg');
    // A mark that turns the reading direction would let "gpj.exe" be read as "exe.jpg".
    expect(downloadName('photo\u202egnp.exe', 'image/png')).toBe('photognpexe.png');
  });

  it('gives one extension, the true one', () => {
    expect(downloadName('episode.mp4', 'video/mp4')).toBe('episode.mp4');
    expect(downloadName('scan.PDF', 'image/png')).toBe('scan.png');
    expect(downloadName('unknown', 'text/plain')).toBe('unknown');
  });

  it('has a fixed name when the title leaves nothing', () => {
    for (const title of [null, '', '   ', '...', '///', '- _ -', '.png']) expect(downloadName(title, 'image/png'), String(title)).toBe('file.png');
  });

  it('is at most 80 characters before the extension, and never cuts a letter in half', () => {
    expect(downloadName('a'.repeat(200), 'image/png')).toBe(`${'a'.repeat(80)}.png`);
    const wide = '\u{20000}'; // one letter, two code units
    expect(downloadName(wide.repeat(100), 'image/png')).toBe(`${wide.repeat(80)}.png`);
  });
});
