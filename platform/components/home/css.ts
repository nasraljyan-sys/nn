type Value = string | number | undefined;

/**
 * Sizes and positions that are worked out as the page runs, set through the element's own
 * `style` object. A `style` attribute in the served HTML would be refused by the content
 * security policy (proxy.ts); this is allowed, and needs no exception there.
 *
 *   <div ref={css({ width: `${share}%` })} />
 *
 * Plain numbers are pixels, names starting with `--` are custom properties, and `undefined`
 * clears. What is above the fold uses classes instead, so nothing moves when the page wakes up.
 *
 * Only what changed since the last render is written, the way React treats its own `style`:
 * an animation that has moved the element since then is left alone.
 */
export const css = (style: Record<string, Value>) => (element: HTMLElement | SVGElement | null) => {
  if (!element) return;
  const last = written.get(element) ?? {};
  written.set(element, last);
  for (const [name, value] of Object.entries(style)) {
    const text = value === undefined ? '' : typeof value === 'number' && !UNITLESS.has(name) ? `${value}px` : String(value);
    if (last[name] === text) continue;
    last[name] = text;
    if (name.startsWith('--')) element.style.setProperty(name, text);
    else (element.style as unknown as Record<string, string>)[name] = text;
  }
};
const written = new WeakMap<Element, Record<string, string>>();
const UNITLESS = new Set(['opacity', 'strokeDashoffset', 'zIndex', 'scale', 'flex', 'flexGrow', 'lineHeight', 'fontWeight', 'order']);

/** Several refs on one element. */
export const refs = <T extends Element>(...all: Array<((element: T | null) => void) | { current: T | null } | null>) => (element: T | null) => {
  for (const one of all) {
    if (typeof one === 'function') one(element);
    else if (one) one.current = element;
  }
};
