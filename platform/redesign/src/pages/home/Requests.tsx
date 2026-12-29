import { useState, type FormEvent, type ReactNode } from 'react';
import { useApp } from '@/app/state';
import { PLATFORM, type Platform } from '@/data/demo';
import { Icon, PlatformIcon, type IconName } from '@/ui/icons';
import { Button, buttonClass, cx, Dialog, Field, Input, Tag, Textarea } from '@/ui/kit';
import { scrollToId } from './motion';

/* The two requests a visitor can send. In the preview they stop at the confirmation: nothing is sent or kept. */

const PLATFORMS: Platform[] = ['tiktok', 'instagram', 'youtube'];
const ACCOUNT = /^(https?:\/\/)?(www\.|m\.|vm\.)?(tiktok\.com|instagram\.com|youtube\.com|youtu\.be)\/\S+$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Done({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  const { t } = useApp();
  return (
    <div role="status" className="grid gap-4">
      <div className="flex items-center gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-control bg-blue-600 text-surface"><Icon name="check" size={22} strokeWidth={2.4} /></span><p className="d-2">{title}</p><Tag className="ms-auto text-muted">{t('معاينة', 'Preview')}</Tag></div>
      <p className="text-muted">{body}</p>
      {children}
      <p className="text-micro text-muted">{t('هذه معاينة: لم يُرسل شيء ولم يُحفظ شيء مما كتبت.', 'This is a preview: nothing you wrote was sent or kept.')}</p>
    </div>
  );
}
function Alert({ id, children }: { id: string; children: ReactNode }) { return <p id={id} className="text-micro font-semibold text-no-fg">{children}</p>; }
/** Sends the reader to the first field that needs them. */
const toFirstError = (form: HTMLFormElement) => requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());

/** «انضم ككليبر»: an application the team reviews, never a way straight into the dashboard. */
export function JoinButton({ className = buttonClass('outlineWhite', 'lg') }: { className?: string }) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={className}>{t('انضم ككليبر', 'Join as a clipper')}</button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('طلب الانضمام ككليبر', 'Apply as a clipper')}><Join onClose={() => setOpen(false)} /></Dialog>
    </>
  );
}
function Join({ onClose }: { onClose: () => void }) {
  const { t, p, href, motion } = useApp();
  const [f, setF] = useState({ name: '', city: '', link: '', on: [] as Platform[], adult: false });
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);
  const e = {
    name: f.name.trim() ? undefined : t('اكتب اسمك.', 'Write your name.'),
    city: f.city.trim() ? undefined : t('اكتب مدينتك.', 'Write your city.'),
    link: ACCOUNT.test(f.link.trim()) ? undefined : t('الصق رابط حسابك على تيك توك أو إنستغرام أو يوتيوب.', 'Paste the link to your TikTok, Instagram or YouTube account.'),
    on: f.on.length ? undefined : t('اختر منصة واحدة على الأقل.', 'Pick at least one platform.'),
    adult: f.adult ? undefined : t('الانضمام لمن أتمّ 18 سنة.', 'You must be 18 or older to join.'),
  };
  const submit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (Object.values(e).some(Boolean)) { setTried(true); toFirstError(ev.currentTarget); } else setSent(true);
  };
  const flip = (k: Platform) => setF({ ...f, on: f.on.includes(k) ? f.on.filter((x) => x !== k) : [...f.on, k] });

  if (sent) {
    const steps: [IconName, string, string][] = [
      ['inbox', t('وصل طلبك', 'Your application is in'), t('تستطيع تعديله ما دام قيد المراجعة.', 'You can edit it while it is under review.')],
      ['eye', t('يراجعه شخص من الفريق', 'A person on the team reviews it'), t('يفتح حساباتك ويشاهد مقاطعك، ويتأكد أن الحساب لك.', 'They open your accounts, watch your clips and check that the account is yours.')],
      ['bell', t('يصلك القرار في لوحتك', 'The decision reaches your dashboard'), t('عند القبول تُفتح لك الحملات. وعند الرفض ترى ملاحظة الفريق وتستطيع التقديم من جديد.', 'If accepted, campaigns open to you. If not, you see the team’s note and can apply again.')],
    ];
    return (
      <Done title={t('وصل طلبك', 'We have your application')} body={t(`شكراً يا ${f.name.trim()}. لا تُفتح لك الحملات قبل قبول الطلب، وهذا ما يحدث الآن:`, `Thank you, ${f.name.trim()}. Campaigns open to you only after you are accepted. This is what happens next:`)}>
        <ol className="grid gap-3.5 rounded-card bg-paper p-4">
          {steps.map(([icon, a, b], i) => <li key={a} className="flex gap-3"><Icon name={icon} size={20} className={cx('mt-1', i ? 'text-muted' : 'text-blue-600')} /><span><span className="block font-semibold">{a}</span><span className="block text-small text-muted">{b}</span></span></li>)}
        </ol>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => { onClose(); setTimeout(() => scrollToId('campaigns', motion), 60); }}>{t('تصفّح الحملات المفتوحة', 'Browse open campaigns')}</Button>
          <a href={href('clipper')} onClick={onClose} className={buttonClass('secondary')}>{t('شاهد لوحة كليبر مقبول', 'See an accepted clipper’s dashboard')}</a>
        </div>
      </Done>
    );
  }
  return (
    <form noValidate onSubmit={submit} className="grid gap-4">
      <p className="text-small text-muted">{t('الانضمام بطلب يراجعه شخص من الفريق. اكتب ما يحتاجه ليقرر.', 'You join by an application that a person on the team reviews. Tell them what they need to decide.')}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('الاسم', 'Name')} error={tried ? e.name : undefined}>{(a) => <Input {...a} data-autofocus autoComplete="name" value={f.name} onChange={(x) => setF({ ...f, name: x.target.value })} />}</Field>
        <Field label={t('المدينة', 'City')} error={tried ? e.city : undefined}>{(a) => <Input {...a} autoComplete="address-level2" value={f.city} onChange={(x) => setF({ ...f, city: x.target.value })} />}</Field>
      </div>
      <Field label={t('رابط حسابك', 'Link to your account')} hint={t('الحساب الذي تنشر منه مقاطعك.', 'The account you post your clips from.')} error={tried ? e.link : undefined}>{(a) => <Input {...a} type="url" inputMode="url" dir="ltr" placeholder="https://www.tiktok.com/@name" value={f.link} onChange={(x) => setF({ ...f, link: x.target.value })} />}</Field>
      <fieldset className="grid gap-1.5" aria-describedby={tried && e.on ? 'join-on' : undefined}>
        <legend className="mb-1.5 text-small font-semibold">{t('المنصات التي تنشر عليها', 'Platforms you post on')}</legend>
        <div className="flex flex-wrap gap-2">
          {PLATFORMS.map((k, i) => { const on = f.on.includes(k); return (
            <label key={k} className={cx('inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control px-3.5 text-small font-semibold ring-inset transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus', on ? 'bg-ink text-surface' : 'ring-1 ring-line hover:bg-line-soft')}>
              <input type="checkbox" className="sr-only" checked={on} aria-invalid={(tried && !!e.on && i === 0) || undefined} onChange={() => flip(k)} /><PlatformIcon name={k} size={15} />{p(PLATFORM[k])}{on && <Icon name="check" size={16} strokeWidth={2.4} />}
            </label>); })}
        </div>
        {tried && e.on && <Alert id="join-on">{e.on}</Alert>}
      </fieldset>
      <div className="grid gap-1">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-small font-semibold"><input type="checkbox" className="size-5 shrink-0 accent-blue-600" checked={f.adult} aria-invalid={(tried && !!e.adult) || undefined} aria-describedby={tried && e.adult ? 'join-age' : undefined} onChange={(x) => setF({ ...f, adult: x.target.checked })} />{t('أقرّ أن عمري 18 سنة أو أكثر.', 'I confirm that I am 18 or older.')}</label>
        {tried && e.adult && <Alert id="join-age">{e.adult}</Alert>}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><Button type="submit" s="lg">{t('أرسل الطلب', 'Send the application')}</Button><span className="text-micro text-muted">{t('معاينة: لا يُرسل شيء خارج هذه الصفحة.', 'Preview: nothing leaves this page.')}</span></div>
    </form>
  );
}

