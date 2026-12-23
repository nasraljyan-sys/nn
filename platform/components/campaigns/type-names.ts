import type { AcceptedType } from '@/lib/campaigns/types';

/** What people call the accepted file types. The same letters in both languages. */
export const typeNames: Record<AcceptedType, string> = {
  'video/mp4': 'MP4',
  'video/quicktime': 'MOV',
  'image/jpeg': 'JPG',
  'image/png': 'PNG',
  'image/webp': 'WebP',
  'application/pdf': 'PDF',
};

/** Its name, or null for anything else. */
export function typeNameOf(mime: string): string | null {
  return Object.hasOwn(typeNames, mime) ? typeNames[mime as AcceptedType] : null;
}
