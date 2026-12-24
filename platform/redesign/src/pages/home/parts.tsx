/** Small pieces shared by the homepage's sections. */
import { cx } from '@/ui/kit';

/** A sum in figures, written left to right in both languages: "212,000 ÷ 1,000 × 5.00". */
export function Sum({ children, className = '' }: { children: string; className?: string }) {
  return <span dir="ltr" className={cx('fig whitespace-nowrap font-bold', className)}>{children}</span>;
}
