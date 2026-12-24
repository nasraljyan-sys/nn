import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useApp } from '@/app/state';
import { Icon } from '@/ui/icons';
import { cx } from '@/ui/kit';
import { Head, phoneWide, Section, TileLink } from './base';
import { Brief, Open, Review, Settled } from './ProcessPieces';

const DWELL = 8000;

/**
 * Four steps, one at a time: picture, words, and a numbered line on the end edge (above them on phones).
 * Under full motion they move on by themselves while the section is on screen, wait while it is hovered,
 * and stop for good once the reader touches anything in it.
 */
export function Process() {
  const { t, href, motion, dir, lang } = useApp();
  const id = useId();
  const [at, setAt] = useState(0);
  const [hands, setHands] = useState(false); // the reader has taken over
  const [seen, setSeen] = useState(false);
  const [over, setOver] = useState(false);
  const [wide, setWide] = useState(() => matchMedia('(min-width: 64rem)').matches);
  const box = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const fills = useRef<(HTMLElement | null)[]>([]);
  const run = useRef<Animation | null>(null);
  const auto = motion === 'full' && !hands;

  useEffect(() => { const m = matchMedia('(min-width: 64rem)'); const on = () => setWide(m.matches); m.addEventListener('change', on); return () => m.removeEventListener('change', on); }, []);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(!!e?.isIntersecting), { rootMargin: '-25% 0px -25% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // The line below the current number fills while its step is shown; when it is full, the next step comes.
  useEffect(() => {
    const el = fills.current[at];
    if (!auto || !el) return;
    const axis = wide ? 'scaleY' : 'scaleX';
    const a = el.animate(at < 3 ? [{ transform: `${axis}(0)` }, { transform: `${axis}(1)` }] : [{ opacity: 0 }, { opacity: 0 }], { duration: DWELL, fill: 'forwards' });
    a.pause();
    a.onfinish = () => setAt((v) => (v + 1) % 4);
    run.current = a;
    return () => { a.onfinish = null; a.cancel(); run.current = null; };
  }, [at, auto, wide]);
  useEffect(() => { if (seen && !over) run.current?.play(); else run.current?.pause(); }, [seen, over, at, auto, wide]);

  const go = (i: number) => { setHands(true); setAt((i + 4) % 4); };
  const key = (e: KeyboardEvent) => {
    const side = dir === 'rtl' ? -1 : 1;
    const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : e.key === 'ArrowRight' ? side : e.key === 'ArrowLeft' ? -side : 0;
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? 3 : d ? (at + d + 4) % 4 : -1;
    if (next < 0) return;
    e.preventDefault();
    go(next);
    tabs.current[next]?.focus();
  };

  const steps: { name: string; text: string; points: [string, string][]; piece: ReactNode }[] = [
    {
      name: t('الموجز', 'The brief'), piece: <Brief />,
      text: t('تخبرنا بالهدف والجمهور والمنصات والميزانية، وتسلّم محتواك الخام. نكتب ذلك كله في موجز واحد.', 'You tell us the goal, the audience, the platforms and the budget, and hand over your raw content. We put all of it into one brief.'),
      points: [[t('شروط المقطع مكتوبة', 'Clip rules in writing'), t('ما يلزم، وما يُمنع، وأين تظهر كلمة «إعلان».', 'What is required, what is not allowed, and where the ad label goes.')], [t('لا إطلاق قبل اعتمادك', 'Nothing launches before you approve'), t('تقرأ السعر والحدود كما هي، ثم توافق عليها أو تطلب تعديلها.', 'You read the rate and the limits as they are, then approve them or ask for changes.')]],
    },
    {
      name: t('فتح الحملة', 'Opening the campaign'), piece: <Open />,
      text: t('بعد تمويل الحملة نفتحها لكليبرز معتمدين. لا ينضم أحد قبل أن يقبل شروطك المكتوبة.', 'Once the campaign is funded, we open it to approved clippers. Nobody joins before accepting your written terms.'),
      points: [[t('كل حساب لصاحبه', 'Every account belongs to its clipper'), t('لا يُقبل مقطع إلا من حساب وثّقنا أنه للكليبر نفسه.', 'We only take clips from an account we have verified as the clipper’s own.')], [t('ترى من انضم', 'You see who joined'), t('المشاركون وما سلّموه من مقاطع أمامك في لوحتك.', 'The people taking part and the clips they submitted are in your dashboard.')]],
    },
    {
      name: t('المراجعة والاحتساب', 'Review and counting'), piece: <Review />,
      text: t('يقرر مراجِع بشري في كل مقطع: قبول، أو طلب تعديل، أو رفض بسبب مكتوب. بعد القبول تُعتمد المشاهدات وتُحتسب المكافأة.', 'A human reviewer decides on every clip: accept it, ask for an edit, or reject it with a written reason. Once a clip is accepted, its views are approved and the reward is counted.'),
      points: [[t('كل رقم بمصدره ووقته', 'Every number has a source and a time'), t('من المنصة حين يتاح ذلك، أو بإدخال المراجِع مع إثباته.', 'From the platform when that is possible, or entered by the reviewer with proof.')], [t('لا تُحتسب مشاهدة مرتين', 'No view is counted twice'), t('نحتسب الزيادة بين قراءتين فقط.', 'We only count the increase between two readings.')]],
    },
    {
      name: t('التقرير والتسوية', 'Report and settlement'), piece: <Settled />,
      text: t('نغلق التسليم وننهي المراجعات والاعتراضات، ثم يصلك التقرير الختامي وتُسوّى الحملة مالياً.', 'We close submissions and finish every review and appeal. Then you get the final report and the campaign is settled.'),
      points: [[t('تكلفة الألف الفعلية', 'The actual cost per thousand'), t('المصروف مقسوماً على المشاهدات المعتمدة.', 'What was spent, divided by the approved views.')], [t('ما لم يُصرف يبقى لك', 'What was not spent stays yours'), t('يُسجَّل المتبقي من ميزانية المكافآت مستحقاً لك.', 'Whatever is left of the rewards budget is recorded as owed to you.')]],
    },
  ];

  return (
    <Section id="process">
      {(h) => (
        <div className="shell">
          <div className="grid items-end gap-x-[clamp(40px,6.8vw,98px)] gap-y-5 lg:grid-cols-2">
            <Head id={h} align="start" className="max-lg:justify-items-center max-lg:text-center" badge={t('طريقة العمل', 'How it works')} title={lang === 'ar' ? 'من حلقتك إلى مشاهدات معتمدة في أربع خطوات' : <>From your episode <span className="lg:whitespace-nowrap">to approved views</span> <span className="lg:whitespace-nowrap">in four steps</span></>} />
            <div data-reveal className="grid justify-items-start gap-6 max-lg:justify-items-center max-lg:text-center lg:pb-2">
              <p className="lead max-w-[52ch] text-balance">{t('كل خطوة تنتهي بشيء مكتوب تراه بنفسك، ولا تبدأ خطوة قبل أن تكتمل التي قبلها.', 'Every step ends with something in writing that you can see, and none starts before the one before it is done.')}</p>
              <TileLink v="outline" href={href('advertiser', 'new')} className={phoneWide}>{t('ابدأ بموجزك', 'Start with your brief')}</TileLink>
            </div>
          </div>

          <div ref={box} data-reveal onPointerDown={() => setHands(true)} onKeyDown={(e) => { if (e.key !== 'Tab') setHands(true); }} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOver(true); }} onPointerLeave={() => setOver(false)} onFocus={(e) => { if ((e.target as HTMLElement).matches(':focus-visible')) setHands(true); }}
            className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-7 lg:mt-20 lg:grid-cols-[minmax(0,1fr)_44px] xl:gap-x-14">
            <div role="tablist" aria-label={t('خطوات الحملة', 'Campaign steps')} aria-orientation={wide ? 'vertical' : 'horizontal'} onKeyDown={key} className="flex items-center lg:col-start-2 lg:row-start-1 lg:flex-col">
              {steps.map((s, i) => (
                <div key={i} role="presentation" className={cx('flex items-center lg:flex-col', i < 3 && 'flex-1')}>
                  <button ref={(el) => { tabs.current[i] = el; }} type="button" role="tab" id={`${id}-t${i}`} aria-selected={i === at} aria-controls={`${id}-p${i}`} tabIndex={i === at ? 0 : -1} onClick={() => go(i)}
                    className={cx('fig grid size-11 shrink-0 pt-0.5 place-items-center rounded-full text-[15px] ring-1 ring-inset transition-colors duration-200', i === at ? 'bg-blue-600 text-surface ring-blue-600' : i < at ? 'bg-blue-100 text-blue-700 ring-blue-300' : 'bg-surface text-muted ring-line hover:text-blue-700 hover:ring-blue-300')}>
                    <span aria-hidden="true">{`0${i + 1}`}</span><span className="sr-only">{`${i + 1}. ${s.name}`}</span>
                  </button>
                  {i < 3 ? (
                    <span aria-hidden="true" className="relative mx-1.5 h-px flex-1 bg-line lg:mx-0 lg:my-1.5 lg:h-auto lg:w-px">
                      <span className={cx('absolute inset-0 bg-blue-300 transition-opacity duration-200', i < at ? 'opacity-100' : 'opacity-0')} />
                      <span ref={(el) => { fills.current[i] = el; }} className={cx('absolute -inset-y-[0.5px] inset-x-0 bg-blue-600 lg:inset-y-0 lg:-inset-x-[0.5px]', wide ? 'origin-top' : 'origin-left rtl:origin-right')} style={{ transform: wide ? 'scaleY(0)' : 'scaleX(0)' }} />
                    </span>
                  ) : <span ref={(el) => { fills.current[i] = el; }} aria-hidden="true" className="opacity-0" />}
                </div>
              ))}
            </div>

            <div className="relative min-w-0">
              <div className="grid grid-cols-[minmax(0,1fr)]">
                {steps.map((s, i) => {
                  const on = i === at;
                  return (
                    <div key={i} role="tabpanel" id={`${id}-p${i}`} aria-labelledby={`${id}-t${i}`} className={cx('col-start-1 row-start-1 grid grid-cols-[minmax(0,1fr)] content-start gap-x-9 gap-y-6 transition-[opacity,visibility] duration-300 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,1fr)] xl:gap-x-12', !on && 'invisible opacity-0')}>
                      <div className={cx('h-[424px] transition-transform max-[380px]:h-[456px] lg:max-xl:h-[468px] xl:h-[436px] duration-500 ease-out-soft', !on && motion === 'full' && 'translate-y-3')}>{s.piece}</div>
                      <div className={cx('transition-transform duration-500 ease-out-soft lg:py-3 xl:max-w-[400px] wide:max-w-[440px]', !on && motion === 'full' && 'translate-y-5')}>
                        <h3 className="font-display text-[clamp(24px,2.3vw,33px)] leading-tight font-bold">{s.name}</h3>
                        <p className="lead mt-3">{s.text}</p>
                        <dl className="mt-6 grid gap-4">{s.points.map(([a, b]) => <div key={a}><dt className="font-display text-[19px] leading-snug font-bold">{a}</dt><dd className="mt-1 text-[15px] leading-7 text-pretty text-muted">{b}</dd></div>)}</dl>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-5 flex items-center justify-end gap-2 xl:absolute xl:end-0 xl:bottom-0 xl:mt-0">
                <button type="button" aria-label={t('الخطوة السابقة', 'Previous step')} onClick={() => go(at - 1)} className={arrow}><Icon name="chevron" size={20} className="rotate-180" /></button>
                <button type="button" aria-label={t('الخطوة التالية', 'Next step')} onClick={() => go(at + 1)} className={arrow}><Icon name="chevron" size={20} /></button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}
const arrow = 'grid size-11 place-items-center rounded-control bg-surface text-ink ring-1 ring-inset ring-line transition-colors hover:text-blue-700 hover:ring-blue-300';
