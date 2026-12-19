// Builds the Arabic blood sugar tracker (30-day full + 7-day free sample)
// Usage: node build.mjs            -> output/*.pdf, previews/*.png, output/*.html
// Edit STORE_URL below (or set STORE_URL env var) to put your store link in the free sample.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
// Playwright is resolved like require() so the globally installed copy is found
const { chromium } = createRequire(import.meta.url)('playwright');
const STORE_URL = process.env.STORE_URL || 'ضع رابط متجرك هنا';
const TITLE = 'دفتر متابعة السكر';

// ---------- fonts ----------
const AR = 'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC';
const LA = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const face = (fam, file, w) => ['arabic', 'latin'].map(s => `@font-face{font-family:'${fam}';font-style:normal;font-weight:${w};font-display:block;src:url('../fonts/${file}-${s}-${w}-normal.woff2') format('woff2');unicode-range:${s === 'arabic' ? AR : LA};}`).join('\n');
const FONTS = [400, 500, 600, 700].map(w => face('Plex', 'ibm-plex-sans-arabic', w)).join('\n') + '\n' +
  [600, 700, 800].map(w => face('Kufi', 'noto-kufi-arabic', w)).join('\n');

// ---------- content ----------
const SLOTS = [
  ['صائم', 'عند الاستيقاظ'],
  ['بعد الفطور', 'بساعتين'],
  ['قبل الغداء', ''],
  ['بعد الغداء', 'بساعتين'],
  ['قبل العشاء', ''],
  ['بعد العشاء', 'بساعتين'],
  ['قبل النوم', ''],
  ['قراءة', 'إضافية'],
];
const POST = new Set([1, 3, 5]);
const DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

const cb = (checked = false) => `<span class="cb${checked ? ' on' : ''}"></span>`;
const cup = (filled = false) => `<svg class="cup${filled ? ' on' : ''}" viewBox="0 0 12 16"><path d="M1.5 1.5h9l-1.2 12.2a1.2 1.2 0 0 1-1.2 1.1H3.9a1.2 1.2 0 0 1-1.2-1.1z"/><path class="w" d="M2.4 6h7.2l-.75 7.6a.8.8 0 0 1-.8.7H4a.8.8 0 0 1-.8-.7z"/></svg>`;
const hand = (t) => t ? `<span class="hand">${t}</span>` : '';

function dayCard(n, ex = null) {
  const r = ex?.readings || [];
  const tm = ex?.times || [];
  return `
  <section class="card day">
    <header class="dhead">
      <div class="dnum"><small>اليوم</small><b>${n}</b></div>
      <div class="date">التاريخ ${hand(ex?.date) || '<span class="dl"></span>'}</div>
      <div class="wk">${DAYS.map(d => `<span class="chip${ex?.weekday === d ? ' on' : ''}">${d}</span>`).join('')}</div>
    </header>
    <table class="rd">
      <thead><tr><th class="lbl"></th>${SLOTS.map((s, i) => `<th class="${POST.has(i) ? 'post' : ''}">${s[0]}${s[1] ? `<small>${s[1]}</small>` : ''}</th>`).join('')}</tr></thead>
      <tbody>
        <tr class="val"><th class="lbl">القراءة</th>${SLOTS.map((_, i) => `<td class="${POST.has(i) ? 'post' : ''}">${hand(r[i])}</td>`).join('')}</tr>
        <tr class="tim"><th class="lbl">الوقت</th>${SLOTS.map((_, i) => `<td class="${POST.has(i) ? 'post' : ''}">${hand(tm[i])}</td>`).join('')}</tr>
      </tbody>
    </table>
    <div class="row2">
      <div class="box meds">
        <h4>الأدوية</h4>
        <div class="checks">${['الصباح', 'الظهر', 'المساء', 'قبل النوم'].map((t, i) => `<label>${cb(ex?.meds?.[i])}${t}</label>`).join('')}</div>
        <div class="fld">الإنسولين / الإبر: ${hand(ex?.insulin) || '<span class="dl s"></span>'} وحدة</div>
      </div>
      <div class="box act">
        <h4>النشاط والماء</h4>
        <div class="fld">المشي / الرياضة: ${hand(ex?.walk) || '<span class="dl s"></span>'} دقيقة</div>
        <div class="water"><span>أكواب الماء</span>${Array.from({ length: 8 }, (_, i) => cup(i < (ex?.water || 0))).join('')}</div>
      </div>
    </div>
    <div class="food">
      <h4>ماذا أكلت؟</h4>
      <div class="meals">${['الفطور', 'الغداء', 'العشاء', 'وجبات خفيفة'].map((t, i) => `<div class="meal"><span>${t}</span>${hand(ex?.food?.[i])}</div>`).join('')}</div>
    </div>
    <div class="feel">
      <div><b>كيف أشعر؟</b>${['ممتاز', 'جيد', 'متعب'].map(t => `<label>${cb(ex?.feel === t)}${t}</label>`).join('')}</div>
      <div><b>هبوط اليوم؟</b><label>${cb(ex && !ex.hypo)}لا</label><label>${cb(ex?.hypo)}نعم</label><span class="mut">ماذا حدث وماذا فعلت:</span><span class="dl f"></span></div>
    </div>
    <div class="note"><b>ملاحظة اليوم:</b> ${hand(ex?.note) || '<span class="dl f"></span>'}</div>
    <div class="note"><span class="dl f"></span></div>
  </section>`;
}

