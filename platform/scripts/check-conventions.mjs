// Conventions that are cheap to check by machine and expensive to find by eye.
// docs/specs/DESIGN-SYSTEM.md §2–3 and MASTER-BUILD-PROMPT §4 (rules 16–19).
//
//   1. logical CSS only — no physical left/right, so one stylesheet serves RTL and LTR
//   2. no colour literal outside app/globals.css — design tokens only
//   3. no Arabic text inside components — every string lives in the message files
//   4. Arabic and English message files have exactly the same keys

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDirs = ['app', 'components', 'lib'];
const problems = [];

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

const physicalClass =
  /(?<![\w-])-?(?:ml|mr|pl|pr|left|right|border-l|border-r|rounded-l|rounded-r|rounded-tl|rounded-tr|rounded-bl|rounded-br|scroll-ml|scroll-mr|scroll-pl|scroll-pr)-(?:\[|\d|px|auto|full)|(?<![\w-])(?:text-left|text-right|float-left|float-right|clear-left|clear-right|border-l|border-r)(?![\w-])/;
const physicalCss =
  /(?:margin|padding|border)-(?:left|right)\b|(?<![\w-])(?:left|right)\s*:|text-align\s*:\s*(?:left|right)|float\s*:\s*(?:left|right)/;
const colourLiteral = /#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch)\(/;
const arabic = /[\u0600-\u06FF]/;

function stripComments(code) {
  return code.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:])\/\/.*$/gm, '$1');
}

for (const dir of sourceDirs) {
  for (const file of await walk(path.join(root, dir))) {
    const rel = path.relative(root, file);
    const isCode = /\.(tsx?|css)$/.test(file);
    if (!isCode) continue;
    const lines = stripComments(await readFile(file, 'utf8')).split('\n');
    lines.forEach((line, index) => {
      const where = `${rel}:${index + 1}`;
      if (/\.tsx?$/.test(file) && physicalClass.test(line)) problems.push(`${where}  physical direction class — use ms-/me-/ps-/pe-/start-/end-`);
      if (/\.css$/.test(file) && physicalCss.test(line)) problems.push(`${where}  physical CSS property — use the logical one (inline-start/end)`);
      if (rel !== path.join('app', 'globals.css') && colourLiteral.test(line)) problems.push(`${where}  colour literal — use a design token`);
      if (/\.tsx?$/.test(file) && arabic.test(line)) problems.push(`${where}  Arabic text in code — move it to lib/i18n/messages`);
    });
  }
}

function keysOf(value, prefix = '') {
  return Object.entries(value).flatMap(([key, child]) =>
    child && typeof child === 'object' ? keysOf(child, `${prefix}${key}.`) : [`${prefix}${key}`],
  );
}
const messagesDir = path.join(root, 'lib', 'i18n', 'messages');
const ar = new Set(keysOf(JSON.parse(await readFile(path.join(messagesDir, 'ar.json'), 'utf8'))));
const en = new Set(keysOf(JSON.parse(await readFile(path.join(messagesDir, 'en.json'), 'utf8'))));
for (const key of ar) if (!en.has(key)) problems.push(`messages  "${key}" is missing in en.json`);
for (const key of en) if (!ar.has(key)) problems.push(`messages  "${key}" is missing in ar.json`);

if (problems.length > 0) {
  console.error(`${problems.length} convention problem(s):\n` + problems.map((p) => `  ${p}`).join('\n'));
  process.exit(1);
}
console.log(`conventions ok: ${ar.size} message keys in both languages, no physical CSS, no colour literals, no inline Arabic`);
