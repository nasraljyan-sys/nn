# Muwakkil — 30-Day Market Validation Plan (Riyadh)

**Date:** 20 December 2026
**Constraints set by the founder:** budget SAR 3,000 · founder time 8 hours a week (about 34 hours in total) · measure paid transactions, not downloads, registrations or stated interest.
**What this plan does not do:** it adds no application features and changes nothing in the existing app. Everything runs on WhatsApp, a form, a spreadsheet and payment links.

> **Correction (20 December 2026, round two).** Offer A below cannot pay for its own enquiries even if it reaches its pass lines.
> - **Why:** it passes 50% of the fee to the supplying broker and buys three Mojaz reports for every deposit. At the pass-line conversion it can afford only −SAR 11 to +SAR 8 per enquiry at SAR 990.
> - **Before running the test, apply the three corrections in `20_Verdict_Reassessment.md` §3:**
>   1. pay the broker a fixed finder fee (start at SAR 200);
>   2. buy a Mojaz report only for the car the customer chooses;
>   3. add the economic pass rule: measured cost per qualified enquiry must be below what the offer can afford at the measured conversion.
> - **Result:** corrected, Offer A can afford about SAR 56 per enquiry at the pass line.

---

## 1. What the test must decide

The research found no evidence that Saudi consumers pay a stranger a pre-agreed reward to find a car, a part or other goods, and found strong structural reasons why 10% of that reward cannot be collected or fund a business (see `12_Executive_Summary_and_Verdict.md`). The research could not prove a negative. Only real payments can settle it.

The test therefore asks three questions, in order of importance:

| # | Question | Why it matters |
|---|---|---|
| Q1 | Will Riyadh used-car buyers **pay in advance** for someone to find, check and shortlist a car for them? | This is the recommended pivot (a managed buying agent). If nobody prepays, it fails. |
| Q2 | Will brokers **pay a small fee before** receiving a verified buyer's contact? | This is the main alternative revenue model (broker-paid leads), used by every surviving request marketplace abroad. |
| Q3 | Can ten hand-picked brokers deliver **three credible offers within 24 hours**? | Without this there is no marketplace, whatever the pricing. |

A fourth question costs nothing and should be answered before day 1:

| Q0 | Of the roughly 20 brokerage operations Muwakkil recorded in the past, **how many produced a commission that was actually paid to Muwakkil**? | This is the only real data that exists on the current model. (The founder holds these records; the research did not see them.) |

---

## 2. Scope

- **City:** Riyadh only.
- **Category:** used cars only. Decline and log everything else.
- **Segment:** one stated band, for example Japanese and Korean saloons and SUVs, model years 2018–2023, SAR 40,000–90,000. The founder should pick the band the existing brokers cover best.
- **Not in scope:** property (needs a REGA licence), plates, jewellery, parts, B2B.

---

## 3. The two offers being tested

Every person who sends a request is offered both options in the same message. Each request is therefore monetised one way or the other, and the split between the two options is itself a result.

### Offer A — "وكيل شراء" (managed buying agent, customer pays)

- The customer pays a **SAR 299 deposit** by payment link or bank transfer.
- Within **five days** Muwakkil delivers **three cars that match the brief**, each with a Mojaz history report and a broker's written description. If Muwakkil cannot deliver three, the deposit is refunded in full.
- When the customer chooses a car, they pay the **balance of the service fee** before the seller's details and the inspection booking are released. Total fee to test: **SAR 990** in weeks 1–2. In weeks 3–4 move it to **SAR 1,490** if at least four people paid at SAR 990, or to **SAR 690** if fewer than two did.
- The customer pays the inspection centre directly (about SAR 99–599 at published prices [A-S17–S20]).
- Muwakkil pays the broker who supplied the chosen car an agreed share (start at 50% of the fee) after the ownership transfer.

*Why two payments:* asking a stranger for SAR 990 in full before any work risks a false "no". The deposit proves the customer is serious; the balance is collected at the last moment Muwakkil still controls something the customer needs.

### Offer B — free request, broker pays to unlock

- The customer posts for free.
- Muwakkil sends an anonymised brief to three to five brokers.
- A broker who wants the customer's number pays **SAR 30** first (move to SAR 50 in weeks 3–4 if at least half of briefs are unlocked). At most three brokers may unlock one request.
- Muwakkil tells the customer that up to three vetted brokers will call.

### What is deliberately not tested live

The current model — the customer names a reward and Muwakkil takes 10% after the deal — is not run as a third arm. It cannot be measured in 30 days (the deal and the payment happen off-platform), and Q0 answers it from existing records.

---

## 4. Rules that keep the test honest and lawful