function weekCard(w, from, to) {
  const cols = ['الصائم', 'قبل الأكل', 'بعد الأكل', 'قبل النوم'];
  return `
  <section class="card week">
    <header class="whead"><h3>ملخص الأسبوع ${w}</h3><span class="range">الأيام ${from} – ${to}</span><span class="mut">5 دقائق تكفي</span></header>
    <div class="wgrid">
      <table class="ws">
        <thead><tr><th></th>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead>
        <tbody>${['المتوسط', 'الأعلى', 'الأدنى'].map(r => `<tr><th>${r}</th>${cols.map(() => '<td></td>').join('')}</tr>`).join('')}</tbody>
      </table>
      <div class="wstats">
        <div class="fld">قراءات داخل هدفي: <span class="dl xs"></span> من <span class="dl xs"></span></div>
        <div class="fld">مرات الهبوط: <span class="dl xs"></span></div>
        <div class="fld">الوزن: <span class="dl xs"></span> كغ</div>
        <div class="fld">الضغط: <span class="dl xs"></span> / <span class="dl xs"></span></div>
      </div>
    </div>
    <div class="wq"><b>أكلة أو عادة رفعت السكر:</b><span class="dl f"></span></div>
    <div class="wq"><b>شيء ساعدني هذا الأسبوع:</b><span class="dl f"></span></div>
    <div class="wq"><b>هدفي للأسبوع القادم:</b><span class="dl f"></span></div>
    <div class="wq"><b>سؤال لطبيبي:</b><span class="dl f"></span></div>
  </section>`;
}

