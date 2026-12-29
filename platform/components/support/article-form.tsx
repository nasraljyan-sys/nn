'use client';

import { useActionState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { saveArticleAction } from '@/lib/support/actions';
import type { Article } from '@/lib/support/narrow';
import { audiences } from '@/lib/support/vocabulary';
import { useAnswer, useFirstError } from '@/components/campaigns/use-answer';
import { Alert } from '@/components/ui/alert';
import { Field, SelectField, TextAreaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';

const shown = ['audience', 'heading_ar', 'heading_en', 'text_ar', 'text_en', 'sort'] as const;
type Name = (typeof shown)[number];

/** Writing a guide, or changing one. Whether anybody reads it is a step of its own. */
export function ArticleForm({ article, nextSort = 0 }: { article?: Article; nextSort?: number }) {
  const t = useTranslations('learning.form');
  const locale = useLocale();
  const [state, action] = useActionState(saveArticleAction, null);
  const { formError, fieldError, valueOf } = useAnswer(state, shown);
  const form = useFirstError(state);
  const saved: Record<Name, string> = {
    audience: article?.audience ?? 'clipper',
    heading_ar: article?.title_ar ?? '',
    heading_en: article?.title_en ?? '',
    text_ar: article?.body_ar ?? '',
    text_en: article?.body_en ?? '',
    sort: String(article?.sort ?? nextSort),
  };
  const field = (name: Name) => ({ name, label: t(name), defaultValue: valueOf(name, saved[name]), error: fieldError(name) });
  // A field takes a new starting value only when it is drawn anew.
  const keyOf = (name: Name) => `${name}:${valueOf(name, saved[name])}`;
  return (
    <form ref={form} action={action} noValidate className="flex min-w-0 flex-col">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="article_id" value={article?.id ?? ''} />
      <div className="flex min-w-0 flex-col gap-5 p-4 md:p-5">
        {state?.ok ? <Alert tone="ok">{t('saved')}</Alert> : null}
        {formError ? <Alert tone="no">{formError}</Alert> : null}
        <div className="grid grid-cols-[minmax(0,1fr)_112px] gap-4 border-b border-line-soft pb-5 md:grid-cols-[minmax(0,240px)_minmax(0,200px)]">
          <SelectField key={keyOf('audience')} {...field('audience')} options={audiences.map((value) => ({ value, label: t(`audiences.${value}`) }))} />
          <Field key={keyOf('sort')} {...field('sort')} hint={t('sortHint')} dir="ltr" inputMode="numeric" maxLength={4} required />
        </div>
        {/* The two languages beside each other, so that a translation is read against its text. */}
        <div className="grid min-w-0 gap-5 md:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-4">
            <Field key={keyOf('heading_ar')} {...field('heading_ar')} dir="rtl" lang="ar" maxLength={160} required />
            <TextAreaField key={keyOf('text_ar')} {...field('text_ar')} hint={t('textHint')} dir="rtl" lang="ar" maxLength={20000} rows={14} required />
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <Field key={keyOf('heading_en')} {...field('heading_en')} optionalLabel={t('optional')} dir="ltr" lang="en" maxLength={160} />
            <TextAreaField key={keyOf('text_en')} {...field('text_en')} hint={t('textHintEn')} optionalLabel={t('optional')} dir="ltr" lang="en" maxLength={20000} rows={14} />
          </div>
        </div>
      </div>
      {/* On phones and tablets the button stays above the bar at the bottom, whichever language is being written. */}
      <div className="sticky bottom-[calc(60px+env(safe-area-inset-bottom))] z-20 flex rounded-b-card border-t border-line bg-surface p-3 md:px-5 lg:static">
        <SubmitButton pendingLabel={t('saving')} className="max-md:flex-1">
          {t(article ? 'save' : 'create')}
        </SubmitButton>
      </div>
    </form>
  );
}