1. **Count only money received.** A "yes, I would pay" is recorded as zero.
2. **Deliver the service for real.** Every paying customer gets the work or a refund. No fake checkout pages.
3. **Do not hold money that belongs to someone else.** Collect only Muwakkil's own fee. Holding a customer's reward for a third-party broker is likely a regulated payment service (see `09_Saudi_Regulatory_Assessment.md`).
4. **Use a licensed payment gateway's payment link or a bank transfer with a receipt.** One published rate card shows mada at 1% and cards at 2.75% + SAR 1 [H-S9].
5. **Get consent before messaging.** Contact past app users only if they agreed to be contacted; put a one-line consent statement on the form (personal-data law applies — see the regulatory assessment).
6. **Say what Muwakkil is.** Do not claim licences or guarantees it does not have. State the refund rule in the first message.
7. **Before day 1, ask a Saudi lawyer the two blocking questions** from the regulatory assessment: whether a paid car-finding service needs any licence beyond a commercial registration, and whether taking a prepaid fee for Muwakkil's own service raises any payment-licensing issue. A one-hour consultation is outside the SAR 3,000 budget; if it cannot be funded, start with Offer B and bank-transfer payments only.
8. **Write the thresholds in section 8 down before starting and do not move them.**

---

## 5. Budget (SAR 3,000)

| Item | SAR | Purpose |
|---|---|---|
| Paid advertising test (Snapchat, plus one of X or Instagram), Riyadh only, click-to-WhatsApp | 1,000 | To measure the cost of one qualified enquiry and one paying customer — not to grow |
| Mojaz history reports (pack of 10 at about SAR 828 [A-S9]) | 828 | Included in Offer A shortlists |
| Thank-you vouchers for 10 customer interviews (SAR 30 each) | 300 | Small enough not to bias answers |
| Broker recruitment in person (transport, coffee) | 200 | Ten vetted brokers |
| Payment fees, form, WhatsApp Business tools | 172 | |
| Refunds and contingency | 500 | Protects the refund promise |
| **Total** | **3,000** | |

Published agency figures put Saudi advertising at roughly SAR 14–16 per thousand views and app installs at about USD 1.5–9 [H-S6][H-S7]. These are low-quality sources; the test will produce Muwakkil's own number.

---

## 6. Channels

| Channel | Cost | What to do | What it tests |
|---|---|---|---|
| Past Muwakkil customers and brokers (with consent) | Time | One personal WhatsApp message describing both offers | Whether existing users pay |
| "مطلوب" (wanted) posts on Haraj, X and car groups | Time | Reply individually to people already asking for a car in the segment | Whether existing buyer-request behaviour converts. Haraj's own help pages call these posts rare [E-S33]; count how many exist. |
| Founder's own network and neighbourhood or workplace WhatsApp groups | Time | One post, with a referral thank-you paid only after a completed deal | Referral strength |
| Paid ads, click-to-WhatsApp | SAR 1,000 | Two adverts: one leading with "we find and check the car for you", one leading with "avoid hidden accident damage" | Cost per paying customer; which message works |
| Short founder videos (Snapchat, TikTok, Instagram) | Time | Three videos showing a real Mojaz report and an inspection finding | Organic reach |
| Two partner conversations: a car-finance broker and an employer that relocates staff to Riyadh | Time | Ask for five introductions each | Whether newcomers are an early-adopter group — a hypothesis; the research found no evidence either way |

---

## 7. Week-by-week plan (about 34 hours)

| When | Hours | Work |
|---|---|---|
| **Days 1–3 (preparation)** | 6 | Answer Q0 from past records. Choose the segment. Write the two offers, refund rule and consent line. Set up the WhatsApp Business number, form, spreadsheet and payment link. Call every broker with a past operation; recruit and vet ten; record whether each agrees to the SAR 30 unlock. |
| **Week 1** | 8 | Five customer interviews and five broker interviews (section 9). Message past customers. Start replying to "wanted" posts. Launch adverts at SAR 30 a day. Handle the first requests by hand. |
| **Week 2** | 8 | Five more customer interviews. Deliver shortlists. Collect the first balances. First checkpoint (section 8.3). |
| **Week 3** | 6 | Change the price as per section 3. Keep only the advert and channel with the lowest cost per paying customer. Attend at least one inspection in person. |
| **Week 4** | 6 | Close open deals. Ask each paying customer for one referral. Final tally and decision (section 8). |

Founder time per request must be logged. If handling takes more than 45 minutes per request, 34 hours will not cover the plan — reduce advertising rather than cut service.

---

## 8. Metrics, thresholds and the decision

### 8.1 What is recorded for every request