/** «تواصل معنا»: the page the answers point to, as a dialog in the preview. */
export function ContactButton({ className }: { className: string }) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={className}>{t('تواصل معنا', 'Contact us')}</button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('تواصل معنا', 'Contact us')}><Contact onClose={() => setOpen(false)} /></Dialog>
    </>
  );
}
function Contact({ onClose }: { onClose: () => void }) {
  const { t } = useApp();
  const [f, setF] = useState({ name: '', email: '', text: '' });
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);
  const e = {
    name: f.name.trim() ? undefined : t('اكتب اسمك.', 'Write your name.'),
    email: EMAIL.test(f.email.trim()) ? undefined : t('اكتب بريداً صحيحاً مثل name@example.com', 'Write a valid address, such as name@example.com'),
    text: f.text.trim() ? undefined : t('اكتب رسالتك.', 'Write your message.'),
  };
  const submit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (Object.values(e).some(Boolean)) { setTried(true); toFirstError(ev.currentTarget); } else setSent(true);
  };
  if (sent) return <Done title={t('وصلت رسالتك', 'Your message arrived')} body={t('يقرؤها شخص من الفريق، ونرد عليك على بريدك.', 'A person on the team reads it, and we reply to your email.')}><div><Button onClick={onClose}>{t('أغلق', 'Close')}</Button></div></Done>;
  return (
    <form noValidate onSubmit={submit} className="grid gap-4">
      <p className="text-small text-muted">{t('اكتب لنا وسيصل طلبك لفريق الوكالة. نرد عليك على بريدك.', 'Write to us and your message reaches the agency team. We reply by email.')}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('الاسم', 'Name')} error={tried ? e.name : undefined}>{(a) => <Input {...a} data-autofocus autoComplete="name" value={f.name} onChange={(x) => setF({ ...f, name: x.target.value })} />}</Field>
        <Field label={t('البريد الإلكتروني', 'Email')} error={tried ? e.email : undefined}>{(a) => <Input {...a} type="email" dir="ltr" autoComplete="email" value={f.email} onChange={(x) => setF({ ...f, email: x.target.value })} />}</Field>
      </div>
      <Field label={t('رسالتك', 'Your message')} error={tried ? e.text : undefined}>{(a) => <Textarea {...a} value={f.text} onChange={(x) => setF({ ...f, text: x.target.value })} />}</Field>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><Button type="submit" s="lg">{t('أرسل الرسالة', 'Send the message')}</Button><span className="text-micro text-muted">{t('معاينة: لا يُرسل شيء خارج هذه الصفحة.', 'Preview: nothing leaves this page.')}</span></div>
    </form>
  );
}