function cover(sample) {
  return `
  <div class="cover">
    <svg class="cv-art" viewBox="0 0 420 200">
      ${[40, 70, 100, 130, 160].map(y => `<line x1="0" x2="420" y1="${y}" y2="${y}" class="gl"/>`).join('')}
      <rect x="0" y="92" width="420" height="52" class="band"/>
      <path class="trend" d="M404 38 C 370 30, 350 112, 312 104 S 250 70, 212 118 S 150 136, 112 114 S 52 122, 16 120"/>
      ${[[404, 38], [312, 104], [212, 118], [112, 114], [16, 120]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6"/>`).join('')}
    </svg>
    <div class="cv-top">
      <span class="badge">${sample ? 'نسخة مجانية · 7 أيام' : '30 يوماً'}</span>
    </div>
    <h1>${TITLE}</h1>
    <p class="sub">سجّل قراءاتك يومياً، وافهم أرقامك،<br>وخذ لطبيبك ملخصاً واضحاً.</p>
    <ul class="cv-list">
      <li>صفحة لكل يوم: القراءات، الأدوية، الأكل، النشاط</li>
      <li>ملخص أسبوعي في 5 دقائق</li>
      ${sample ? '<li>جرّب أول أسبوع مجاناً</li>' : '<li>رسم بياني لقراءاتك وصفحة جاهزة لزيارة الطبيب</li>'}
    </ul>
    <div class="cv-fields">
      <div class="fld">الاسم: <span class="dl f"></span></div>
      <div class="fld">تاريخ البداية: <span class="dl f"></span></div>
    </div>
    <p class="cv-foot">للتسجيل والمتابعة فقط، ولا يغني عن استشارة الطبيب.</p>
  </div>`;
}

const infoPage = () => `
  <h2 class="ph">معلوماتي</h2>
  <div class="two">
    <section class="panel">
      <h3>بياناتي</h3>
      <div class="fld">الاسم: <span class="dl f"></span></div>
      <div class="fld">العمر: <span class="dl s"></span> &nbsp; سنة التشخيص: <span class="dl s"></span></div>
      <div class="fld opts">نوع السكري: <label>${cb()}النوع الثاني</label><label>${cb()}النوع الأول</label><label>${cb()}ما قبل السكري</label></div>
      <div class="fld opts">أقيس بـ: <label>${cb()}جهاز الوخز</label><label>${cb()}حساس مستمر</label></div>
      <div class="fld opts">وحدة القياس: <label>${cb()}ملغ/دل</label><label>${cb()}ملمول/لتر</label></div>
      <div class="fld opts">أتابع هذا الدفتر لـ: <label>${cb()}نفسي</label><label>${cb()}والدي / والدتي</label><label>${cb()}شخص آخر</label></div>
    </section>
    <section class="panel">
      <h3>طبيبي</h3>
      <div class="fld">اسم الطبيب: <span class="dl f"></span></div>
      <div class="fld">المستشفى / المركز: <span class="dl f"></span></div>
      <div class="fld">رقم العيادة: <span class="dl f"></span></div>
      <div class="fld">الموعد القادم: <span class="dl f"></span></div>
      <h3 class="mt">للطوارئ</h3>
      <div class="fld">الاسم: <span class="dl f"></span></div>
      <div class="fld">الجوال: <span class="dl f"></span></div>
    </section>
  </div>
  <section class="panel goals">
    <h3>أهدافي كما حددها طبيبي</h3>
    <p class="mut">اطلب من طبيبك تعبئة هذه الأرقام، فالأهداف تختلف من شخص لآخر.</p>
    <div class="goal-grid">
      <div class="goal"><span>الصائم</span>من <span class="dl xs"></span> إلى <span class="dl xs"></span></div>
      <div class="goal"><span>بعد الأكل بساعتين</span>أقل من <span class="dl xs"></span></div>
      <div class="goal"><span>التراكمي (HbA1c)</span>أقل من <span class="dl xs"></span> %</div>
      <div class="goal"><span>الهبوط إذا كانت القراءة</span>أقل من <span class="dl xs"></span></div>
    </div>
  </section>
  <section class="panel">
    <h3>أدويتي</h3>
    <table class="grid">
      <thead><tr><th>اسم الدواء</th><th>الجرعة</th><th>الوقت</th><th>ملاحظات</th></tr></thead>
      <tbody>${'<tr><td></td><td></td><td></td><td></td></tr>'.repeat(6)}</tbody>
    </table>
  </section>
  <section class="panel hypo">
    <h3>خطتي عند الهبوط <small>(كما شرحها لي طبيبي)</small></h3>
    <div class="lines">${'<span class="ln"></span>'.repeat(3)}</div>
    <p class="mut">علامات قد تدل على الهبوط: رجفة، تعرّق، دوخة، جوع شديد، تسارع ضربات القلب، تشوّش.</p>
  </section>
  <p class="disc">هذا الدفتر أداة للتسجيل والمتابعة فقط، ولا يقدّم تشخيصاً أو علاجاً. اتبع دائماً تعليمات طبيبك، وفي الحالات الطارئة اتصل بالإسعاف 997.</p>`;

const EXAMPLE = {
  date: '12 / 3 / 2027', weekday: 'الأحد',
  readings: ['118', '165', '', '182', '124', '171', '140', ''],
  times: ['6:30', '9:15', '', '3:30', '7:00', '10:15', '11:30', ''],
  meds: [true, false, true, false], insulin: '', walk: '30', water: 6,
  food: ['شوفان + بيضة', 'كبسة + سلطة', 'شوربة عدس', 'تمرتين + قهوة'],
  feel: 'جيد', hypo: false, note: 'الرز في الغداء رفع القراءة، أجرب كمية أقل بكرة',
};

const howPage = () => `
  <h2 class="ph">كيف تستخدم الدفتر؟</h2>
  <ol class="steps">
    <li><b>اكتب أهدافك مع طبيبك</b><span>في صفحة «معلوماتي»، حتى تعرف متى تكون قراءتك ضمن الهدف.</span></li>
    <li><b>سجّل القراءة فور قياسها</b><span>مع الوقت. لا يلزم أن تملأ كل الخانات، سجّل ما قسته فقط.</span></li>
    <li><b>اكتب ما أكلته باختصار</b><span>كلمتان تكفيان. هذا ما يكشف لك سبب الارتفاع.</span></li>
    <li><b>املأ ملخص الأسبوع</b><span>كل 7 أيام: المتوسط، الأعلى، الأدنى، وماذا لاحظت.</span></li>
    <li><b>خذ الدفتر لموعد الطبيب</b><span>صفحة «زيارة الطبيب» في آخر الدفتر جاهزة لأسئلتك.</span></li>
  </ol>
  <div class="tips">
    <div class="tip"><b>كيف أحسب المتوسط؟</b> اجمع القراءات ثم اقسمها على عددها. مثال: 120 + 140 + 130 = 390، و 390 ÷ 3 = 130</div>
    <div class="tip"><b>«بعد الأكل بساعتين»</b> تُحسب من أول لقمة في الوجبة.</div>
    <div class="tip"><b>الخانات بلون الرمل</b> مخصصة لقراءات ما بعد الأكل، حتى تقارنها بسهولة.</div>
  </div>
  <section class="panel sched">
    <h3>أوقات القياس التي طلبها طبيبي</h3>
    <div class="fld opts">${SLOTS.slice(0, 7).map(sl => `<label>${cb()}${sl[0]}${sl[1] && sl[1] !== 'عند الاستيقاظ' ? ' ' + sl[1] : ''}</label>`).join('')}</div>
    <div class="fld">عدد أيام القياس في الأسبوع: <span class="dl xs"></span> &nbsp; ملاحظات الطبيب: <span class="dl f"></span></div>
  </section>
  <div class="example">
    <div class="ex-label">مثال توضيحي لصفحة يوم مكتملة (الأرقام للتوضيح فقط)</div>
    ${dayCard(1, EXAMPLE)}
  </div>`;

const finalSummary = () => `
  <h2 class="ph">ملخص الـ 30 يوماً</h2>
  <table class="grid big">
    <thead><tr><th></th><th>متوسط الصائم</th><th>متوسط بعد الأكل</th><th>مرات الهبوط</th><th>الوزن</th><th>الضغط</th></tr></thead>
    <tbody>
      ${['الأسبوع 1', 'الأسبوع 2', 'الأسبوع 3', 'الأسبوع 4', 'اليومان 29 – 30'].map(r => `<tr><th>${r}</th><td></td><td></td><td></td><td></td><td></td></tr>`).join('')}
      <tr class="tot"><th>الشهر كاملاً</th><td></td><td></td><td></td><td></td><td></td></tr>
    </tbody>
  </table>
  <div class="cmp">
    <div class="cmp-box"><span>متوسط الصائم في أول أسبوع</span><span class="dl m"></span></div>
    <svg class="arrow" viewBox="0 0 40 20"><path d="M38 10H4M12 3 4 10l8 7"/></svg>
    <div class="cmp-box"><span>متوسط الصائم في آخر أسبوع</span><span class="dl m"></span></div>
  </div>
  <section class="panel"><h3>أكثر ما ساعدني هذا الشهر</h3><div class="lines">${'<span class="ln"></span>'.repeat(3)}</div></section>
  <section class="panel"><h3>أكثر ما رفع السكر عندي</h3><div class="lines">${'<span class="ln"></span>'.repeat(3)}</div></section>
  <section class="panel"><h3>أهدافي للشهر القادم</h3><div class="lines">${'<span class="ln"></span>'.repeat(3)}</div></section>`;

function chartPage() {
  const W = 168, H = 200, x0 = 16, y0 = 6, cw = W / 30, min = 60, max = 300, step = 10;
  const ys = []; for (let v = min; v <= max; v += step) ys.push(v);
  const yOf = v => y0 + H - ((v - min) / (max - min)) * H;
  let g = '';
  ys.forEach(v => { g += `<line x1="${x0}" x2="${x0 + W}" y1="${yOf(v)}" y2="${yOf(v)}" class="${v % 20 === 0 ? 'maj' : 'min'}"/>`; });
  for (let k = 0; k <= 30; k++) { const x = x0 + W - k * cw; g += `<line y1="${y0}" y2="${y0 + H}" x1="${x}" x2="${x}" class="${k % 7 === 0 || k === 30 ? 'maj' : 'min'}"/>`; }
  ys.filter(v => v % 20 === 0).forEach(v => {
    g += `<text x="${x0 + W + 2}" y="${yOf(v) + 1.2}" class="ax" text-anchor="start">${v}</text>`;
    g += `<text x="${x0 - 2}" y="${yOf(v) + 1.2}" class="ax2" text-anchor="end">${(v / 18).toFixed(1)}</text>`;
  });
  // days run right-to-left to match Arabic reading direction
  for (let d = 1; d <= 30; d++) g += `<text x="${x0 + W - (d - 0.5) * cw}" y="${y0 + H + 5}" class="ax" text-anchor="middle">${d}</text>`;
  return `
  <h2 class="ph">رسم قراءاتي</h2>
  <p class="lead">ظلّل نطاقك المستهدف (من صفحة «معلوماتي») بقلم ملوّن، ثم ضع كل يوم <b>نقطة</b> لقراءة الصائم و<b>علامة ×</b> لأعلى قراءة بعد الأكل، وصِل بين النقاط.</p>
  <svg class="chart" viewBox="0 0 200 220" style="direction:ltr">
    ${g}
    <text x="${x0 + W + 2}" y="${y0 - 2}" class="axt" text-anchor="start">ملغ/دل</text>
    <text x="${x0 - 2}" y="${y0 - 2}" class="axt" text-anchor="end">ملمول/لتر</text>
    <text x="${x0 + W / 2}" y="${y0 + H + 11}" class="axt" text-anchor="middle">اليوم</text>
  </svg>
  <div class="legend"><span><i class="dot"></i> الصائم</span><span><i class="x">×</i> أعلى قراءة بعد الأكل</span><span><i class="sw"></i> نطاقي المستهدف</span></div>`;
}

const doctorPage = () => `
  <h2 class="ph">زيارة الطبيب</h2>
  <div class="two">
    <section class="panel">
      <h3>قبل الموعد</h3>
      <div class="fld">تاريخ الزيارة: <span class="dl f"></span></div>
      <div class="fld opts">أحضر معي: <label>${cb()}هذا الدفتر</label><label>${cb()}جهاز القياس</label></div>
      <div class="fld opts"><label>${cb()}علب الأدوية</label><label>${cb()}آخر تحاليل</label></div>
    </section>
    <section class="panel">
      <h3>ملخصي لطبيبي</h3>
      <div class="fld">متوسط الصائم: <span class="dl s"></span> بعد الأكل: <span class="dl s"></span></div>
      <div class="fld">مرات الهبوط خلال الشهر: <span class="dl s"></span></div>
      <div class="fld">آخر تراكمي: <span class="dl s"></span> % بتاريخ <span class="dl s"></span></div>
    </section>
  </div>
  <section class="panel">
    <h3>أسئلتي</h3>
    <div class="qs">
      ${['هل قراءاتي ضمن الأهداف المناسبة لي؟', 'هل أحتاج تعديل أدويتي أو مواعيدها؟', 'ماذا أفعل إذا انخفض السكر أو ارتفع كثيراً؟', 'متى أعيد تحليل السكر التراكمي؟', 'هل أحتاج فحص العين أو القدم أو الكلى؟'].map(q => `<label>${cb()}${q}</label>`).join('')}
    </div>
    <div class="lines">${'<span class="ln"></span>'.repeat(3)}</div>
  </section>
  <section class="panel"><h3>ما قاله الطبيب</h3><div class="lines">${'<span class="ln"></span>'.repeat(5)}</div></section>
  <div class="two">
    <section class="panel">
      <h3>تغييرات في الأدوية</h3>
      <table class="grid"><thead><tr><th>الدواء</th><th>قبل</th><th>بعد</th></tr></thead><tbody>${'<tr><td></td><td></td><td></td></tr>'.repeat(4)}</tbody></table>
    </section>
    <section class="panel">
      <h3>سجل السكر التراكمي</h3>
      <table class="grid"><thead><tr><th>التاريخ</th><th>النتيجة</th><th>الهدف</th></tr></thead><tbody>${'<tr><td></td><td></td><td></td></tr>'.repeat(4)}</tbody></table>
    </section>
  </div>
  <div class="fld nextappt">الموعد القادم: <span class="dl f"></span> &nbsp; موعد التحليل التراكمي القادم: <span class="dl f"></span></div>`;

const ctaPage = () => `
  <div class="cta">
    <h2>أحسنت! أكملت أول 7 أيام</h2>
    <p class="lead">الأسبوع الأول يكشف لك أنماطاً لم تكن تلاحظها. كمّل الشهر لترى الصورة كاملة وتأخذها لطبيبك.</p>
    <section class="panel">
      <h3>النسخة الكاملة (30 يوماً) تشمل:</h3>
      <ul class="cv-list">
        <li>30 صفحة يومية للقراءات والأدوية والأكل والنشاط</li>
        <li>4 ملخصات أسبوعية + ملخص الشهر كاملاً</li>
        <li>رسم بياني لقراءاتك بالوحدتين (ملغ/دل و ملمول/لتر)</li>
        <li>صفحة جاهزة لزيارة الطبيب مع أهم الأسئلة</li>
        <li>سجل السكر التراكمي (HbA1c)</li>
      </ul>
    </section>
    <div class="minis">
      ${[['ملخص الشهر', finalSummary()], ['رسم قراءاتي', chartPage()], ['زيارة الطبيب', doctorPage()]].map(([t, h]) => `<figure class="mini"><div class="mframe"><div class="pgmini">${h}</div></div><figcaption>${t}</figcaption></figure>`).join('')}
    </div>
    <div class="store">احصل عليها من: <b>${STORE_URL}</b></div>
  </div>`;

// ---------- assemble ----------
function pages(sample) {
  const out = [];
  out.push({ cls: 'p-cover', html: cover(sample), nofoot: true });
  out.push({ html: infoPage() });
  out.push({ html: howPage() });
  const weeks = sample ? 1 : 4;
  for (let w = 1; w <= weeks; w++) {
    const s = (w - 1) * 7 + 1;
    out.push({ cls: 'p-days', html: dayCard(s) + dayCard(s + 1) });
    out.push({ cls: 'p-days', html: dayCard(s + 2) + dayCard(s + 3) });
    out.push({ cls: 'p-days', html: dayCard(s + 4) + dayCard(s + 5) });
    out.push({ cls: 'p-days', html: dayCard(s + 6) + weekCard(w, s, s + 6) });
  }
  if (sample) {
    out.push({ html: ctaPage() });
  } else {
    out.push({ cls: 'p-days', html: dayCard(29) + dayCard(30) });
    out.push({ html: finalSummary() });
    out.push({ html: chartPage() });
    out.push({ html: doctorPage() });
  }
  return out.map((p, i) => `<div class="page ${p.cls || ''}">${p.html}${p.nofoot ? '' : `<footer class="pf"><span>${TITLE}</span><span>${i + 1}</span></footer>`}</div>`).join('\n');
}

const CSS = `
${FONTS}
@page{size:A4;margin:0}
:root{--ink:#1d2a2e;--ink2:#46575b;--mut:#6b7b7e;--teal:#0e6b66;--teal2:#138a83;--tint:#e8f3f2;--tint2:#f4f9f8;--line:#b9cac8;--line2:#d9e4e3;--sand:#c99a3a;--sandt:#faf3e3;--hand:#1f5fa8}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#fff}
body{font-family:'Plex',sans-serif;color:var(--ink);font-size:9.4pt;line-height:1.45;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:210mm;height:297mm;padding:11mm 12mm 13mm;position:relative;overflow:hidden;page-break-after:always;break-after:page;display:flex;flex-direction:column;gap:4mm}
.page:last-child{page-break-after:auto;break-after:auto}
.pf{position:absolute;bottom:5.5mm;right:12mm;left:12mm;display:flex;justify-content:space-between;font-size:7.5pt;color:var(--mut);border-top:.6pt solid var(--line2);padding-top:1.5mm}
h1,h2,h3,h4{font-family:'Kufi',sans-serif;font-weight:700;color:var(--teal);line-height:1.35}
.ph{font-size:17pt;padding-bottom:2mm;border-bottom:1.4pt solid var(--teal);margin-bottom:1mm}
h3{font-size:10.5pt;margin-bottom:2mm}
h3 small{font-family:'Plex';font-weight:400;color:var(--mut);font-size:8pt}
h4{font-size:8.6pt;margin-bottom:1.2mm}
.mut{color:var(--mut);font-size:8pt}
.lead{font-size:10pt;color:var(--ink2)}
.mt{margin-top:3mm}
.cb{display:inline-block;width:3.4mm;height:3.4mm;border:1.1pt solid var(--ink2);border-radius:.8mm;vertical-align:-.6mm;margin-left:1.2mm;position:relative;background:#fff}
.cb.on::after{content:'';position:absolute;left:.75mm;top:.15mm;width:1mm;height:2mm;border:solid var(--hand);border-width:0 1.3pt 1.3pt 0;transform:rotate(45deg)}
.dl{display:inline-block;border-bottom:.8pt solid var(--line);min-width:22mm;height:4.6mm;vertical-align:bottom}
.dl.xs{min-width:11mm}.dl.s{min-width:16mm}.dl.m{min-width:30mm}
.dl.f{flex:1;min-width:20mm}
.fld{display:flex;align-items:flex-end;gap:1.5mm;margin-bottom:2.2mm;white-space:nowrap}
.fld.opts{flex-wrap:wrap;gap:1mm 3mm;white-space:normal}
label{white-space:nowrap}
.hand{color:var(--hand);font-weight:600;font-size:9.6pt}
.lines{display:flex;flex-direction:column}
.ln{display:block;height:7.2mm;border-bottom:.8pt solid var(--line)}
.panel{border:.8pt solid var(--line2);border-radius:3mm;padding:3.2mm 4mm;background:#fff}
.two{display:grid;grid-template-columns:1fr 1fr;gap:4mm}
table{border-collapse:collapse;width:100%}
.grid th{background:var(--tint);color:var(--teal);font-weight:600;font-size:8.4pt;padding:1.6mm;border:.8pt solid var(--line2)}
.grid td{border:.8pt solid var(--line2);height:8mm}
.grid tbody th{background:var(--tint2);color:var(--ink);text-align:right;padding-right:3mm;font-weight:600}
.grid.big td{height:12mm}
.grid .tot th,.grid .tot td{border-top:1.4pt solid var(--teal)}
.disc{font-size:7.8pt;color:var(--mut);border-top:.8pt dashed var(--line);padding-top:2mm;margin-top:auto;margin-bottom:4mm}

/* cover */
.p-cover{padding:0}
.cover{height:100%;display:flex;flex-direction:column;padding:22mm 20mm 16mm;background:linear-gradient(180deg,#fff 0%,#fff 52%,var(--tint2) 100%);position:relative}
.cv-art{position:absolute;left:0;right:0;bottom:56mm;width:100%;height:100mm}
.cv-art .gl{stroke:#dfe9e8;stroke-width:1}
.cv-art .band{fill:var(--tint)}
.cv-art .trend{fill:none;stroke:var(--teal2);stroke-width:3.2;stroke-linecap:round}
.cv-art circle{fill:#fff;stroke:var(--teal);stroke-width:3}
.cv-top{display:flex;justify-content:flex-start;margin-bottom:16mm}
.badge{background:var(--sandt);color:#8a6418;border:1pt solid #e7d3a4;font-family:'Kufi';font-weight:700;font-size:11pt;padding:1.6mm 5mm;border-radius:20mm}
.cover h1{font-size:38pt;font-weight:800;color:var(--teal);line-height:1.25}
.cover .sub{font-size:14pt;color:var(--ink2);margin-top:5mm;line-height:1.7}
.cv-list{list-style:none;margin-top:8mm;display:flex;flex-direction:column;gap:2.4mm}
.cv-list li{padding-right:6mm;position:relative;font-size:10.5pt}
.cv-list li::before{content:'';position:absolute;right:0;top:2.1mm;width:2.6mm;height:2.6mm;border-radius:50%;background:var(--sand)}
.cv-fields{margin-top:auto;display:flex;flex-direction:column;gap:3mm;font-size:11pt;max-width:120mm;background:#fff;border:.8pt solid var(--line2);border-radius:3mm;padding:5mm 6mm}
.cv-fields .fld{margin:0}
.cv-fields .dl{height:6mm}
.cv-foot{font-size:8pt;color:var(--mut);margin-top:6mm}

/* day card */
.p-days{gap:5mm}
.card{flex:1;border:.9pt solid var(--line);border-radius:3.5mm;padding:3.4mm 3.8mm;display:flex;flex-direction:column;justify-content:space-between;gap:2mm;background:#fff;min-height:0}
.dhead{display:flex;align-items:center;gap:3mm}
.dnum{display:flex;align-items:baseline;gap:1.4mm;background:var(--teal);color:#fff;border-radius:2.4mm;padding:.6mm 3mm 1mm}
.dnum small{font-size:8pt;opacity:.9}
.dnum b{font-family:'Kufi';font-size:15pt;line-height:1.1}
.date{display:flex;align-items:flex-end;gap:1.5mm;font-weight:600;font-size:8.6pt;flex:0 0 46mm}
.date .dl{flex:1}
.wk{display:flex;gap:1mm;margin-right:auto}
.chip{font-size:7pt;border:.7pt solid var(--line);border-radius:10mm;padding:.2mm 1.7mm;color:var(--ink2)}
.chip.on{border:1.1pt solid var(--hand);color:var(--hand);font-weight:600}
.rd{table-layout:fixed}
.rd th,.rd td{border:.8pt solid var(--line2);text-align:center}
.rd thead th{font-size:7.6pt;font-weight:600;color:var(--ink);background:var(--tint2);padding:1mm .5mm;line-height:1.25;height:9.5mm}
.rd thead th small{display:block;font-weight:400;color:var(--mut);font-size:6.8pt}
.rd thead th.post{background:var(--sandt)}
.rd td.post{background:#fffdf8}
.rd .lbl{width:15mm;font-size:7.8pt;font-weight:600;color:var(--teal);background:var(--tint)!important}
.rd tr.val td{height:13.5mm}
.rd tr.tim td{height:7.5mm}
.rd tr.tim .hand{font-size:8pt;font-weight:500}
.row2{display:grid;grid-template-columns:1fr 1fr;gap:2.4mm}
.box{border:.8pt solid var(--line2);border-radius:2.4mm;padding:1.6mm 2.4mm}
.box .fld{margin:1.2mm 0 0;font-size:8.4pt}
.checks{display:flex;gap:3.2mm;font-size:8.4pt}
.water{display:flex;align-items:center;gap:1.2mm;margin-top:1.2mm;font-size:8.4pt}
.water span{margin-left:1mm}
.cup{width:3.6mm;height:4.8mm}
.cup path{fill:none;stroke:var(--teal2);stroke-width:1}
.cup .w{fill:transparent;stroke:none}
.cup.on .w{fill:#7fb6e8}
.meals{display:grid;grid-template-columns:repeat(4,1fr);gap:2mm}
.meal{border:.8pt solid var(--line2);border-radius:2mm;height:18mm;padding:.8mm 1.8mm;font-size:7.6pt;color:var(--mut);display:flex;flex-direction:column}
.meal .hand{font-size:8.6pt;margin-top:.6mm}
.feel{display:flex;flex-direction:column;gap:1.4mm;font-size:8.4pt}
.feel>div{display:flex;align-items:flex-end;gap:2.6mm}
.feel b{color:var(--teal);font-weight:600}
.note{display:flex;align-items:flex-end;gap:1.5mm;font-size:8.4pt}
.note b{color:var(--teal);font-weight:600;white-space:nowrap}

/* week card */
.card.week{background:var(--tint2);border-color:var(--teal2);gap:2.6mm}
.whead{display:flex;align-items:baseline;gap:3mm;border-bottom:.8pt solid var(--line);padding-bottom:1.4mm}
.whead h3{margin:0;font-size:12pt}
.whead .range{font-weight:600;color:var(--ink2)}
.whead .mut{margin-right:auto}
.wgrid{display:grid;grid-template-columns:1.55fr 1fr;gap:4mm;align-items:start}
.ws th,.ws td{border:.8pt solid var(--line);text-align:center;background:#fff}
.ws thead th{font-size:8pt;font-weight:600;color:var(--teal);background:var(--tint);padding:1.2mm}
.ws tbody th{font-size:8pt;font-weight:600;width:14mm;background:var(--tint)}
.ws td{height:11mm}
.wstats .fld{margin-bottom:2.6mm;font-size:8.6pt}
.wq{display:flex;align-items:flex-end;gap:2mm;font-size:8.8pt;height:9mm}
.wq b{color:var(--teal);font-weight:600;white-space:nowrap}

/* how-to */
.steps{list-style:none;counter-reset:s;display:grid;grid-template-columns:1fr 1fr;gap:2.4mm 5mm}
.steps li{counter-increment:s;position:relative;padding-right:10mm;min-height:10mm}
.steps li::before{content:counter(s);position:absolute;right:0;top:.3mm;width:7mm;height:7mm;border-radius:50%;background:var(--teal);color:#fff;font-family:'Kufi';font-weight:700;font-size:10pt;display:flex;align-items:center;justify-content:center}
.steps b{display:block;font-size:9.6pt}
.steps span{color:var(--ink2);font-size:8.6pt}
.tips{display:grid;grid-template-columns:1.6fr 1fr 1fr;gap:3mm}
.tip{background:var(--sandt);border:.8pt solid #ecdcb5;border-radius:3mm;padding:2.6mm 4mm;font-size:9pt}
.tip b{color:#8a6418}
.example{flex:1;display:flex;flex-direction:column;gap:1.5mm;min-height:0}
.ex-label{font-size:8pt;color:var(--hand);font-weight:600}
.example{justify-content:flex-end}
.example .card{border-style:dashed;border-color:#9dbbe0}
.sched .fld.opts{gap:1.6mm 4.5mm;font-size:8.8pt}

/* goals */
.goal-grid{display:grid;grid-template-columns:1fr 1fr;gap:2.4mm 5mm;margin-top:2mm}
.goal{display:flex;align-items:flex-end;gap:1.6mm;font-size:9pt;background:var(--tint2);border-radius:2mm;padding:2mm 3mm}
.goal span:first-child{font-weight:600;color:var(--teal);margin-left:auto}
.hypo .lines .ln{height:6.6mm}

/* summary */
.cmp{display:flex;align-items:center;justify-content:center;gap:5mm;margin:1mm 0}
.cmp-box{display:flex;flex-direction:column;align-items:center;gap:2mm;background:var(--tint2);border:.8pt solid var(--line2);border-radius:3mm;padding:3mm 6mm;font-size:8.6pt;font-weight:600}
.cmp-box .dl{height:7mm}
.arrow{width:14mm;height:7mm}
.arrow path{fill:none;stroke:var(--teal);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}

/* chart */
.chart{width:100%;height:auto;flex:1}
.chart .maj{stroke:#9fb6b4;stroke-width:.3}
.chart .min{stroke:#dde7e6;stroke-width:.2}
.chart .ax{font-family:'Plex';font-size:3.3px;fill:var(--ink2)}
.chart .ax2{font-family:'Plex';font-size:3px;fill:var(--mut)}
.chart .axt{font-family:'Plex';font-size:3.2px;fill:var(--teal);font-weight:600}
.legend{display:flex;gap:7mm;justify-content:center;font-size:9pt;margin-bottom:6mm}
.legend i{display:inline-block;vertical-align:middle;margin-left:1.5mm}
.legend .dot{width:3mm;height:3mm;border-radius:50%;background:var(--ink)}
.legend .x{font-style:normal;font-weight:700;font-size:11pt}
.legend .sw{width:7mm;height:3.4mm;background:#bfe3d6;border-radius:.6mm}

/* doctor */
.qs{display:grid;grid-template-columns:1fr;gap:1.8mm;font-size:9pt;margin-bottom:1mm}
.qs label{white-space:normal}
.nextappt{margin-top:1mm;font-size:9.4pt;font-weight:600}

/* cta */
.cta{display:flex;flex-direction:column;gap:6mm;padding-top:8mm}
.cta h2{font-size:22pt}
.minis{display:grid;grid-template-columns:repeat(3,1fr);gap:5mm}
.mini{display:flex;flex-direction:column;align-items:center;gap:2mm}
.mframe{width:56.7mm;height:80.2mm;overflow:hidden;border:.8pt solid var(--line);border-radius:2mm;box-shadow:0 1.5mm 4mm rgba(14,107,102,.12);background:#fff;position:relative}
.pgmini{width:210mm;height:297mm;padding:11mm 12mm 13mm;display:flex;flex-direction:column;gap:4mm;transform:scale(.27);transform-origin:top right;position:absolute;top:0;right:0;background:#fff}
.mini figcaption{font-size:9pt;font-weight:600;color:var(--teal)}
.store{font-size:12pt;background:var(--teal);color:#fff;border-radius:3mm;padding:5mm 6mm;text-align:center}
.store b{font-family:'Kufi'}
`;

function html(sample) {
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${TITLE}${sample ? ' (نسخة مجانية)' : ''}</title><style>${CSS}</style></head><body>${pages(sample)}</body></html>`;
}

mkdirSync(join(ROOT, 'output'), { recursive: true });
mkdirSync(join(ROOT, 'previews'), { recursive: true });
const builds = [
  ['sugar-tracker-30-days', false],
  ['sugar-tracker-free-7-days', true],
];
const browser = await chromium.launch();
for (const [name, sample] of builds) {
  const file = join(ROOT, 'output', `${name}.html`);
  writeFileSync(file, html(sample));
  const page = await browser.newPage();
  await page.goto(pathToFileURL(file).href, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: join(ROOT, 'output', `${name}.pdf`), format: 'A4', printBackground: true, preferCSSPageSize: true });
  const n = await page.locator('.page').count();
  console.log(`${name}.pdf: ${n} pages`);
  if (!sample) {
    const shot = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
    await shot.goto(pathToFileURL(file).href, { waitUntil: 'networkidle' });
    await shot.evaluate(() => document.fonts.ready);
    const pages = shot.locator('.page');
    const pick = { cover: 0, info: 1, 'how-to': 2, 'day-page': 3, 'week-summary': 6, chart: n - 2, doctor: n - 1 };
    for (const [label, idx] of Object.entries(pick)) await pages.nth(idx).screenshot({ path: join(ROOT, 'previews', `${label}.png`) });
    await shot.close();
  }
  await page.close();
}
await browser.close();
