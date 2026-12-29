// Which message sections does the browser need, route group by route group?
//
// A page sends its texts to the browser through NextIntlClientProvider. Sending every section made
// each page carry the texts of all the others, so each group's layout names only its own
// (lib/i18n/client-sections.ts). This walks the imports of every page and collects the sections
// read by code that runs in the browser: a file marked 'use client', and whatever it imports.
// `tests/unit/client-messages.test.ts` holds the named lists to it.
//
//   node scripts/client-messages.mjs        prints the sections of each group

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) yield* walk(full);
    else if (/\.tsx?$/.test(name)) yield full;
  }
}

function resolve(from, spec) {
  const base = spec.startsWith('@/') ? path.join(root, spec.slice(2)) : spec.startsWith('.') ? path.resolve(path.dirname(from), spec) : null;
  if (!base) return null;
  return [base, `${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), path.join(base, 'index.tsx')].find((p) => existsSync(p) && statSync(p).isFile()) ?? null;
}

const files = new Map();
function read(file) {
  let info = files.get(file);
  if (!info) {
    const code = readFileSync(file, 'utf8');
    const imports = [...code.matchAll(/(?:from|import)\s*\(?\s*'([^']+)'/g)].map((m) => resolve(file, m[1])).filter(Boolean);
    const sections = [...code.matchAll(/useTranslations\(\s*(?:'([^']*)')?/g)].map((m) => m[1] ?? '*');
    info = {
      client: /^\s*(?:\/\*[\s\S]*?\*\/\s*|\/\/.*\n\s*)*['"]use client['"]/.test(code),
      server: /^\s*(?:\/\*[\s\S]*?\*\/\s*|\/\/.*\n\s*)*['"]use server['"]/.test(code),
      imports,
      sections,
    };
    files.set(file, info);
  }
  return info;
}

/** The sections read in the browser by the pages under `folder` (a path inside app/[locale]). */
export function clientSections(folder) {
  const start = path.join(root, 'app', '[locale]', folder);
  const entries = statSync(start).isDirectory() ? [...walk(start)] : [start];
  const seen = new Set();
  const found = new Set();
  const visit = (file, inBrowser) => {
    const info = read(file);
    const browser = inBrowser || info.client;
    // A server action's body never reaches the browser.
    if (info.server) return;
    const key = `${browser ? 'b' : 's'}:${file}`;
    if (seen.has(key)) return;
    seen.add(key);
    if (browser) for (const s of info.sections) found.add(s);
    for (const next of info.imports) visit(next, browser);
  };
  for (const file of entries) visit(file, false);
  return [...found].sort();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const groups = process.argv.slice(2).length ? process.argv.slice(2) : ['layout.tsx', 'not-found.tsx', '[...rest]', '(auth)', '(site)', '(panel)/error.tsx', '(panel)/account', '(panel)/admin', '(panel)/brand', '(panel)/clipper', '(dev)'];
  for (const g of groups) console.log(`${g}: ${clientSections(g).join(' ')}`);
}
