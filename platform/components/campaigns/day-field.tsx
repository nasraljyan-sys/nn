import { useTranslations } from 'next-intl';
import { Field } from '@/components/ui/field';

/**
 * Choosing a day. The browser's own calendar, and under it always the same sentence: a day
 * here is a day in Riyadh, wherever the person sits (lib/dates.ts turns it into a moment).
 */
export function DayField({
  hint,
  ...field
}: {
  name: string;
  label: string;
  /** `YYYY-MM-DD`, as `riyadhDayOf` gives it. */
  defaultValue?: string;
  min?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  /** When the same name is on the page twice. */
  id?: string;
}) {
  const t = useTranslations('campaignParts.day');
  return <Field {...field} type="date" hint={hint ? `${hint} ${t('riyadh')}` : t('riyadh')} />;
}
