import type { ComponentProps } from 'react';
import { AmountField, Field } from '@/components/ui/field';

type Props = Omit<ComponentProps<typeof Field>, 'type'>;

/** A percentage, typed as text and read on the server: 12.5 or the same in Arabic digits. */
export function PercentField(props: Props) {
  return <AmountField {...props} currency="%" />;
}

/** A whole number: days, views. Text rather than `type="number"`, which refuses Arabic digits. */
export function WholeNumberField({ className = '', ...props }: Props) {
  return <Field inputMode="numeric" autoComplete="off" {...props} dir="ltr" className={`[&_input]:num rtl:[&_input]:text-end ${className}`} />;
}
