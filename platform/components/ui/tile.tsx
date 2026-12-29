import type { ComponentProps, ReactNode } from 'react';
import { Link } from '@/lib/i18n/navigation';
import { Icon } from './icon';

/*
 * The public site's button and links. The button is a pill with an inset tile that holds the
 * arrow; the tile stretches when the pointer is over it. The dashboards use `buttonClass`.
 */

const cx = (...parts: Array<string | false | undefined>) => parts.filter(Boolean).join(' ');

/** A link that stays in the visitor's language. A jump on the page itself, or an address outside the site, is a plain one. */
export function A({ href = '', ...rest }: ComponentProps<'a'>) {
  if (!href.startsWith('/')) return <a href={href} {...rest} />;
  // Loaded when pressed: a page has dozens of links, and a visitor follows one.
  return <Link href={href} prefetch={false} {...rest} />;
}

export type TileVariant = 'primary' | 'outline' | 'dark';
type TileSize = 'md' | 'lg';
interface TileLook {
  v?: TileVariant;
  s?: TileSize;
  /** The full width of its column, with the words in the middle. */
  wide?: boolean;
}

const look: Record<TileVariant, { body: string; tile: string }> = {
  primary: { body: 'bg-blue-600 text-surface hover:bg-blue-700', tile: 'bg-surface/22' },
  outline: { body: 'bg-surface text-ink ring-1 ring-inset ring-line hover:ring-blue-300', tile: 'bg-blue-600 text-surface' },
  dark: { body: 'bg-surface/12 text-surface ring-1 ring-inset ring-surface/25 hover:bg-surface/20', tile: 'bg-surface text-blue-700' },
};

function tileClass({ v = 'primary', s = 'lg', wide = false }: TileLook): string {
  return cx(
    'group/tile items-center rounded-[13px] p-1 text-start font-semibold transition-[background-color,box-shadow,transform] duration-200 active:scale-[0.98]',
    wide ? 'flex w-full' : 'inline-flex',
    s === 'lg' ? 'min-h-13 text-[16px]' : 'min-h-11 text-[15px]',
    look[v].body,
  );
}

function TileBody({ v = 'primary', s = 'lg', wide = false, children }: TileLook & { children: ReactNode }) {
  const width = s === 'lg' ? 'w-13' : 'w-9';
  return (
    <>
      <span
        className={cx(
          'grid shrink-0 place-items-center self-stretch rounded-[9px] transition-[width] duration-300 ease-out-soft',
          width,
          s === 'lg' ? 'group-hover/tile:w-16' : 'group-hover/tile:w-11',
          look[v].tile,
        )}
      >
        <Icon name="arrow" size={18} flip />
      </span>
      <span className={cx('min-w-0 leading-snug', wide ? 'flex-1 px-3 text-center' : s === 'lg' ? 'ps-4 pe-5' : 'ps-3 pe-3.5')}>{children}</span>
      {wide && <span aria-hidden="true" className={cx('shrink-0', width)} />}
    </>
  );
}

/** On phones the button takes the full column and its words sit in the middle. */
export const phoneWide =
  'max-sm:w-[calc(100vw-32px)] max-sm:[&>span:last-child]:flex-1 max-sm:[&>span:last-child]:ps-3 max-sm:[&>span:last-child]:pe-16 max-sm:[&>span:last-child]:text-center';

export function TileLink({ v, s, wide, className = '', children, ...rest }: TileLook & ComponentProps<'a'>) {
  return (
    <A className={cx(tileClass({ v, s, wide }), className)} {...rest}>
      <TileBody v={v} s={s} wide={wide}>
        {children}
      </TileBody>
    </A>
  );
}

export function TileButton({ v, s, wide, className = '', children, ...rest }: TileLook & ComponentProps<'button'>) {
  return (
    <button type="button" className={cx(tileClass({ v, s, wide }), className)} {...rest}>
      <TileBody v={v} s={s} wide={wide}>
        {children}
      </TileBody>
    </button>
  );
}

/** A text link inside or under a paragraph. */
export function TextLink({ className = '', ...rest }: ComponentProps<'a'>) {
  return (
    <A
      className={cx('font-semibold text-blue-700 underline decoration-blue-300 decoration-1 underline-offset-4 hover:decoration-blue-700', className)}
      {...rest}
    />
  );
}
