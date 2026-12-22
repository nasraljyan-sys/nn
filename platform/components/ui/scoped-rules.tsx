import { headers } from 'next/headers';

/**
 * A short, stable name for a set of numbers — used to scope the rules below to one
 * drawing. Two drawings of the same numbers share a name, and the same rules.
 */
export function scopeOf(values: number[]): string {
  let hash = 5381;
  for (const char of values.join(',')) hash = ((hash << 5) + hash + char.charCodeAt(0)) >>> 0;
  return `c${hash.toString(36)}`;
}

/**
 * CSS rules computed from data (a column's height, a bar's width). The Content Security
 * Policy forbids `style` attributes, so such values are written in a style element that
 * carries this response's nonce (proxy.ts). Only numbers computed here may be put in a
 * rule — never text that came from a person.
 */
export async function ScopedRules({ rules }: { rules: string[] }) {
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return <style nonce={nonce}>{rules.join('')}</style>;
}
