// Photographs the pictures of /dev/share into files: the picture a shared link carries in each
// language, and the icons of a phone's home screen. Run it after a change to the logo or the colours,
// with the application running anywhere but in production (there the page does not exist):
//
//   npm run build && npm start     then, in another terminal:     npm run share-images

import path from 'node:path';
import { chromium } from '@playwright/test';

const root = path.join(import.meta.dirname, '..');
const origin = process.env.APP_ORIGIN ?? 'http://127.0.0.1:3000';
const media = (name) => path.join(root, 'public', 'media', name);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1300, height: 1000 } });
const take = (name, file) => page.locator(`[data-picture="${name}"]`).screenshot({ path: file, animations: 'disabled' });
for (const [language, address] of [['ar', '/dev/share'], ['en', '/en/dev/share']]) {
  await page.goto(`${origin}${address}`);
  await page.evaluate(() => document.fonts.ready);
  await take('share', media(`share-${language}.png`));
}
for (const size of [192, 512]) await take(`icon-${size}`, media(`icon-${size}.png`));
await take('icon-180', path.join(root, 'app', 'apple-icon.png'));
await browser.close();
console.log('share-ar.png, share-en.png, icon-192.png, icon-512.png and apple-icon.png written');
