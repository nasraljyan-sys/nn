import { useApp } from '@/app/state';
import { campaign, campaigns, CATEGORY, clips, PLATFORM, type Campaign } from '@/data/demo';
import { formatCount } from '@/data/rules';
import { Icon } from '@/ui/icons';
import { cx, DemoTag } from '@/ui/kit';
import { useViewer } from '@/video/viewer';
import { Head, phoneWide, Rail, Rolling, Section, TileLink } from './base';

const SHOWN: { id: string; img: string; alt: [string, string]; at?: string }[] = [
  { id: 'duha', img: 'wide', alt: ['مضيف وضيف يتحدثان على طاولة بودكاست', 'A host and a guest talking at a podcast table'], at: '50% 40%' },
  { id: 'league', img: 'w-football', alt: ['كرة في الهواء أمام المرمى في ملعب ليلي', 'A ball in the air in front of a goal at night'] },
  { id: 'corner', img: 'w-burger', alt: ['برجر بطبقاته وبجانبه علبة بطاطس', 'A layered burger beside a box of fries'] },
  { id: 'dunes', img: 'w-desert', alt: ['سيارة دفع رباعي على كثبان ساعة الغروب', 'An off-road car on dunes at sunset'] },
];
/** «19 مقطعاً» و«7 مقاطع»: the counted noun follows its number. */
const clipsAr = (n: number) => (n === 1 ? 'مقطع واحد' : n === 2 ? 'مقطعان' : `${n} ${n % 100 >= 3 && n % 100 <= 10 ? 'مقاطع' : n % 100 >= 11 ? 'مقطعاً' : 'مقطع'}`);

function Case({ x, img, alt, at }: { x: Campaign; img: string; alt: string; at?: string }) {
  const { t, p, href } = useApp();
  const { open } = useViewer();
  const full = x.id === 'duha'; // the preview holds one complete campaign page; the others open their clips
  const own = clips.filter((c) => c.campaign === x.id && c.status === 'approved').map((c) => c.id);
  const names = x.platforms.map((k) => p(PLATFORM[k].format));
  const on = t(names.join(' و'), names.length > 2 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names.join(' and '));
  const go = 'after:absolute after:inset-0 after:z-10 after:rounded-stage text-start';
  const name = <>{p(x.name)} <span aria-hidden="true" className="text-muted max-[1379px]:hidden">·</span> <span className="whitespace-nowrap max-[1379px]:block"><span className="fig font-bold!">{formatCount(x.views)}</span> {t('مشاهدة معتمدة', 'approved views')}</span></>;
  return (
    <article className="group relative grid gap-4 md:gap-5">
      <div className="relative aspect-video overflow-hidden rounded-stage bg-blue-100">
        <img src={`./media/${img}.jpg`} alt={alt} width={1280} height={720} loading="lazy" className="size-full object-cover transition-transform duration-700 ease-out-soft group-hover:scale-[1.035]" style={{ objectPosition: at }} />
        <span className="absolute start-3 top-3 rounded-chip bg-surface px-2.5 py-1 text-[13px] font-semibold text-ink md:start-4 md:top-4">{p(CATEGORY[x.category])}</span>
        <span aria-hidden="true" className="absolute end-3 bottom-3 inline-flex min-h-9 items-center gap-2 rounded-control bg-ink/85 px-3 text-[13px] font-semibold text-surface ring-1 ring-surface/25 transition-colors group-hover:bg-blue-600 md:end-4 md:bottom-4"><Icon name={full ? 'arrow' : 'play'} size={15} />{full ? t('افتح الحملة', 'Open the campaign') : t('شاهد مقطعاً منها', 'Watch one of its clips')}</span>
      </div>
      <div className="grid gap-1.5">
        <h3 className="h-item lg:text-[22px]!">{full ? <a href={href('campaign')} className={go}>{name}</a> : <button type="button" aria-haspopup="dialog" onClick={() => open(own[0]!, own)} className={go}>{name}</button>}</h3>
        <p className="text-[15px] leading-[1.75] text-muted text-pretty md:text-[16px]">{t(`قُبل ${clipsAr(x.accepted)} من أصل ${x.submitted}، ونشرها الكليبرز على ${on}.`, `${x.accepted} of ${x.submitted} submitted clips were accepted, posted on ${on}.`)}</p>
      </div>
    </article>
  );
}

export function Results() {
  const { t, href } = useApp();
  const sum = (k: 'views' | 'accepted' | 'submitted') => campaigns.reduce((a, x) => a + x[k], 0);
  const views = sum('views'), accepted = sum('accepted'), submitted = sum('submitted');
  const totals = [
    { v: formatCount(views), l: t('مشاهدة معتمدة في ست حملات تجريبية', 'approved views across six demo campaigns') },
    { v: formatCount(accepted), l: t(`من أصل ${clipsAr(submitted)} سلّمها الكليبرز، قُبلت بعد المراجعة`, `clips accepted after review, out of ${submitted} submitted`) },
    { v: `${Math.round((accepted / submitted) * 100)}%`, l: t('من المقاطع المسلّمة قُبلت، وغير المقبول لا يُحسب', 'of submitted clips accepted. The rest do not count') },
  ];
  return (
    <Section id="results">
      {(h) => (
        <div className="shell">
          <Head id={h} badge={t('نماذج حملات', 'Sample campaigns')} title={<>{t('حملات كاملة،', 'Full campaigns,')} <span className="inline-block">{t('من الموجز إلى التسوية', 'from brief to settlement')}</span></>} sub={<>{t('أربع حملات ببيانات تجريبية تريك ما سيظهر لك في حملتك: ما سُلّم من مقاطع، وما قُبل منها، وما اعتُمد من مشاهدات.', 'Four campaigns with demo data, showing what you will see in yours: the clips submitted, the clips accepted and the views approved.')} <DemoTag className="align-[2px]" /></>} />
          <div data-reveal className="mt-10 md:mt-14">
            <Rail label={t('نماذج حملات', 'Sample campaigns')} grid="lg:grid-cols-2 lg:gap-x-14 lg:gap-y-14" item="w-[84%] sm:w-[62%]" items={SHOWN.map((s) => <Case key={s.id} x={campaign(s.id)} img={s.img} alt={t(...s.alt)} {...(s.at ? { at: s.at } : {})} />)} />
          </div>
          <dl data-reveal="children" className="mx-auto mt-14 grid max-w-[980px] gap-9 text-center md:mt-20 md:grid-cols-3 md:gap-8">
            {totals.map((x, i) => (
              <div key={i} className={cx('flex flex-col-reverse items-center justify-end gap-2', i > 0 && 'md:border-s md:border-line')}>
                <dt className="max-w-[24ch] text-[15px] leading-[1.7] text-muted text-balance">{x.l}</dt>
                <dd><Rolling value={x.v} className="text-[34px] md:text-[40px]" /></dd>
              </div>
            ))}
          </dl>
          <div data-reveal className="mt-12 flex justify-center md:mt-16"><TileLink v="outline" href={href('campaign')} className={phoneWide}>{t('افتح حملة كاملة', 'Open a full campaign')}</TileLink></div>
        </div>
      )}
    </Section>
  );
}
