import { useTranslations } from 'next-intl';
import type { MissingWord } from '@/lib/errors';

/** What a campaign still lacks before the next step, one line each. Takes the colour around it. */
export function MissingList({ title, words }: { title?: string; words: readonly MissingWord[] }) {
  const t = useTranslations('campaigns.missing');
  if (words.length === 0) return null;
  return (
    <div className="text-small flex flex-col gap-1">
      {title ? <p className="font-semibold">{title}</p> : null}
      <ul className="flex list-disc flex-col gap-0.5 ps-5">
        {words.map((word) => (
          <li key={word}>{t(word)}</li>
        ))}
      </ul>
    </div>
  );
}
