import type { AcceptedType, UploadRules } from './types';
import { acceptedTypes } from './vocabulary';

/**
 * What a campaign's file is, told from its own first bytes. The type a browser declares is
 * only a claim — storage writes it down without looking inside — so the server decides from
 * the bytes, and registers what it recognised (lib/campaigns/uploads.ts).
 *
 * Recognising a file says nothing about whether it is harmless: files are only ever offered
 * as downloads, never shown inside the application.
 *
 * Pure: no server import. The uploader uses the class and the extension of a type.
 */

/** The private bucket every campaign file lives in. Never taken from a caller. */
export const CAMPAIGN_BUCKET = 'campaign-assets';

/** The private bucket of the proofs of view readings: a screenshot or a screen recording. */
export const PROOF_BUCKET = 'view-proofs';

/** The only buckets the server's key is used on. */
export const isUploadBucket = (bucket: string): bucket is typeof CAMPAIGN_BUCKET | typeof PROOF_BUCKET => bucket === CAMPAIGN_BUCKET || bucket === PROOF_BUCKET;

/** How many of a file's first bytes `recogniseFileType` needs. */
export const HEAD_BYTES = 32;

export { acceptedTypes };

export type FileClass = keyof UploadRules['limits_mb'];

const kinds: Record<AcceptedType, { class: FileClass; extension: string }> = {
  'video/mp4': { class: 'video', extension: 'mp4' },
  'video/quicktime': { class: 'video', extension: 'mov' },
  'image/jpeg': { class: 'image', extension: 'jpg' },
  'image/png': { class: 'image', extension: 'png' },
  'image/webp': { class: 'image', extension: 'webp' },
  'application/pdf': { class: 'document', extension: 'pdf' },
};

const kindOf = (mime: string) => {
  const type = acceptedTypes.find((accepted) => accepted === mime);
  return type === undefined ? null : kinds[type];
};

/** The class whose size limit applies to a type (`upload_rules().limits_mb`), or null for a type that is not accepted. */
export function classOfMime(mime: string): FileClass | null {
  return kindOf(mime)?.class ?? null;
}

export function extensionOfMime(mime: string): string | null {
  return kindOf(mime)?.extension ?? null;
}

const uploadPath = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** `<campaign id>/<id>`, or `<clip id>/<id>` for a proof: the only names an upload has. */
export function isUploadPath(path: string): boolean {
  return uploadPath.test(path);
}

const startsWith = (head: Uint8Array, bytes: readonly number[]): boolean => head.length >= bytes.length && bytes.every((byte, index) => head[index] === byte);

/** Four bytes as text, one character a byte. Shorter than four when the head ends before them. */
const word = (head: Uint8Array, at: number): string => String.fromCharCode(...head.subarray(at, at + 4));

const PDF = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG = [0xff, 0xd8, 0xff];

/**
 * The brands of an ISO media file that are MP4 video. "Anything with ftyp" would also let in
 * audio files (M4A) and HEIC pictures, which share the container.
 */
const mp4Brands = ['isom', 'iso2', 'iso4', 'iso5', 'iso6', 'mp41', 'mp42', 'avc1', 'M4V ', 'dash'];
const quicktimeBrand = 'qt  ';

/** One of the six accepted types, or null for anything else — an empty or cut-off head included. */
export function recogniseFileType(bytes: Uint8Array): AcceptedType | null {
  const head = bytes.subarray(0, HEAD_BYTES);
  if (startsWith(head, PDF)) return 'application/pdf';
  if (startsWith(head, PNG)) return 'image/png';
  if (startsWith(head, JPEG)) return 'image/jpeg';
  if (word(head, 0) === 'RIFF' && word(head, 8) === 'WEBP') return 'image/webp';
  if (word(head, 4) === 'ftyp') {
    const brand = word(head, 8);
    if (brand === quicktimeBrand) return 'video/quicktime';
    if (mp4Brands.includes(brand)) return 'video/mp4';
  }
  return null;
}

/** The name of a download whose content has no title, or a title without a letter or a digit. */
const FALLBACK_NAME = 'file';
const MAX_NAME = 80;

/**
 * The name a file is downloaded under: its title kept to letters, digits, spaces, `-` and
 * `_`, and the extension of what the file really is. An extension typed in the title goes
 * first, so "episode.mp4" does not become "episodemp4.mp4".
 */
export function downloadName(title: string | null, mime: string): string {
  const cleaned = (title ?? '')
    .normalize('NFC')
    .trim()
    .replace(/\.(?:mp4|m4v|mov|jpe?g|png|webp|pdf)$/i, '')
    .replace(/\s+/g, ' ')
    .replace(/[^\p{L}\p{N} _-]/gu, '');
  // Cut by characters, not by code units, so that no letter is left in half.
  const name = [...cleaned.trim()].slice(0, MAX_NAME).join('').trim();
  const extension = extensionOfMime(mime);
  return `${/[\p{L}\p{N}]/u.test(name) ? name : FALLBACK_NAME}${extension === null ? '' : `.${extension}`}`;
}
