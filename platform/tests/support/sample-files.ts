// Small files made of bytes, for every test that uploads: one valid file of each type a
// campaign accepts, and files that claim to be one of them and are not. No fixture is
// downloaded or read from disk. Pure: usable from unit, stack and browser tests alike.
import type { AcceptedType } from '../../lib/campaigns/types';

export interface SampleFile {
  /** A file name as a person's computer would give it. */
  name: string;
  /** What the browser would declare. */
  mimeType: AcceptedType;
  /** The three keys are what Playwright's `setInputFiles` takes. */
  buffer: Buffer;
}

const latin = (text: string): Buffer => Buffer.from(text, 'latin1');

/** One box of an ISO media file: its length, its four-letter type, its content. */
function box(type: string, ...content: Buffer[]): Buffer {
  const body = Buffer.concat(content);
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length + 8, 0);
  head.write(type, 4, 'latin1');
  return Buffer.concat([head, body]);
}

/** The first box of an ISO media file: its brand, a version, and the brands it is compatible with. */
const ftyp = (brand: string, ...compatible: string[]): Buffer => box('ftyp', latin(brand), Buffer.from([0, 0, 2, 0]), latin([brand, ...compatible].join('')));

/** A film with a header and no track: complete as a container, with nothing to play. */
function film(brand: string, ...compatible: string[]): Buffer {
  const header = Buffer.alloc(100);
  header.writeUInt32BE(1000, 12); // units a second
  header.writeUInt32BE(1000, 16); // one second long
  header.writeUInt32BE(0x00010000, 20); // normal speed
  header.writeUInt16BE(0x0100, 24); // full volume
  // The identity matrix: shown as it is, neither turned nor scaled.
  header.writeUInt32BE(0x00010000, 36);
  header.writeUInt32BE(0x00010000, 52);
  header.writeUInt32BE(0x40000000, 68);
  header.writeUInt32BE(1, 96); // the number the next track would get
  return Buffer.concat([ftyp(brand, ...compatible), box('moov', box('mvhd', header)), box('mdat', Buffer.alloc(64))]);
}

/** A PDF of one empty page, with the byte positions its table of contents needs. */
function pdf(): Buffer {
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >>'];
  let text = '%PDF-1.4\n';
  const positions = objects.map((object, index) => {
    const at = text.length;
    text += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return at;
  });
  const table = text.length;
  text += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${positions.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('')}`;
  text += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`;
  return latin(text);
}

/** One valid file of each accepted type. The pictures are a few pixels of one colour. */
export const samples: Record<AcceptedType, SampleFile> = {
  'video/mp4': { name: 'episode-12.mp4', mimeType: 'video/mp4', buffer: film('isom', 'mp42') },
  'video/quicktime': { name: 'interview.mov', mimeType: 'video/quicktime', buffer: film('qt  ') },
  'image/jpeg': {
    name: 'guest.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from(
      '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAAIAAgBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAAP/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AP//Z',
      'base64',
    ),
  },
  'image/png': {
    name: 'logo.png',
    mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR42mOU9/7PwMDAxMDAwMDAAAAQNgFtpNpAdAAAAABJRU5ErkJggg==', 'base64'),
  },
  'image/webp': { name: 'cover.webp', mimeType: 'image/webp', buffer: Buffer.from('UklGRh4AAABXRUJQVlA4TBEAAAAvAUAAAAfQpX70v/+BiOh/AAA=', 'base64') },
  'application/pdf': { name: 'brief.pdf', mimeType: 'application/pdf', buffer: pdf() },
};

/** Files whose bytes are none of the six types, whatever they are sent as. */
export const lies = {
  /** A page with a script in it. */
  html: latin('<!doctype html><html><body><script>document.title = "opened"</script></body></html>'),
  /** The start of a ZIP archive — also of an office document or an application package. */
  zip: Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0, 0, 0, 0x08, 0]), Buffer.alloc(54)]),
  /** Sound only, in the container MP4 video uses. */
  audio: Buffer.concat([ftyp('M4A ', 'isom', 'mp42'), box('mdat', Buffer.alloc(32))]),
  /** A phone's picture format, in the same container. */
  heic: Buffer.concat([ftyp('heic', 'mif1'), box('mdat', Buffer.alloc(32))]),
} satisfies Record<string, Buffer>;
