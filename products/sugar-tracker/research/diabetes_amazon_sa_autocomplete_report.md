# Amazon.sa Autocomplete Product Finder: Diabetes & Blood Sugar
**Market:** Saudi Arabia, shoppers aged 30+ · **Research date:** 19 December 2026

---

## How this research was done

- **Source:** Amazon.sa search-bar autocomplete. I called the same suggestion service that the amazon.sa search box uses (Amazon.sa marketplace ID `A17E79C6D8DWNP`; the search box's configured host is completion.amazon.co.uk). No Google data was used.
- **Languages:** English (`en_AE`) and Arabic (`ar_AE`), the two language options on Amazon.sa. Many Saudi shoppers aged 30+ type in Arabic, so roughly half the research is in Arabic.
- **Volume:** 516 searches typed (251 English, 265 Arabic), 1,750 unique suggestions collected, 94 searches returned **no** suggestions.
- **Method:** niche searches → modifier searches (book, journal, log, tracker, recipes…) → following suggestions deeper → alphabet expansion (`diabetes a…z`, `diabetic a…z`, `blood sugar a…z`, `glucose a…z`, `sugar free a…z`, `مرضى السكري ا…ي`, `السكري ا…ي`, `جهاز قياس السكر ا…ي`, `سكر ا…ي`).
- **Raw data:** every query and every suggestion, verbatim, is in `amazon_sa_autocomplete_raw.csv`.

**How to read this report**
- Text in `code format` is a **verbatim Amazon autocomplete suggestion**. Nothing in code format was invented.
- Arabic suggestions are followed by an English translation in parentheses. The translations are mine.
- Everything else (what a search reveals, audiences, product ideas, rankings) is **my analysis**.
- Autocomplete shows that a phrase is typed often enough to be suggested. It does **not** show search volume.

### What did NOT come up (also evidence)
These searches returned **no suggestions** on Amazon.sa:
diabetes planner · diabetes log book · diabetes logbook · diabetes recipes · diabetes diet · diabetes meal · diabetes checklist · diabetes for beginners · prediabetes · gestational diabetes · keto diabetes · blood pressure log book · medical log book · sweets for diabetics · dates for diabetics · كتاب السكري (diabetes book) · صيام مرضى السكر (fasting for diabetics) · جدول قياس السكر (blood sugar measuring table) · تمر لمرضى السكر (dates for diabetics) · هدايا مرضى السكري (gifts for diabetics) · مخطط صحي (health planner) · مخطط دايت (diet planner) · متابعة الوزن (weight tracking).

**My reading:** Amazon.sa shoppers mostly search for **devices, food and footwear**. Information-product phrases are rarer, so the ones that *do* appear (`دفتر قياس السكر`, `diabetic logbook`, `جدول مرضى السكر`, `كتاب طبخ صحي عربي`) carry extra weight. **Ramadan + diabetes had no autocomplete support:** "رمضان" (Ramadan) only returned decorations, and "صيام مرضى السكر" (fasting for diabetics) returned nothing. So I don't use Ramadan as Amazon evidence anywhere below.

---

## 1. Best Autocomplete Discoveries

| Amazon Search (typed) | Autocomplete Suggestion (verbatim) | What It Reveals (my analysis) |
| --- | --- | --- |
| دفتر السكر | `دفتر قياس السكر` (blood-sugar measuring notebook) | Arabic shoppers ask for a sugar **log** by name. This matches a tracker product directly. |
| diabetic l / diabetic n | `diabetic logbook`, `diabetic notebook` | The same need in English. |
| diabetes h | `diabetes health journal` | A journal format that covers health beyond glucose. |
| جدول السكر | `جدول مرضى السكر` (table/schedule for diabetics) | People want a **ready-made table**: either a meal schedule or a reading chart. |
| متابعة | `متابعة السكر` (blood sugar tracking) | Sugar tracking is suggested alongside order tracking and `متابعة الصلاة` (prayer tracking), so it's an everyday habit. |
| تراكمي / جهاز قياس السكر ا | `جهاز قياس السكر التراكمي في المنزل` (home HbA1c meter), `جهاز قياس السكر التراكمي hba1c` | People track their 3-month average (HbA1c) **at home**, so they need an A1C log and context for it. |
| hba1c / a1c | `hba1c home test kit`, `a1c home test kit` | The same need in English. |
| blood sugar r / glucose l / blood sugar a | `blood sugar reading`, `glucose level`, `blood sugar app` | People want to **understand their numbers**, and they want a digital way to track them. |
| جهاز قياس السكر ب | `جهاز قياس السكر بدون وخز` (no finger prick), `جهاز قياس السكر بدون وخز وزارة الصحة` (…Ministry of Health), `جهاز قياس السكر بالجوال` (meter via phone) | Pain and fear of pricking, trust in Ministry of Health (MOH) approval, and a wish for phone-connected tracking. |
| حساس السكر | `حساس السكر ديكسكوم` (Dexcom sensor), `فري ستايل ليبري 3` (FreeStyle Libre 3), `قياس السكر المستمر` (continuous glucose measuring) | Continuous glucose monitor (CGM) sensors are mainstream in Saudi. New users need help reading the graphs. |
| جهاز قياس السكر ن | `جهاز قياس السكر ناطق` (talking glucose meter) | Elderly or visually impaired users, which points to **adult children caring for parents**. |
| مرضى السكر / مرضى السكري ط | `مرضى السكري اكل` (diabetics food), `طعام مرضى السكري` (food for diabetics) | The core question: **"what can I eat?"** |
| food for diabetics / diabetic snacks | `food for diabetics type 2`, `diabetic snacks for adults` | The audience is adults with type 2 diabetes. |
| مرضى السكري س | `سناكات مرضى السكري` (snacks for diabetics) | Snack decisions. |
| رز لمرضى السكر | `رز لمرضى السكري بدون نشويات` (rice for diabetics without starch) | Saudis don't want to give up **rice**. They want a way to keep eating it. |
| low gi / diabetic r | `low gi rice for diabetes`, `diabetic rice low glycemic`, `diabetic rice cooker` | Same rice need, plus awareness of the glycemic index (GI). |
| حلويات | `حلويات صحية بدون سكر` (healthy sugar-free sweets) | A sweet tooth without the sugar. |
| معمول بدون سكر | `معمول بدون سكر مضاف` (maamoul with no added sugar) | Traditional Eid and occasion sweets, sugar-free. |
| sugar free k / d / h | `sugar free karak tea`, `sugar free dates`, `sugar free halwa` | **Gulf-specific** tea, dates and sweets. A strong local angle. |
| مونك فروت | `مونك فروت بدون اريثريتول` (monk fruit without erythritol), `مونك فروت مع الليلوز` (…with allulose) | Shoppers are comparing sweeteners in detail, which suggests confusion. |
| سكر + letters | `سكر راهب` (monk fruit sugar), `سكر زيليتول` (xylitol), `سكر لاكانتو` (Lakanto), `سكر دايت` (diet sugar) | Many sweetener options. Shoppers need a comparison and conversion guide. |
| diabetes a | `diabetes and high cholesterol cookbook` | A cookbook for **two conditions at once** (a typical 40+ situation). |
| كتاب طبخ صحي | `كتاب طبخ صحي عربي` (Arabic healthy cookbook), `كتاب طبخ صحي سهل` (easy healthy cookbook) | Demand for **Arabic, easy** healthy cooking. No Arabic diabetes-specific book appears. |
| glucose g / glucose r | `glucose goddess book`, `glucose revolution book` | Glucose-spike science books sell on Amazon.sa. |
| الصيام المتقطع | `كتاب الصيام المتقطع` (intermittent fasting book) | Arabic health books are bought on Amazon.sa. |
| مقاومة الانسولين / insulin resistance | `مقاومة الانسولين حبوب` (insulin resistance pills), `insulin resistance supplements`, `insulin resistance tea` | The **pre-diabetic** stage is looking for a fix. |
| metformin / pcos / تكيس المبايض | `metformin for pcos`, `pcos books`, `تكيس المبيض` (polycystic ovary) | Women with insulin resistance or polycystic ovary syndrome (PCOS). |
| مونجارو | `مونجارو حقن 2.5` / `مونجارو حقن 5` / `مونجارو حقن 10` / `مونجارو حقن 15` (Mounjaro injection doses) | GLP-1 injection users (Mounjaro, Ozempic) searching by **dose step**, which is a natural tracker structure. |
| ozempic / glp | `ozempic injection weight loss`, `ozempic travel case`, `glp1 travel case tsa approved` | Same group, and they travel with their pens. |
| علاج السكري | `علاج السكري من النوع 2` (type 2 diabetes treatment) | People want a **way out**. A remission or "take control" education angle (no cure claims). |
| diabetic f | `diabetic foot care`, `diabetic foot test` | Awareness of foot complications. |
| السكري ص | `صندل طبي للقدم السكري` (medical sandal for diabetic foot) | Large footwear and socks cluster. Prevention is on people's minds. |
| مرضى السكري / لصقات السكر | `مرضى السكري اطفال` (diabetics, children), `لصقات السكر للاطفال` (sugar sensor patches for kids), `جهاز قياس السكر للاطفال` (glucose meter for kids) | **Parents** (30+) of children with type 1 diabetes. |
| مرضى السكري / insulin | `مرضى السكري حقيبة السفر` (diabetics travel bag), `insulin cooler travel case` | Travel planning, including heat and keeping insulin cool. |
| اليوم العالمي للسكري | `اليوم العالمي للسكري توزيعات` (World Diabetes Day giveaways) | **Event organizers**: schools, clinics, companies. |
| توعية | `توعية السكري`, `توعية بمرض السكري` (diabetes awareness) | Awareness campaigns are a shopping occasion. |
| diabetes d | `diabetes day promotional pen with glucose meter` | B2B buyers of promotional items. |
| الضغط والسكر | `جهاز قياس الضغط والسكر` (blood pressure + sugar meter) | People managing **both** conditions. |
| blood sugar u | `3 in 1 multi-function blood sugar,uric acid,cholesterol monitor` | People aged 40+ tracking several health markers. |
| مفكرة / مخطط يومي | `مفكرة 2027 عربي` (Arabic 2027 planner), `مخطط يومي مؤرخ` (dated daily planner) | **Arabic dated planners** are a format people search for (general demand, not diabetes-specific). |

---

## 2. Major Search Patterns

### Cluster A: Measuring & understanding blood sugar (largest cluster)
**Theme:** Devices for measuring glucose, and what the numbers mean.
**Autocomplete Evidence:** `diabetes testing machine`, `diabetes testing machine without blood`, `blood sugar monitor without blood`, `جهاز قياس السكر بدون وخز`, `جهاز قياس السكر بدون وخز وزارة الصحة`, `حساس السكر`, `فري ستايل ليبري 3`, `حساس السكر ديكسكوم`, `جهاز السكر في الذراع` (sensor on the arm), `قياس السكر المستمر`, `cgm sensor patch`, `جهاز قياس السكر بالجوال`, `جهاز قياس السكر ناطق`, `جهاز قياس السكر التراكمي في المنزل`, `hba1c home test kit`, `blood sugar reading`, `glucose level`, `blood sugar app`, `fasting glucose`
**Audience:** Adults with type 2 diabetes, new CGM users, and adult children buying meters for parents.
**Problem or Goal:** Pricking is painful. Readings are confusing (what's normal, what's a spike, what A1C means).
**What People Appear to Want:** Painless, connected measuring, and a simple way to **understand and record** the numbers.

### Cluster B: Logging & tracking
**Theme:** A place to write the numbers down.
**Autocomplete Evidence:** `دفتر قياس السكر`, `جدول مرضى السكر`, `متابعة السكر`, `diabetic logbook`, `diabetic notebook`, `diabetes health journal`, `diabetes tracker`, `health journal`, `health planner`, `wellness journal`, `food journal`, `fasting journal`, `weight loss journal`, `meal planner book`, `مفكرة 2027 عربي`, `مخطط يومي مؤرخ`
**Audience:** Patients and caregivers. Arabic-first users.
**Problem or Goal:** Keep records for themselves and for doctor visits.
**What People Appear to Want:** A ready-made **Arabic** log or table. English searchers use journal, logbook and notebook formats.

### Cluster C: "What can I eat?" (staple foods)
**Theme:** Everyday food, rice and bread, glycemic index.
**Autocomplete Evidence:** `مرضى السكري اكل`, `طعام مرضى السكري`, `diabetic food`, `food for diabetics type 2`, `diabetes healthy eating`, `diabetes low food`, `رز لمرضى السكري`, `رز لمرضى السكري بدون نشويات`, `low gi rice for diabetes`, `diabetic rice low glycemic`, `low glycemic index rice`, `diabetic rice cooker`, `low carb rice cooker`, `low glycemic diet`, `low glycemic index`, `low carb diet foods`, `diabetes bread`, `low carb bread`, `خبز صحي` (healthy bread), `خبز كيتو` (keto bread), `خبز بر` (whole-wheat bread)
**Audience:** Adults with type 2 diabetes or prediabetes and the family cook (often 30+ women).
**Problem or Goal:** Keep eating Saudi staples, especially **rice and bread**, without spikes.
**What People Appear to Want:** Clear food rules, GI guidance and swaps, built around local food.

### Cluster D: Sweets, dates & sugar substitutes (very strong in Arabic)
**Theme:** Satisfying the sweet tooth: traditional sweets, tea and dates.
**Autocomplete Evidence:** `حلويات لمرضى السكري`, `حلويات صحية بدون سكر`, `معمول بدون سكر`, `معمول بدون سكر مضاف`, `كيك بدون سكر`, `شوكولاته لمرضى السكري`, `بسكويت لمرضى السكر`, `sugar free karak tea`, `sugar free dates`, `sugar free halwa`, `diabetic chocolate sugar free`, `sugar free ice cream for diabetic`, `sugar free jam diabetic`, `سكر مرضى السكري`, `محلي عضوي لمرضى السكري`, `ستيفيا`, `مونك فروت بديل السكر`, `مونك فروت بدون اريثريتول`, `مونك فروت مع الليلوز`, `monk fruit sweetener without erythritol`, `monk fruit sweetener with allulose`, `سكر راهب`, `سكر زيليتول`, `سكر لاكانتو`, `سكر دايت`, `محلي شاي` (tea sweetener), `sugar free tablets for tea`, `sugar free tablets for diabetics`
**Audience:** Adults with diabetes, people on a diet, and families baking for occasions.
**Problem or Goal:** Enjoy maamoul, cake, karak, chocolate and dates safely. Choose between many sweeteners.
**What People Appear to Want:** **Local** sugar-free recipes, plus clarity on which sweetener to use and how much.

### Cluster E: Learning: books & cookbooks
**Theme:** Information in book form.
**Autocomplete Evidence:** `diabetes book`, `book for dummies diabetes`, `blood sugar book`, `diabetes and high cholesterol cookbook`, `glucose goddess book`, `glucose revolution book`, `low carb book`, `keto diet book`, `nutrition books`, `healthy cookbook`, `arabic cookbook`, `كتاب طبخ صحي عربي`, `كتاب طبخ صحي سهل`, `كتب طبخ صحي`, `كتاب وصفات دايت`, `كتاب طبخ دايت`, `كتاب الصيام المتقطع`, `كتب صحية مجانية` (free health books), `pcos books`
**Audience:** Self-educators, mostly English-first for diabetes topics and Arabic-first for cooking.
**Problem or Goal:** Learn how blood sugar works. Cook healthier.
**What People Appear to Want:** **Easy, Arabic** healthy cooking. No Arabic diabetes book surfaces at all ("كتاب السكري" returned nothing): a possible gap.

### Cluster F: Insulin resistance, PCOS & weight (pre-diabetes stage)
**Theme:** Stopping the slide toward diabetes.
**Autocomplete Evidence:** `insulin resistance`, `insulin resistance supplements`, `insulin resistance tea`, `مقاومة الانسولين`, `مقاومة الانسولين حبوب`, `metformin for pcos`, `pcos supplements for women`, `pcos books`, `تكيس المبيض`, `berberine`, `blood sugar balance`, `diabetic control`, `انقاص الوزن بسرعة للنساء` (fast weight loss for women), `تخسيس الكرش` (losing belly fat)
**Audience:** Women aged 30+ with PCOS or insulin resistance, and people with a borderline A1C.
**Problem or Goal:** Reverse insulin resistance, lose belly fat, avoid diabetes.
**What People Appear to Want:** Pills, teas and supplements: quick fixes. A plan and habit system would be the "better" alternative.

### Cluster G: GLP-1 injections (Mounjaro / Ozempic)
**Theme:** People on weekly injections for diabetes or weight.
**Autocomplete Evidence:** `مونجارو حقن 2.5`, `مونجارو حقن 5`, `مونجارو حقن 10`, `مونجارو حقن 15`, `مونجارو للتخسيس ابر`, `اوزمبك للتخسيس`, `ozempic injection weight loss`, `ozempic travel case`, `monjaro pen cooler travel case`, `glp1 travel case tsa approved`, `glp 1 weight loss`
**Audience:** Adults aged 30+ on GLP-1 treatment.
**Problem or Goal:** Manage a dose-escalation journey, side effects, storage and travel.
**What People Appear to Want:** Supplies and cases now. A **journey tracker** fits the dose-step structure they already search by.

### Cluster H: Multiple conditions (sugar + blood pressure + cholesterol)
**Autocomplete Evidence:** `blood sugar and cholesterol`, `3 in 1 multi-function blood sugar,uric acid,cholesterol monitor`, `glucose cholesterol uric acid test kit`, `جهاز قياس الضغط والسكر`, `ساعة لقياس الضغط والسكر` (watch measuring BP and sugar), `الكوليسترول في الدم` (blood cholesterol), `diabetes and high cholesterol cookbook`
**Audience:** People aged 40+ with metabolic syndrome. Caregivers of parents.
**Problem or Goal:** Track several health numbers in one place.
**What People Appear to Want:** All-in-one monitoring, and therefore all-in-one records.

### Cluster I: Diabetic foot
**Autocomplete Evidence:** `diabetic foot care`, `diabetic foot test`, `diabetic foot cream for pain`, `diabetic nail clippers`, `diabetic wound healing ointment`, `diabetic socks for men`, `diabetic shoes for women`, `قدم السكري`, `صندل طبي للقدم السكري`, `كريم القدم السكري`, `جوارب مرضى السكري للرجال`, `حذاء مرضى السكري نسائي`, `أحذية مرضى السكري واسعة للغاية` (extra-wide diabetic shoes)
**Audience:** Older adults and their caregivers.
**Problem or Goal:** Prevent foot damage, pain and wounds.
**What People Appear to Want:** The right socks and shoes, plus a care routine.

### Cluster J: Children with type 1 diabetes (parents)
**Autocomplete Evidence:** `مرضى السكري اطفال`, `السكري النوع الاول` (type 1 diabetes), `مرضى السكري 1`, `لصقات السكر للاطفال`, `جهاز قياس السكر للاطفال`, `diabetes kids`, `diabetes awareness kids`, `type 1 diabetes kit`, `diabetic accessories type 1`, `diabetes type 1 accessories`, `glucose gummies for kids`, `glucose for kids`, `diabetes coloring book`, `diabetes bear`, `diabetes plushie`, `diabetic barbie doll`
**Audience:** Parents aged 30+ of a diagnosed child.
**Problem or Goal:** Explain diabetes to the child, manage hypos, coordinate with school.
**What People Appear to Want:** Kid-friendly tools (toys, coloring, gummies) and organized supplies.

### Cluster K: Travel
**Autocomplete Evidence:** `diabetes travel bag`, `diabetes travel case`, `مرضى السكري حقيبة السفر`, `insulin cooler travel case`, `insulin travel case`, `insulin fridge`, `diabetic travel kit`, `ozempic travel case`, `monjaro pen cooler travel case`, `glp1 travel case tsa approved`
**Audience:** Travelers using insulin or GLP-1.
**Problem or Goal:** Keep medication cool and pass airport security.
**What People Appear to Want:** Storage, and by extension a travel checklist.

### Cluster L: Awareness events, giveaways & professionals (B2B)
**Autocomplete Evidence:** `اليوم العالمي للسكري توزيعات`, `توزيعات يوم السكري` (diabetes day giveaways), `السكري توزيعات`, `مرضى السكري توزيعات`, `يوم السكري العالمي دبابيس` (World Diabetes Day pins), `توعية السكري`, `توعية بمرض السكري`, `بروش السكري` (diabetes brooch), `diabetes awareness pin`, `diabetes awareness day`, `diabetes awareness table cloth`, `diabetes awareness gifts`, `diabetes awareness shirt`, `world diabetes day`, `diabetes world day pins`, `diabetes giveaway`, `diabetes day promotional pen with glucose meter`, `diabetes model`, `diabetic foot model`, `diabetes case studies`, `diabetes in practice`, `oxford handbook of endocrinology and diabetes`
**Audience:** Health educators, nurses, dietitians, school health staff, pharmacies, corporate wellness teams, mostly professionals aged 30+.
**Problem or Goal:** Run an awareness day or patient-education session.
**What People Appear to Want:** Event giveaways, decor and teaching models, which also means **printed and designed materials**.

### Cluster M: Treatment & natural remedies (handle with care)
**Autocomplete Evidence:** `علاج السكري من النوع 2`, `علاج السكري` (diabetes treatment), `مكمل غذائي لمرضى السكري` (supplement for diabetics), `زيت خفض السكري` (oil to lower diabetes), `diabetes herbal medicine`, `blood sugar supplement`, `blood sugar control supplements`, `berberine`
**Audience:** People who want to get off medication or "fix" diabetes.
**My note:** The demand is real, but this is the riskiest area. Any product here should be evidence-based education reviewed by a professional, with **no cure claims**.

---

## 3. Bundle Opportunities

**Bundle 1: "Saudi Diabetes Control Kit" (طقم التحكم بالسكر)**
- Blood sugar log/tracker ← `دفتر قياس السكر`, `متابعة السكر`, `diabetic logbook`, `diabetes health journal`
- 4-week Saudi meal schedule ← `جدول مرضى السكر`, `طعام مرضى السكري`, `food for diabetics type 2`
- Low-GI food chart (rice, bread, dates) ← `low glycemic index`, `رز لمرضى السكري بدون نشويات`, `low gi rice for diabetes`, `diabetes bread`
- A1C & doctor-visit pages ← `جهاز قياس السكر التراكمي في المنزل`, `hba1c home test kit`
- Foot-check chart ← `diabetic foot care`, `diabetic foot test`, `قدم السكري`

**Bundle 2: "Sweet Without the Spike" (حلا بدون ارتفاع)**
- Sugar-free Saudi sweets recipe book ← `معمول بدون سكر مضاف`, `حلويات لمرضى السكري`, `كيك بدون سكر`, `شوكولاته لمرضى السكري`
- Karak, tea & dates guide ← `sugar free karak tea`, `محلي شاي`, `sugar free dates`
- Sweetener conversion chart ← `مونك فروت مع الليلوز`, `سكر راهب`, `سكر زيليتول`, `stevia drops`
- Snack shopping list ← `سناكات مرضى السكري`, `diabetic snacks for adults`, `sugar free biscuits for diabetics`

**Bundle 3: "New Sensor Starter Pack" (for CGM users)**
- How to read your sensor graph ← `حساس السكر`, `فري ستايل ليبري 3`, `قياس السكر المستمر`, `blood sugar reading`
- Spike test log (food → reading) ← `glucose level`, `blood sugar balance`, `glucose goddess book`
- Sensor patch and skin tips ← `cgm sensor patch`, `لصقات السكر`

**Bundle 4: "GLP-1 Journey Kit"**
- Dose-step tracker ← `مونجارو حقن 2.5`… `مونجارو حقن 15`
- High-protein Saudi meal ideas ← `ozempic injection weight loss`, `glp 1 weight loss`, `اكل صحي للدايت بروتين` (healthy diet food, protein)
- Travel checklist ← `ozempic travel case`, `monjaro pen cooler travel case`, `glp1 travel case tsa approved`

**Bundle 5: "Type 1 Parent Kit"**
- School care plan template ← `مرضى السكري اطفال`, `diabetes kids`
- Kid's illustrated story/coloring ← `diabetes coloring book`, `diabetes bear`, `diabetes awareness kids`
- Hypo action card ← `glucose gummies for kids`, `glucose for kids`, `glucose tablets for low blood sugar`

**Bundle 6: "World Diabetes Day Organizer Kit" (B2B)**
- Editable posters, social posts and roll-up ← `توعية السكري`, `توعية بمرض السكري`, `world diabetes day`
- Printable giveaway tags and pin/brooch designs ← `اليوم العالمي للسكري توزيعات`, `يوم السكري العالمي دبابيس`, `بروش السكري`, `diabetes awareness pin`
- Patient handouts and quiz ← `diabetes case studies`, `diabetes in practice`, `diabetes model`

---

## 4. Digital Product Opportunities (15)

### 1. Arabic Blood Sugar Log & Health Tracker (دفتر متابعة السكر)
**Target Customer:** Adults aged 30+ with type 2 diabetes, and adult children tracking a parent's readings.
**Problem/Goal:** Record readings, see patterns, bring clean records to the doctor.
**Amazon Evidence:** `دفتر قياس السكر`, `جدول مرضى السكر`, `متابعة السكر`, `diabetic logbook`, `diabetic notebook`, `diabetes health journal`, `diabetes tracker`, `blood sugar reading`, `glucose level`, `blood sugar app`, `جهاز قياس السكر التراكمي في المنزل`, `hba1c home test kit`, `جهاز قياس الضغط والسكر`, `جهاز قياس السكر ناطق`
**Product:** A 90-day (one A1C cycle) Arabic tracker in printable and spreadsheet versions.
**Format:** Printable PDF (A4/A5) + Google Sheets/Excel with automatic averages and charts.
**What's Included:** Daily reading pages (fasting, before and after meals, bedtime), medicine checkboxes, weekly averages, A1C log, BP and weight page, doctor-visit summary and question list, hypo symptoms card.
**Why It Could Sell:** The only information-product format that appears **in Arabic and English** with direct wording (`دفتر قياس السكر`). It sits next to the biggest cluster on Amazon.sa: meters and sensors, whose buyers all generate numbers.

### 2. Saudi Diabetes Meal Schedule (جدول مرضى السكر: 4 أسابيع)
**Target Customer:** Adults with type 2 diabetes or prediabetes, and the family cook.
**Problem/Goal:** Know what to eat each day, using local food.
**Amazon Evidence:** `جدول مرضى السكر`, `طعام مرضى السكري`, `مرضى السكري اكل`, `food for diabetics type 2`, `diabetic food`, `diabetes healthy eating`, `رز لمرضى السكري بدون نشويات`, `low gi rice for diabetes`, `diabetes bread`, `كتاب طبخ صحي عربي`, `كتاب طبخ صحي سهل`
**Product:** A 4-week Saudi meal plan with portion guidance for rice and bread, plus recipes and shopping lists.
**Format:** PDF ebook + printable weekly fridge schedules.
**What's Included:** 28-day schedule, plate-method guide, kabsa and rice portion guide, 30 easy recipes, weekly shopping lists, eating-out tips.
**Why It Could Sell:** "What to eat" is the most repeated Arabic need ("اكل", "طعام", "جدول"), and rice and bread show up specifically. A dietitian review makes it credible.

### 3. Sugar-Free Saudi Sweets Recipe Book (حلويات بدون سكر لمرضى السكري)
**Target Customer:** People with diabetes and families who host or bake for occasions.
**Problem/Goal:** Enjoy maamoul, cake, chocolate, karak and dessert without the sugar.
**Amazon Evidence:** `حلويات لمرضى السكري`, `حلويات صحية بدون سكر`, `معمول بدون سكر`, `معمول بدون سكر مضاف`, `كيك بدون سكر`, `شوكولاته لمرضى السكري`, `بسكويت لمرضى السكر`, `sugar free karak tea`, `sugar free halwa`, `sugar free dates`, `كتاب وصفات دايت`
**Product:** An Arabic recipe ebook of local sweets and drinks made with sugar substitutes.
**Format:** PDF ebook (later a printed version).
**What's Included:** 30–40 recipes (maamoul, basbousa-style cakes, karak, Arabic coffee pairings, date-based desserts with portion notes), sweetener swap table, "occasion menu" pages.
**Why It Could Sell:** One of the densest Arabic clusters. It's highly local, and **ready-made** sugar-free sweets are already bought, which proves willingness to pay.

### 4. Sweetener Swap Cheat Sheet (دليل المحليات: أيهم أستخدم؟)
**Target Customer:** Anyone switching from sugar.
**Problem/Goal:** Choose between stevia, monk fruit, allulose, xylitol and erythritol, and convert recipes.
**Amazon Evidence:** `ستيفيا`, `مونك فروت بديل السكر`, `مونك فروت بدون اريثريتول`, `مونك فروت مع الليلوز`, `monk fruit sweetener without erythritol`, `monk fruit sweetener with allulose`, `سكر راهب`, `سكر زيليتول`, `سكر لاكانتو`, `سكر دايت`, `محلي شاي`, `sugar free tablets for tea`, `محلي عضوي لمرضى السكري`
**Product:** A comparison and conversion chart.
**Format:** 3–5 page printable PDF + fridge chart.
**What's Included:** Comparison table (taste, baking, GI impact, side effects), cup-to-cup conversion, tea and coffee dosing, "best for maamoul / cake / karak" picks.
**Why It Could Sell:** Shoppers are already comparing at ingredient level ("بدون اريثريتول", "مع الليلوز"), which signals confusion. Very fast to make. A good low-price entry product or free lead magnet.

### 5. Low-GI Saudi Food Chart (جدول المؤشر الجلايسيمي للأكل السعودي)
**Target Customer:** People with diabetes or prediabetes.
**Problem/Goal:** Know which rice, bread, dates and fruits spike less.
**Amazon Evidence:** `low glycemic index`, `low glycemic index rice`, `low glycemic diet`, `low gi rice for diabetes`, `low gi sugar`, `diabetic rice low glycemic`, `رز لمرضى السكري بدون نشويات`, `خبز بر`, `خبز صحي`, `diabetes bread`. Date varieties shoppers type: `تمر سكري` (Sukkari dates), `تمر خلاص` (Khalas dates), `تمر مجدول` (Medjool dates).
**Product:** A color-coded GI chart of common Saudi foods.
**Format:** Printable A3/A4 poster + pocket card + phone wallpaper.
**What's Included:** Green/amber/red lists for rice types, breads, date varieties, fruits and traditional dishes, with swap suggestions.
**Why It Could Sell:** GI and rice searches recur in English and Arabic. Cheap to make and a natural bundle component.

### 6. Arabic CGM/Sensor Starter Guide (دليل حساس السكر للمبتدئين)
**Target Customer:** New users of sensors such as FreeStyle Libre or Dexcom, and their families.
**Problem/Goal:** Understand graphs, arrows, targets, spikes and patches.
**Amazon Evidence:** `حساس السكر`, `فري ستايل ليبري 3`, `حساس السكر ديكسكوم`, `قياس السكر المستمر`, `جهاز السكر في الذراع`, `cgm sensor patch`, `لصقات السكر`, `blood sugar reading`, `glucose level`, `blood sugar app`, `جهاز قياس السكر بالجوال`
**Product:** A plain-language guide to reading and acting on sensor data (with the doctor).
**Format:** PDF guide + short video lessons (optional).
**What's Included:** How to read the graph, trend-arrow meanings, "time in range" explained, food spike experiments, patch and skin tips, travel with a sensor, questions for your doctor.
**Why It Could Sell:** Sensors are among the most suggested products in both languages. Every new user faces a learning curve, and no Arabic guide appears in autocomplete.

### 7. Mounjaro/Ozempic Journey Tracker (متابعة رحلة المونجارو)
**Target Customer:** Adults aged 30+ on GLP-1 injections for diabetes or weight.
**Problem/Goal:** Track dose steps, side effects, weight, protein and water.
**Amazon Evidence:** `مونجارو حقن 2.5`, `مونجارو حقن 5`, `مونجارو حقن 10`, `مونجارو حقن 15`, `مونجارو للتخسيس ابر`, `اوزمبك للتخسيس`, `ozempic injection weight loss`, `glp 1 weight loss`, `ozempic travel case`, `monjaro pen cooler travel case`
**Product:** A tracker that follows the dose ladder the user's doctor sets.
**Format:** Printable PDF + Google Sheets (weight and waist charts).
**What's Included:** Weekly injection log and site rotation, side-effect tracker, protein and water checklist, weight and measurements, travel and storage checklist, doctor-visit notes. **No dosing advice.**
**Why It Could Sell:** Searches are organized by dose step, which is exactly the tracker structure. A large, motivated 30+ audience.

### 8. Insulin Resistance & PCOS Reset Workbook for Women 30+ (مقاومة الإنسولين)
**Target Customer:** Women aged 30+ with insulin resistance, PCOS or prediabetes.
**Problem/Goal:** Improve insulin sensitivity and lose belly fat without relying on pills or teas.
**Amazon Evidence:** `insulin resistance`, `insulin resistance supplements`, `insulin resistance tea`, `مقاومة الانسولين`, `مقاومة الانسولين حبوب`, `metformin for pcos`, `pcos books`, `pcos supplements for women`, `تكيس المبيض`, `انقاص الوزن بسرعة للنساء`, `تخسيس الكرش`
**Product:** An 8-week habit plan with trackers.
**Format:** Printable workbook + optional private group.
**What's Included:** Education pages, meal framework, walking plan, sleep and stress pages, weekly check-ins, measurement tracker.
**Why It Could Sell:** Clear female 30+ audience. The searches show people are looking for a **fix** (pills, tea), and a structured plan is the alternative.

### 9. "Flatten the Spike" 21-Day Challenge (تحدي ٢١ يوم لثبات السكر)
**Target Customer:** People with prediabetes or type 2 diabetes, and health-curious adults who own a meter or sensor.
**Problem/Goal:** Learn which habits flatten their own glucose curve.
**Amazon Evidence:** `glucose goddess book`, `glucose revolution book`, `blood sugar balance`, `diabetic control`, `fasting glucose`, `glucose level`, `blood sugar reading`, `insulin resistance`
**Product:** An original daily habit challenge (food order, walking after meals, balanced breakfast), tested with the user's own meter.
**Format:** Printable challenge + daily WhatsApp/Telegram messages or a mini course.
**What's Included:** 21 daily cards, before/after reading log, Saudi meal examples, progress certificate.
**Why It Could Sell:** Glucose-science books already sell on Amazon.sa. A local, action-based version adds the "do it" layer. Must be **original**, not using those authors' brands.

### 10. Type 1 Diabetes Parent Kit (حقيبة أهالي أطفال السكري)
**Target Customer:** Parents (30+) of a child with type 1 diabetes.
**Problem/Goal:** Explain diabetes to the child and set up school and home routines.
**Amazon Evidence:** `مرضى السكري اطفال`, `السكري النوع الاول`, `لصقات السكر للاطفال`, `جهاز قياس السكر للاطفال`, `diabetes kids`, `diabetes awareness kids`, `type 1 diabetes kit`, `diabetic accessories type 1`, `glucose gummies for kids`, `diabetes coloring book`, `diabetes bear`
**Product:** Arabic/English school care plan + kid's storybook + action cards.
**Format:** Editable docs + printable PDF storybook/coloring + printable cards.
**What's Included:** School care plan template, teacher hypo card, carb cards for common Saudi foods, illustrated story ("my sensor friend"), coloring pages, sticker-chart rewards.
**Why It Could Sell:** A specific, motivated, emotional audience. Parents already buy kid-friendly diabetes items (bears, coloring, gummies).

### 11. World Diabetes Day / Awareness Toolkit (حقيبة اليوم العالمي للسكري) [B2B]
**Target Customer:** Health educators, clinics, pharmacies, schools, corporate wellness.
**Problem/Goal:** Run an awareness event fast, in Arabic.
**Amazon Evidence:** `اليوم العالمي للسكري توزيعات`, `توزيعات يوم السكري`, `السكري توزيعات`, `مرضى السكري توزيعات`, `يوم السكري العالمي دبابيس`, `توعية السكري`, `توعية بمرض السكري`, `بروش السكري`, `diabetes awareness pin`, `diabetes awareness day`, `diabetes awareness table cloth`, `diabetes giveaway`, `diabetes day promotional pen with glucose meter`
**Product:** Editable Canva template pack.
**Format:** Canva templates + printable PDFs.
**What's Included:** Posters, roll-up, social posts, brochure, giveaway tag and sticker designs, risk quiz, pledge cards, slide deck.
**Why It Could Sell:** Many distinct Arabic `توزيعات` (giveaways) and `توعية` (awareness) searches show organizers shopping for event materials. B2B buyers pay more. **Seasonal**: World Diabetes Day is 14 November, so launch around September–October.

### 12. Diabetic Foot Daily Check Kit (فحص قدم السكري اليومي)
**Target Customer:** Older adults with diabetes and their caregivers.
**Problem/Goal:** Catch foot problems early, and buy the right socks and shoes.
**Amazon Evidence:** `diabetic foot care`, `diabetic foot test`, `diabetic foot cream for pain`, `diabetic nail clippers`, `diabetic wound healing ointment`, `قدم السكري`, `صندل طبي للقدم السكري`, `كريم القدم السكري`, `جوارب مرضى السكري للرجال`, `أحذية مرضى السكري واسعة للغاية`
**Product:** A daily foot-check routine and buying guide.
**Format:** Printable chart + short PDF guide.
**What's Included:** Illustrated daily check steps, 30-day check chart, "see your doctor now" warning signs, sock and shoe buying checklist.
**Why It Could Sell:** Footwear and socks form a huge cluster. A low-cost add-on that lifts bundle value.

### 13. Sugar + BP + Cholesterol Health Dashboard (لوحة متابعة السكر والضغط والكوليسترول)
**Target Customer:** People aged 40+ managing two or three conditions, and caregivers.
**Problem/Goal:** Keep all numbers in one place and spot trends.
**Amazon Evidence:** `blood sugar and cholesterol`, `3 in 1 multi-function blood sugar,uric acid,cholesterol monitor`, `glucose cholesterol uric acid test kit`, `جهاز قياس الضغط والسكر`, `ساعة لقياس الضغط والسكر`, `الكوليسترول في الدم`, `diabetes and high cholesterol cookbook`
**Product:** A spreadsheet dashboard with charts and a printable doctor report.
**Format:** Google Sheets/Excel (premium tier of idea #1).
**What's Included:** Input tabs, auto charts, monthly report page, medication list, lab-results history.
**Why It Could Sell:** Shoppers buy multi-function monitors, so they need multi-metric records.

### 14. Diabetic Snack & Supermarket Guide (دليل سناكات وتسوق مرضى السكري)
**Target Customer:** Adults with diabetes doing their own shopping.
**Problem/Goal:** Choose snacks and read labels ("sugar free" doesn't mean "carb free").
**Amazon Evidence:** `سناكات مرضى السكري`, `diabetic snacks for adults`, `diabetic friendly snacks`, `sugar free biscuits for diabetics`, `gullon zero sugar free biscuits`, `diabetic chocolate sugar free`, `sugar free ice cream for diabetic`, `diabetic potato chips`, `ensure diabetes care`, `diabetic protein powder`
**Product:** A label-reading guide and snack list.
**Format:** PDF + printable shopping list.
**What's Included:** Label-reading cheat sheet, 50 snack ideas (home-made and store-bought), portion guide, pharmacy and supermarket shopping list.
**Why It Could Sell:** Many snack and "sugar free" product searches. Buyers need help judging them.

### 15. Diabetes Travel Checklist & Planner (دليل السفر لمرضى السكري)
**Target Customer:** Travelers on insulin or GLP-1.
**Problem/Goal:** Pack correctly, keep medication cool in heat, pass security.
**Amazon Evidence:** `diabetes travel bag`, `diabetes travel case`, `مرضى السكري حقيبة السفر`, `insulin cooler travel case`, `insulin travel case`, `insulin fridge`, `diabetic travel kit`, `ozempic travel case`, `glp1 travel case tsa approved`, `monjaro pen cooler travel case`
**Product:** A trip-planning checklist pack.
**Format:** Printable PDF + editable doctor-letter template.
**What's Included:** Packing checklist, storage temperature guide, time-zone worksheet (to review with your doctor), airport tips, doctor-letter template, emergency card.
**Why It Could Sell:** Consistent travel-case searches across insulin and GLP-1. Simple to make and good bundle filler.

---

## 5. Top 10 Product Ideas (ranked)

Scores are my judgment (1–5) against your six criteria. Ranked by total. Ties are broken first by evidence strength, then by whether it can sell now (not seasonal), then by customer value.

| Rank | Product (idea #) | Evidence | Clear need | Specific audience | Digital fit | Ease | Value | Total | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Arabic Blood Sugar Log & Health Tracker (#1) | 5 | 5 | 4 | 5 | 5 | 4 | **28** | Direct format match in Arabic and English |
| 2 | Saudi Diabetes Meal Schedule (#2) | 5 | 5 | 4 | 4 | 3 | 5 | **26** | Highest customer value; needs dietitian review |
| 3 | Mounjaro/Ozempic Journey Tracker (#7) | 4 | 4 | 5 | 5 | 4 | 4 | **26** | Adjacent to the niche; no dosing advice |
| 4 | World Diabetes Day Toolkit, B2B (#11) | 4 | 4 | 5 | 5 | 4 | 4 | **26** | Seasonal: build Sept, sell Oct–Nov 2027 |
| 5 | Arabic CGM/Sensor Starter Guide (#6) | 4 | 4 | 5 | 4 | 4 | 4 | **25** | Need is inferred from huge device demand |
| 6 | Sugar-Free Saudi Sweets Recipe Book (#3) | 5 | 4 | 4 | 4 | 3 | 4 | **24** | Recipes must be tested |
| 7 | Sweetener Swap Cheat Sheet (#4) | 5 | 4 | 3 | 5 | 5 | 2 | **24** | Best as a free lead magnet or low-price entry |
| 8 | Low-GI Saudi Food Chart (#5) | 4 | 4 | 3 | 5 | 5 | 3 | **24** | Strong bundle component |
| 9 | Type 1 Diabetes Parent Kit (#10) | 3 | 5 | 5 | 4 | 2 | 5 | **24** | Hardest to make accurately; smaller market |
| 10 | Insulin Resistance & PCOS Workbook (#8) | 3 | 4 | 5 | 4 | 3 | 4 | **23** | Clear women-30+ audience |

Not in the top 10: Foot Check Kit, Travel Checklist, Snack Guide, Health Dashboard, 21-Day Challenge. They work best as **bundle components** or upsells.

---

## 6. #1 Product Opportunity: Arabic Blood Sugar Log & Health Tracker (دفتر متابعة السكر)

**What it is:** A 90-day Arabic blood sugar tracker, one full HbA1c cycle, sold as a printable PDF plus a Google Sheets version that calculates averages and draws charts automatically.

**Who it's for:**
- Saudi adults aged 30+ with type 2 diabetes who check with a meter or sensor.
- Adult children (30–50) tracking an elderly parent's sugar. The evidence for this group is `جهاز قياس السكر ناطق` (talking meter) and extra-wide diabetic shoes.

**What problem it solves:** Readings are scattered (meter memory, phone app, scraps of paper), hard to understand, and hard to present to the doctor. The tracker turns them into one clear record with averages, patterns and an A1C history.

**Supporting autocomplete searches:**
- Direct format demand: `دفتر قياس السكر` (from typing دفتر السكر), `جدول مرضى السكر`, `متابعة السكر`, `diabetic logbook`, `diabetic notebook`, `diabetes health journal`, `diabetes tracker`
- Understanding numbers: `blood sugar reading`, `glucose level`, `blood sugar app`, `fasting glucose`
- A1C tracking at home: `جهاز قياس السكر التراكمي في المنزل`, `جهاز قياس السكر التراكمي hba1c`, `hba1c home test kit`, `a1c home test kit`
- Multi-metric tracking: `جهاز قياس الضغط والسكر`, `blood sugar and cholesterol`, `3 in 1 multi-function blood sugar,uric acid,cholesterol monitor`
- The device base that produces the numbers: `جهاز قياس السكر`, `حساس السكر`, `فري ستايل ليبري 3`, `diabetes testing machine`

**Why it ranks #1:**
1. It's the **only product format that Amazon suggests by name in both Arabic and English.** Most other information-product phrases returned nothing.
2. It attaches to the **largest cluster** on Amazon.sa (meters and sensors). Every buyer of those devices produces numbers that need recording.
3. **Easiest to create and verify:** no recipes to test and no medical advice beyond standard reference ranges with "as set by your doctor".
4. It's the **anchor for every bundle**. The meal schedule, GI chart, sweetener sheet and foot check all upsell from it.

**What should be included (full version):**
- Daily page: fasting, before and 2 hours after breakfast, lunch and dinner, bedtime, medicine/insulin taken (yes/no), notes (food, exercise, illness)
- Weekly summary: averages, highs and lows, "what I noticed"
- Monthly page: averages + reading chart
- A1C log: every 3 months, with target set by your doctor
- Blood pressure and weight page
- Medication list, and a doctor-visit page with questions to ask
- Hypo/hyper quick-reference card (reviewed by a licensed professional)
- Caregiver edition cover ("متابعة سكر الوالدة/الوالد", tracking mother's or father's sugar)
- Google Sheets: enter readings, get automatic averages, % of readings in the doctor's target range, and charts, plus a one-page printable doctor report

**Simplest version to test quickly (1 weekend):**
1. **Make:** A 30-day Arabic printable (daily page + weekly summary + doctor-visit page), designed in Canva, exported as PDF. Skip the spreadsheet for now.
2. **Free sample:** A 7-day version given in exchange for a WhatsApp number or email.
3. **Sell:** The full 90-day version on a simple store page (Salla, Zid, or a digital-download page).
4. **Promote:** 3–5 short Saudi-dialect videos (TikTok, Snapchat, Instagram), e.g. "How I keep track of my father's sugar readings" and "What to bring to your diabetes appointment".
5. **Measure:** How many people take the free sample, how many buy, and what buyers ask for. If they ask "what should I eat?", build the Meal Schedule (product idea 2) as the upsell. If they ask about sensors, build the CGM guide (product idea 6).

---

## Cautions (my notes)
- **Health content:** have medical or nutrition content reviewed by a licensed professional (for example a registered dietitian or diabetes educator). Use "target ranges as set by your doctor". Give **no dosing advice** (especially for insulin and GLP-1). Make **no cure or treatment claims**, even though `علاج السكري من النوع 2` shows demand.
- **Brand names:** don't use Glucose Goddess, FreeStyle Libre, Dexcom, Mounjaro or Ozempic names or logos as your product name. Check how you may mention compatibility.
- **Where to sell:** Amazon.sa is product-heavy and doesn't sell printable downloads. Sell the digital version through your own store. A printed version of the log could later be tested on Amazon.sa as a physical notebook.
- **Limits of this data:** autocomplete varies by session and over time, and it doesn't measure volume. This is a snapshot from 19 Dec 2026, taken while signed out.
