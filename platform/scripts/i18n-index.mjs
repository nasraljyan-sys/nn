// Writes lib/i18n/messages/index.ts from the section files in lib/i18n/messages/ar and /en.
//
// Each section of the interface keeps its texts in its own pair of files
// (ar/<section>.json and en/<section>.json). This script lists them in one typed module,
// so a key that does not exist is a compile error. Run it after adding or removing a
// section file:
//
//   npm run i18n:index
//
// `npm run check:conventions` fails when the written file is out of date.

import { readdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const messagesDir = path.join(root, 'lib', 'i18n', 'messages');
export const indexFile = path.join(messagesDir, 'index.ts');
export const locales = ['ar', 'en'];

/** A section's file name is also its key in the interface: letters and digits, starting with a lower-case letter. */
const sectionName = /^[a-z][A-Za-z0-9]*$/;

export async function sectionsOf(locale) {
  const names = (await readdir(path.join(messagesDir, locale))).filter((name) => name.endsWith('.json')).map((name) => name.slice(0, -5));
  for (const name of names) {
    if (!sectionName.test(name)) throw new Error(`messages/${locale}/${name}.json: a section file is named like "campaigns" or "fieldErrors"`);
  }
  return names.sort();
}

/** The text the index file must have for the section files that exist now. */
export async function renderIndex() {
  const lists = await Promise.all(locales.map(sectionsOf));
  const [first, ...rest] = lists;
  for (const [i, list] of rest.entries()) {
    if (list.join() !== first.join()) {
      throw new Error(`messages/${locales[0]} and messages/${locales[i + 1]} do not hold the same section files`);
    }
  }
  const imports = locales.flatMap((locale) => first.map((section) => `import ${locale}_${section} from './${locale}/${section}.json';`));
  const object = (locale) => `  ${locale}: {\n${first.map((section) => `    ${section}: ${locale}_${section},`).join('\n')}\n  },`;
  return [
    '// Written by `npm run i18n:index` from the section files in ./ar and ./en. Do not edit by hand.',
    ...imports,
    '',
    'export const messages = {',
    ...locales.map(object),
    '};',
    '',
  ].join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const text = await renderIndex();
  const current = await readFile(indexFile, 'utf8').catch(() => '');
  if (current === text) {
    console.log('messages index is up to date');
  } else {
    // Written beside the file and moved into place, so nobody reads half of it.
    const draft = `${indexFile}.${process.pid}.tmp`;
    await writeFile(draft, text);
    await rename(draft, indexFile);
    console.log('messages index written');
  }
}
