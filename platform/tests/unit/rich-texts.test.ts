import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { messages } from '@/lib/i18n/messages';

/**
 * A part that is code (an amount, a number, a link) goes into a text as a tag: `<amount></amount>`.
 * Written as `{amount}` the page crashes, and only once the line is shown.
 */

type Text = { key: string; ar: string; en: string };

function texts(ar: object, en: object, at: string[] = []): Text[] {
  return Object.entries(ar).flatMap(([name, value]) => {
    const other = (en as Record<string, unknown>)[name];
    const path = [...at, name];
    return typeof value === 'string' ? [{ key: path.join('.'), ar: value, en: String(other) }] : texts(value, other as object, path);
  });
}

const all = texts(messages.ar, messages.en);

/** Every `t.rich('key', { part: () => … })` with the names of the parts that are code. */
function richCalls() {
  const calls: { file: string; key: string; parts: string[] }[] = [];
  for (const root of ['app', 'components']) {
    for (const name of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
      if (!/\.tsx$/.test(name)) continue;
      const file = path.join(root, name);
      const visit = (node: ts.Node) => {
        if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'rich') {
          const [key, values] = node.arguments;
          if (key && values && ts.isStringLiteralLike(key) && ts.isObjectLiteralExpression(values)) {
            const parts = values.properties.flatMap((p) => (ts.isPropertyAssignment(p) && ts.isArrowFunction(p.initializer) ? [p.name.getText()] : []));
            calls.push({ file, key: key.text, parts });
          }
        }
        ts.forEachChild(node, visit);
      };
      visit(ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
    }
  }
  return calls;
}

describe('texts with code inside', () => {
  const calls = richCalls();

  it('finds the calls', () => expect(calls.length).toBeGreaterThan(40));

  it('names each code part as a tag, never as a value', () => {
    const wrong = calls.flatMap(({ file, key, parts }) => {
      const candidates = all.filter((text) => text.key === key || text.key.endsWith(`.${key}`));
      return parts.filter((part) => candidates.length > 0 && candidates.every((text) => [text.ar, text.en].some((words) => words.includes(`{${part}}`)))).map((part) => `${file}: ${key} {${part}}`);
    });
    expect(wrong).toEqual([]);
  });
});
