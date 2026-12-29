import type { MetadataRoute } from 'next';
import { messages } from '@/lib/i18n/messages';

/** What a phone needs to put the site on its home screen: the name and the picture. It opens in the browser as any page does. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: messages.ar.meta.title,
    short_name: messages.ar.meta.title,
    description: messages.ar.meta.description,
    lang: 'ar',
    dir: 'rtl',
    start_url: '/',
    display: 'browser',
    icons: [192, 512].map((size) => ({ src: `/media/icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png' })),
  };
}