Request ID · date and time · channel · in or out of segment · offer chosen (A, B, none) · amount paid and date · brokers invited · time of each offer · number of offers within 24 hours · outcome · fee collected · refund · founder minutes · how the customer heard of Muwakkil.

### 8.2 Pass and fail lines (fixed in advance)

| Measure | Pass | Unclear | Fail |
|---|---|---|---|
| **Q1 — customers who pay the Offer A deposit** | 6 or more | 3–5 | 2 or fewer |
| Q1 — share of qualified enquiries that pay the deposit | 15% or more | 5–15% | Under 5% |
| Q1 — balances collected (customer chose a car and paid the rest) | 3 or more | 1–2 | 0 |
| **Q2 — paid broker unlocks** | 10 or more | 4–9 | 3 or fewer |
| Q2 — share of Offer B briefs with at least one paid unlock | 30% or more | 10–30% | Under 10% |
| **Q3 — requests with three offers within 24 hours** | 60% or more | 30–60% | Under 30% |
| Revenue per qualified enquiry (all fees collected ÷ enquiries) | SAR 60 or more | SAR 20–60 | Under SAR 20 |
| Advertising cost per paying customer | Under half the average fee collected | Between half and the full fee | Above the fee |
| Paying customers who came by referral | 1 or more | — | 0 |
| **Volume check — qualified enquiries in 30 days** | 40 or more | 25–39 | Under 25 |

For comparison: the current model earns about SAR 2.40 per posted request on realistic assumptions (`07_Financial_Model_3yr.xlsx`, scenario 1). The pass line of SAR 60 is 25 times that.

These samples are small. Six deposits out of forty enquiries is a signal, not a statistic. The thresholds are set wide apart so that a "pass" or "fail" is unlikely to be noise; the "unclear" band means extend once, not declare success.

### 8.3 Early checkpoint (end of week 2)

- Fewer than 10 qualified enquiries and no payment of any kind: change the message and the channel once, and continue.
- Deposits paid but no shortlist delivered within five days: supply, not demand, is the problem — recruit brokers before spending more on adverts.
- Brokers refuse the unlock fee outright (0 of 10): drop Offer B, record it as a fail, and put all effort into Offer A.

### 8.4 Decision on day 30

| Result | Decision |
|---|---|
| Q1 passes (deposits **and** balances) and the cost per paying customer passes | **Continue the pivot.** Run 60 more days in the same segment with a part-time operator paid from revenue; apply the expansion gate in `08_Liquidity_Strategy.md`. Replace the assumptions in the financial model with the measured numbers. |
| Q1 fails or is unclear, Q2 passes | **Switch to the broker-paid lead model** in used cars. Customers post free; revenue comes from unlocks. Re-test at 100 requests. |
| Q1 and Q2 both unclear | **One extension of 30 days**, same budget cap, with the single best channel and price. No second extension. |
| Q1 and Q2 both fail with 40 or more qualified enquiries | **Stop the consumer marketplace.** The reward-based brokerage idea has then failed its cheapest fair test. Options: keep Muwakkil as a small personal service, redirect to a tool for brokers, or shelve it. |
| Fewer than 25 qualified enquiries | **The test did not run.** The finding is that demand could not be reached at this budget — itself a serious warning. One two-week extension at no more than SAR 500, then treat as a fail. |
| Q3 fails whatever else happens | **Do not build marketplace features.** Fulfil through three or four partner brokers or directly. |
| Q0 shows most past commissions were never paid | Treat the 10%-of-reward model as closed, regardless of the rest. |

---

## 9. Interview guides

Interviews are about what people **did**, not what they say they would do. Ask about the last real purchase. Do not describe Muwakkil until the end. Finish every interview with a real request for payment — the answer to that request is the data.

### 9.1 Buyers (10 interviews, 15–20 minutes) — people who bought a used car in Riyadh in the last 12 months, or are looking now

1. آخر مرة اشتريت سيارة مستعملة، احكِ لي القصة من أول يوم بدأت تدور إلى يوم نقل الملكية.
   *(Tell me the story of your last used-car purchase from the first day of searching to the ownership transfer.)*
2. كم يوم أخذ منك البحث؟ وكم سيارة شفتها على الطبيعة قبل ما تشتري؟
   *(How many days did the search take? How many cars did you see in person?)*
3. وين دورت؟ حراج، معارض، سيارة، معارف، قروبات واتساب؟
   *(Where did you look?)*
4. هل أحد ساعدك — دلّال، صديق يفهم بالسيارات، قريب؟ هل دفعت له شيء؟ كم؟
   *(Did anyone help you — a broker, a friend, a relative? Did you pay them? How much?)*
5. هل دفعت على تقرير موجز أو فحص؟ كم دفعت؟ وكم مرة؟
   *(Did you pay for a history report or an inspection? How much, and how many times?)*
6. وش أسوأ شيء صار لك في التجربة؟ هل تعرضت لغش أو اكتشفت عيب بعد الشراء؟ وش سويت؟
   *(What was the worst part? Were you cheated or did you find a fault afterwards? What did you do?)*
7. لو رجع فيك الوقت، وش كنت بتسوي بشكل مختلف؟
   *(What would you do differently?)*
8. هل سبق كتبت إعلان "مطلوب" لسيارة؟ وش صار بعدها؟
   *(Have you ever posted a "wanted" advert for a car? What happened?)*
9. هل سبق دفعت لأي أحد مبلغ مقدم عشان يدور لك على شيء — سيارة، عقار، قطعة؟
   *(Have you ever paid anyone in advance to find something for you?)*
10. *(For people searching now)* متى ناوي تشتري؟ وش الميزانية والمواصفات؟
    *(When do you plan to buy? Budget and specification?)*
11. **The payment ask:** عندنا خدمة: ندور لك، ونعطيك ثلاث سيارات مطابقة مع تقرير موجز خلال خمسة أيام، والعربون ٢٩٩ ريال يرجع لك كامل إذا ما جبنا لك ثلاث. أرسل لك رابط الدفع الآن؟
    *(We find you three matching cars with history reports within five days; the SAR 299 deposit is fully refunded if we don't. Shall I send you the payment link now?)*
12. *(If no)* وش اللي يخليك ما تدفع؟ السعر، الثقة، ما تحتاج الخدمة، أو شيء ثاني؟
    *(What stops you — price, trust, no need, something else?)*

Record separately: what they **did** (questions 1–10), and whether they **paid** (question 11). Opinions about the idea are not evidence.

### 9.2 Brokers (5–10 interviews, 10–15 minutes)

1. كم سيارة بعت أو جبت لعميل الشهر الماضي؟ *(How many cars did you sell or source last month?)*
2. من وين يجونك العملاء؟ *(Where do your customers come from?)*
3. كم تصرف على الإعلانات أو الاشتراكات بالشهر؟ وعلى أي منصة؟ *(What do you spend on adverts or subscriptions each month, and where?)*
4. كم تأخذ سعي على السيارة عادة؟ ومن يدفعه، البائع أو المشتري؟ *(What commission do you usually take, and who pays it?)*
5. هل دفعت يوماً مقابل رقم عميل أو طلب جاهز؟ كم؟ وهل كان يستاهل؟ *(Have you ever paid for a customer's number or a ready request? How much? Was it worth it?)*
6. من كل عشرة عملاء يكلمونك، كم واحد يشتري فعلاً؟ *(Of ten customers who contact you, how many buy?)*
7. إذا جاك عميل من منصة والمنصة لها نسبة بعد البيع، هل تدفعها؟ بصراحة. *(If a platform sent you a customer and wanted a share after the sale, would you pay it? Honestly.)*
8. **The payment ask:** عندي الآن طلب حقيقي: [المواصفات والميزانية]. رقم العميل بثلاثين ريال، وبحد أقصى ثلاثة وسطاء. تحوّل الآن؟
   *(I have a real request now: [specification and budget]. The customer's number costs SAR 30, limited to three brokers. Will you transfer now?)*
9. *(If no)* وش السعر أو الشرط اللي يخليك تدفع؟ *(What price or condition would make you pay?)*

Question 4 also fills a gap the research could not: the customary broker commission on used cars in Saudi Arabia was not found in any source.

---

## 10. What this test cannot tell you

- **Whether it scales.** Thirty days and SAR 3,000 can show that some people pay. It cannot show the cost of the thousandth customer.
- **Repeat purchase.** People buy cars rarely. Referrals are the only early sign.
- **Other categories.** A result in used cars says nothing about property or parts.
- **Statistical certainty.** With 40 enquiries, results near a threshold are ambiguous by design. That is why there is an "unclear" band and a single extension.
- **The founder's own selling skill.** Early sales made personally by a founder convert better than the same offer sold by an employee or an app. Treat a pass as "worth 60 more days", not as proof of a business.

---

## 11. One-page summary for the wall

1. Used cars, Riyadh, one price band. Nothing else.
2. Two offers: customer pays SAR 299 deposit for a managed search, or broker pays SAR 30 for the number.
3. Count only riyals received.
4. Pass: 6 deposits, 3 balances, or 10 paid unlocks, from at least 40 real enquiries.
5. Fail: 2 or fewer deposits **and** 3 or fewer unlocks.
6. Decide on day 30 using the table in section 8.4. One extension at most.
