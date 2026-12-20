# 19 — Alternative business models, AI automation and lean operating scenarios

Date: 20 December 2026 · Numbers: `07_Financial_Model_3yr.xlsx` (sheets RevenueModels, ScenarioComparison, LeanScenarios, AI_Automation, CategoryEconomics) · Line-by-line justification of every input: `15_Assumption_and_Evidence_Register.xlsx` · Research notes: `Research_Notes/L_financial_benchmarks.md`, `Research_Notes/M_ai_lean_ops.md` · Source IDs: `11_Source_Database.xlsx`.

**Labels used below**
- **FACT**: read in a cited source.
- **ESTIMATE**: arithmetic on sourced inputs.
- **ASSUMPTION**: no evidence was found; it must be tested.

**Note on the existing app.** Muwakkil's app, code and transaction records were not available to this study. The `nasraljyan-sys/nn` repository holds a different project. Anything below that depends on the app is marked, and `17_Historical_Data_and_App_Review.xlsx` is the template for supplying that data.

---

## 1. The question

Which way of charging, and which way of operating, can make money for a founder who has about 8 hours a week and a SAR 3,000 validation budget?

The financial model answers this in three layers:
1. Seven revenue models on one identical funnel (section 2).
2. Six full three-year scenarios (sections 3 and 4).
3. Seven operating modes sized by the founder's hours rather than by demand (section 7).

Sections 5 and 6 cover the qualitative evidence on each model and on AI.

---

## 2. Seven revenue models on the same funnel (sheet `RevenueModels`)

All seven models use the same funnel, taken from scenario 1:
- 1,000 posted requests;
- 50% receive at least one offer;
- 12% of those close;
- 50% of the closes leak (the fee is never paid);
- 2 offers per filled request;
- an SAR 800 average reward.

The prices are blue input cells and can be changed.

| Model | Price tested | Revenue per 1,000 requests (SAR) | Per request (SAR) | Requests a month to cover SAR 15,000* | Does the fee depend on seeing the deal close? | Nearest precedent |
|---|---|---|---|---|---|---|
| **A. Current: 10% of the customer's reward** | 10% | 2,400 | 2.40 | 6,250 | **Yes**, and a WhatsApp or bank-transfer close cannot be seen | Haraj's honour-based 1% [C-S1]. No scaled marketplace found that collects a % of a consumer-posted bounty |
| B. Higher share of the reward | 30% | 7,200 | 7.20 | 2,083 | Yes | UpNest and HomeLight take 25–33% of agent commission, but under signed referral agreements [B-S41] |
| C. Fixed success fee | SAR 250 per deal | 7,500 | 7.50 | 2,000 | Yes | TrueCar earned ≈US$472 per unit from contracted dealers [F-S19] |
| **D. Broker pays per lead (contact unlock)** | SAR 25 × 2.5 unlocks per filled request | 31,250 | 31.25 | 480 | **No**: paid before contact details are released | Thumbtack, Bark, Angi; Carwow moved to dealer pay-per-lead in 2020 [F-S16][F-S17][B-S25]; MyBuilder £2.50–37.50 per shortlist [K-S9] |
| E. Broker subscription | SAR 199/month × 20 paying brokers | 3,980 | 3.98 | 3,769 | No | Deal sells broker packages [C-S17][J-S10]; hipages ARPU ≈A$2,267/yr [K-S1] |
| F. Customer pays to post | SAR 20; 30% still post | 6,000 | 6.00 | 2,500 | No | Speero's SAR 15 quote fee (2019) drew a refund complaint and is no longer visible [I-S21]. Deal's SAR 149 "serious request" rests on one review [J-S10]. Aqar+ SAR 29.99/month includes up to 20 requests, but no review mentions them [J-S11] |
| **G. Managed buying agent** (customer prepays) | SAR 1,250; Muwakkil keeps 50% | 37,500 | 37.50 | 400 | **No**: prepaid, and Muwakkil is the counterparty | US car-buying agents charge US$250–1,500 per car [K-S47][B-S38]; CarEdge's human concierge US$999 versus its AI tier US$49.99–79 [L-S57] |

\*The break-even columns ignore variable costs and marketing. They show only the scale of demand each price implies. Scenario results that include all costs are in section 3.

**What this table shows**
1. **Only models D, E, F and G escape leakage, because their fee does not depend on seeing the deal close.** File 18 found the same in 64 global cases: survivors charge before the outcome or through contracts.
2. **On the same funnel, D and G bring in 13–16 times what A does per request.** Changing the price inside model A cannot close that gap. Tripling the percentage (B) or switching to a fixed success fee (C) roughly triples revenue, but half of it still leaks.
3. **F has the weakest evidence.** The only Saudi parts precedent (Speero's SAR 15) produced a complaint and has disappeared. The property precedents (Deal SAR 149, Aqar+ SAR 29.99/month) are single reviews or bundled features.
4. **E needs brokers who already get enough value to pay monthly.** That requires liquidity Muwakkil has not shown. It is a later-stage model, not a starting model.

---

## 3. Six three-year scenarios (sheet `ScenarioComparison`; live model: `Assumptions!C4` selects 1–6)

### 3.1 The six scenarios

| # | Scenario | Defining inputs (all justified in file 15) |
|---|---|---|
| 1 | Current model, evidence-adjusted | 10% of SAR 800; acquisition SAR 80 per request; fill 50%; close 12%; leakage 50% |
| 2 | Current model, best case | 10% of SAR 800; acquisition SAR 50; fill 60%; close 20%; leakage 30%; SAR 1.1m external funding |
| 3 | Managed buying agent with hired agents | SAR 1,250 prepaid, 50% to the agent; acquisition SAR 150; fill 80%; close 35%; leakage 5%; SAR 40 operating cost per enquiry |
| 4 | Broker-paid leads, used cars | SAR 30 per offer unlock, 2 offers per filled request; no success fee; acquisition SAR 80 |
| 5 | Lean solo founder + AI, managed agent | SAR 990 prepaid; Muwakkil keeps 90% (10% allowance for a helper or inspection); founder does about 5 h of work per completed purchase; acquisition SAR 150; fill 70%; close 35%; leakage 5% |
| 6 | Current model across all categories | Blended ticket SAR 30k; fill 35% (≈100 brokers spread over 8+ categories); close 10%; leakage 55% |

### 3.2 Results

All figures in SAR. Revenue is shown for Y1 / Y2 / Y3.

| # | Revenue | 3-yr net result | Lowest cash point† | Break-even acquisition cost per request‡ vs cost used | LTV:CAC (v2) | Operator hours a week needed |
|---|---|---|---|---|---|---|
| 1 | 670 / 1,524 / 2,470 | **−321,263** | −318,263 | **0.33** vs 80 | 0.00 | 2.0 / 4.5 / 7.3 |
| 2 | 8,279 / 29,066 / 74,900 | **−1,210,923** | −107,923 *after* SAR 1.1m funding | 3.46 vs 50 | 0.07 | 8.7 / 30.5 / 78.6 |
| 3 | 38,865 / 128,085 / 286,282 | **−103,046** (Y1 +9,151) | −100,046 | 120.17 vs 150 | 0.89 | 2.0 / 6.6 / 14.8 |
| 4 | 9,512 / 23,578 / 44,472 | **−319,452** | −316,452 | 26.48 vs 80 | 0.34 | 1.5 / 3.8 / 7.1 |
| 5 | 48,104 / 84,046 / 120,491 | **+62,668** (Y3 −2,985) | **+4,649** | **188.12** vs 150 | **1.37** | 6.6 / 11.5 / 16.5 |
| 6 | 358 / 825 / 1,348 | **−334,802** | −331,802 | **−0.78** (loses money before marketing) vs 70 | −0.01 | 2.0 / 4.6 / 7.5 |

†Starting cash is SAR 3,000 in every scenario. A negative value is money the founder or investors would have to put in.

‡Contribution per request before marketing: the most Muwakkil could pay to acquire a request on its first purchase alone and still break even.

The v1 results (before the evidence review) and the full list of changes are on the same sheet.

### 3.3 What the results mean
- **The current model cannot pay for its own customers.**
  - In scenario 1 each request earns SAR 0.33 after variable costs, against SAR 80 to acquire it. Across all categories (scenario 6) each request *loses* SAR 0.78 before any marketing.
  - Even the best case (scenario 2) earns SAR 3.46 per request against SAR 50 to acquire it. It burns SAR 1.2m in three years. Its fill and close rates are at the top of the published benchmarks: 12% request-to-deal, above the 6–9% that US dealers convert from internet leads [L-S38][L-S39].
- **Broker-paid leads (scenario 4) raise income to SAR 30 per request**, but break even only if requests cost under SAR 26.
  - That rules out paid search: an estimated SAR 73–220 per qualified request in Saudi Google [L-S30–S32].
  - It leaves founder-led, community and broker-referred demand.
  - Whether Saudi brokers will pay to unlock a lead is **untested** (file 15, Desk_vs_Primary question 3).
- **The managed agent with hired agents (scenario 3) has healthy unit contribution (SAR 120 per request) but loses money once marketing costs SAR 150 per request.**
  - Its LTV:CAC is 0.89 on the v2 method, which includes operating cost per request.
  - It becomes viable only if acquisition falls below about SAR 120 or conversion rises.
- **Scenario 5 is the only one with cumulative profit, cash that never goes negative and LTV:CAC above 1.** Section 4 explains why that is weaker than it looks.

---

## 4. What scenario 5 really is: a one-person service business

**4.1 It depends on unpaid founder hours**
- Each completed purchase needs about 5 hours of the founder's own work (search, inspection visit, negotiation), plus 15 minutes per enquiry. Both are ASSUMPTIONS. US agents report 6–10 hours per car [L §15] and US home buyers report 11–20 hours of agent time [M-S46].
- The founder has about **4.8 hours a week for operations**: 8 hours × 60%, since about 40% goes to marketing, broker recruitment and admin [M §4.3].
- Operations need 6.6 h (Y1), 11.5 h (Y2) and 16.5 h (Y3) a week. The model flags the shortfall: **93 h in Y1, 349 h in Y2, 608 h in Y3.**
- The SAR 5,000/month helper in Y3 can absorb the Y3 shortfall. The Y1–Y2 shortfall of **442 hours is unpaid extra founder time**: about 10–11 hours a week in total in Y1 and 15–19 in Y2, against the 8 hours stated.

**4.2 Its profit, fully costed, is small**
- Valuing the 442 extra hours at the model's SAR 100/hour shadow cost (`LeanScenarios!C8`) gives SAR 44k. That leaves about **SAR 18.5k of economic profit over three years**.
- Spread over the founder's total hours (≈1,690–1,980 in three years), the SAR 62.7k profit is **about SAR 32–37 per founder hour**.
- That rate assumes every funnel input holds.

**4.3 It has a low ceiling**
- Y3 revenue of SAR 120k is about 135 completed purchases a year, roughly 11 a month.
- Growing further means hiring agents, which brings back the scenario 3 economics: a loss at SAR 150 per request.
- **This is a small service business, not a scalable marketplace**, unless acquisition costs fall well below SAR 120 a request.

**4.4 Conversion needed to break even, at different acquisition costs** (scenario 5 prices; contribution before fixed costs and founder time)

| Cost to acquire one enquiry (SAR) | Paid, completed purchases needed per enquiry |
|---|---|
| 40 | 6.3% |
| 80 | 10.9% |
| 150 (scenario 5) | 18.9% |
| 250 | 30.4% |

Formula: conversion = (acquisition cost + SAR 15 operating cost) ÷ (SAR 990 × 90% − gateway ≈ SAR 872.7).

**Scenario 5 assumes 23.3%** (fill 70% × close 35% × collected 95%). No Saudi evidence supports that figure; prepayment filters intent, but by how much is unknown.

**The 30-day plan's pass threshold is not enough on its own.** File 10's minimum pass is 3 completed purchases from 40 enquiries, which is 7.5%. That breaks even only if enquiries cost **SAR 50 or less**.
- The test must therefore record the actual cost of each enquiry.
- A "pass" on counts with enquiries costing SAR 100 would still be a loss-making result.
- This rule is added to the kill criteria in file 20.

**Offer A as written in file 10 differs from scenario 5, and is worse.** Offer A:
- pays the supplying broker 50% of the fee;
- buys three Mojaz history reports (SAR 78–119 each) for every deposit.

At the pass-line conversion it can afford only −SAR 11 to +SAR 8 per enquiry at SAR 990. File 20 §3 gives the full table and three corrections. Corrected, it can afford about SAR 56 per enquiry.

---

## 5. Each model: evidence, failure mode, and what would make it work

**A. Current 10% of the reward: do not continue**
- Revenue is SAR 2.40 per request on the evidence-adjusted funnel.
- Leakage cannot be observed (files 08, 18).
- No scaled precedent collects a percentage of a consumer-posted bounty. Zhubajie, the largest, abandoned its ≈20% commission for zero [K-S64][K-S66].
- No price change inside this model reaches break-even (section 3).

**B/C. Higher percentage or fixed success fee: only with licensed contracts**
- Success fees work where the professional is licensed and the referral is contracted: Zillow, Rocket and Clever take 15–40% of the agent's commission [K-S75–S83].
- In Saudi Arabia that is the REGA-licensed property route (file 09: Fal licence, REGA brokerage contract, platform registration from 1 May 2026).
- It is not available to an unlicensed request board.

**D. Broker pays per unlock: test alongside G**
- **For:**
  - It is the dominant survivor model worldwide (Thumbtack, Bark, MyBuilder, Justdial, IndiaMART; file 18 §3.1).
  - Revenue is collected before contact details are released, so there is no leakage.
  - SAR 25–30 sits inside MyBuilder's SAR 12–185 range.
- **Against:**
  - Saudi brokers' willingness to pay is untested.
  - Shared-lead fatigue and lead-quality disputes broke Rated People and GetNinjas [K-S10][K-S16–S20]. The FTC ordered HomeAdvisor to pay up to US$7.2m over misrepresented leads (file 02).
  - Lead revenue needs cheap demand (section 3.3).
- **What would make it work:**
  - route each request to at most 3 brokers;
  - verify buyer intent before release (a deposit or a phone check);
  - credit back bad leads.

**E. Broker subscription: later, not now**
- Useful once 30+ brokers each receive several qualified requests a month.
- Local precedent: Deal's broker packages [J-S10]. An old SAR 290/month price could not be verified.

**F. Customer pays to post: weak, but cheap to test**
- Might work as a refundable deposit that filters out non-serious posters, rather than as a revenue line.
- The SAR 299 deposit in Offer A of the 30-day plan already does this.

**G. Managed buying agent: test first**
- **For:**
  - The customer prepays, so there is no leakage.
  - Fees of US$250–1,500 exist for car-buying agents abroad [K-S47]. CarEdge's human tier is US$999 [L-S57].
  - It directly answers the Saudi used-car trust problem: scams, odometer tampering and deposit fraud are documented [M-S51][I-S52].
- **Against:**
  - The 2015–2019 concierge companies (Magic, GoButler, Fin, Operator, Hello Alfred) all failed or pivoted on labour cost per request [M-S38–S42][K-S49–S59].
  - **No Saudi price evidence** was found for a paid car finder. File 18 lists it as gap 3.
  - It is capacity-bound (section 4).
- **What would make it work:** a narrow scope (used cars in Riyadh within a fixed price band), a fixed deliverable (a shortlist of 3 inspected cars plus negotiation), prepayment, and AI drafting to cut time per case.

**G + D hybrid: what the 30-day plan tests**
- Prepaid managed buyers (Offer A: SAR 299 deposit, SAR 990 total) and SAR 30 broker unlocks (Offer B) run on the same requests.
- Brokers who source cars for managed cases also become the lead-buying supply.

**B2B workshop-parts niche: interview first**
- Independent workshops source hard-to-find parts repeatedly. This is the only category in file 16 with natural repeat frequency.
- Suppliers already pay intermediaries margin or commission.
- Evidence is thin: no Saudi commission rate was found, and 21 scrapyard-runner ads were seen in about four days (12 in Riyadh), none stating a fee [I-S12][I-S13]. No buyer finder-fee precedent exists apart from Speero's SAR 15 [I-S21].
- Cheapest next step: 10 workshop interviews (file 16 §4).

**Seeker subscription (Aqar+-style): only as a property-portal feature**
- Aqar charges SAR 29.99/month for a bundle that includes up to 20 requests [J-S11].
- Muwakkil would compete with a 4.6★, 239k-rating incumbent on its own feature.

**Not researched (evidence NONE):** referral income from inspection centres, car financing or insurance. These are plausible add-ons to a managed agent, but nothing in this study supports a number for them.

---

## 6. AI automation: costs, capability and limits (sheet `AI_Automation`; thread M)

### 6.1 Cost per request (ESTIMATE)
Token budget: about 35,000 input and 3,000 output tokens per request, over roughly 14 model calls for intake, extraction, matching, broker briefs, offer comparison and follow-up [M §1.4].

| Item | SAR per request | Source |
|---|---|---|
| Claude Haiku 5.5 | 0.019 | M-S1 (price page read) |
| GPT-5 nano / GPT-5 mini | 0.011 / 0.055 | M-S3 (snippet) |
| Gemini 3 Flash (preview) | 0.099 | M-S6 (snippet) |
| Claude Sonnet 5.5 / Opus 5.5 | 0.375 / 0.75 | M-S1 |
| Voice-note transcription (90 s) | 0.020–0.034 | M-S10, M-S11 |
| **WhatsApp Business Platform** (15 service + 10 broker templates + 10 follow-ups) | **1.40** if broker messages are utility templates; **3.16** if they count as marketing | M-S13–S15 (BSP copies of Meta's card; Medium) |

- **Messaging, not AI, is the largest variable cost.** From 1 October 2026, service replies inside the 24-hour window are billed at the utility rate after 1,000 free a month per number [M-S15].
- On the current model's SAR 2.40 revenue per request, WhatsApp API fees alone take 58–132% of revenue.

### 6.2 Time saved per request (ESTIMATE; to be timed on the first 20 requests)

| Task | Automatable now? | Manual minutes | With AI | Why a human stays |
|---|---|---|---|---|
| Intake and qualification (text) | Partly | 9 | 2 | Dialect extraction is unbenchmarked; approve the summary |
| Voice notes | Partly | — | — | Read back for confirmation; 15–40% word error rate |
| Broker selection and briefs (≈10 brokers) | Yes | 10 | 2 | Quality is limited by roster data, not by AI |
| Chasing and collecting offers | Yes | 12 | 3 | Answering broker questions |
| Comparing offers | Partly | 10 | 5 | The model invents prices; quote brokers verbatim |
| Closing, fee collection, disputes | No | 15 | 10 | Money and trust: 9% of Saudis trust AI with disputes [M-S48] |
| Fraud and duplicate screening | Partly | — | — | Flags price outliers, reused photos, "deposit first" scripts; cannot verify the car [M-S51] |
| Physical inspection and ownership transfer | No | — | — | Human visit or inspection centre |
| **Total** | | **56** | **22** | **61% of founder minutes saved** |

### 6.3 Quality limits (FACT unless marked)
- **Saudi-dialect speech recognition.**
  - Best academic WER on the SADA corpus is 40.9%. A Saudi-tuned Whisper-small scores 39.2% (vendor-reported) [M-S26].
  - The best open multi-dialect model averages 25.9% [M-S29].
  - A 2026 study found **every one of 11 systems failed on 15–35% of Saudi clips** [M-S28].
- **Saudi-dialect text extraction.**
  - ALLaM 34B scored 4.21/5 on dialect prompts, but the judges were other LLMs [M-S30].
  - **No benchmark tests pulling a structured purchase request out of Saudi chat.** A 50–100-message test set of real Muwakkil requests would settle it.
- **Prices.**
  - Only 85% of 913 AI price answers matched the listed price; wrong answers were off by a median of US$300.
  - Where no price was shown, chatbots still gave one 78.5% of the time [M-S34].
  - **Muwakkil must never let a model state a "fair price"**; it should only tabulate brokers' actual quotes.
- **Customer acceptance.**
  - In Saudi Arabia, 43% say chatbots fell short and 18% say they exceeded expectations [M-S48].
  - Globally, 14% trust AI to complete a purchase without human verification [M-S47].
  - Klarna re-hired human agents in 2025 after calling cost "a too predominant evaluation factor" [M-S43].

### 6.4 Platform and legal limits
- **WhatsApp.** From 15 January 2026, Meta bars general-purpose AI assistants on the Business API. A bot inside a business's own sales flow is still allowed, and WhatsApp data may not be used to train AI [M-S16]. A narrowly scoped "post a purchase request" bot is on the allowed side, but Meta's discretion is a platform risk.
- **PDPL.** Sending customer chats to foreign AI APIs is a cross-border transfer under SDAIA's 2024 Transfer Regulation [M-S35]. October 2026 draft amendments may widen registration duties [M-S36]. In-Kingdom options exist (for example Vertex AI in Google Cloud's Dammam region) [M §2.5].
- **REGA.** Property platforms must host in Saudi Arabia from 1 May 2026 (file 09).
- **Saudi LLMs.** No Saudi LLM has a published API price. Third-party ALLaM prices cost more than Haiku-class models [M-S7–S9].

### 6.5 AI as a product versus AI as an internal tool
- **No evidence was found that Saudi or GCC consumers pay for AI shopping help** [M §5].
- The one priced consumer AI car agent (CarEdge, US) charges US$49.99–79, about 13–20 times less than its own human tier [L-S57].
- OpenAI withdrew in-chat Instant Checkout within about six months [M-S47].
- Saudi capital already funds at least six Arabic WhatsApp AI-agent companies (Mawj, DOO, Wittify.ai, Sawt, Velents/Agent.sa, Gabster) [M-S23]. **That layer can be bought; it is not a moat.**
- **Conclusion:** AI is a cost lever for Muwakkil's operations. Marketing Muwakkil as "AI-powered" invites comparison with free ChatGPT or Gemini. AI makes it free to find goods that are listed online. It does not find off-market cars, plates or parts, which is where a broker network and verification add value.

### 6.6 Effect on the economics
- AI raises one founder's capacity from about 22 to about 57 requests a month in the current model, and from about 2.6 to about 4.2 managed cases a month (section 7).
- **It does not change the sign of the current model's economics.** Every current-model operating mode loses money with or without AI, because revenue per request (SAR 2.40) is below the variable cost of handling it.

---

## 7. Lean operating scenarios (sheet `LeanScenarios`)

### 7.1 Tool stacks (ESTIMATE from list prices; M §4.1)

| Stack | Components | Monthly cost (SAR) | What it does |
|---|---|---|---|
| A. Zero-cost manual | WhatsApp Business app (broadcast lists ≤256; no bot), Google Forms and Sheets, consumer Claude or ChatGPT for drafting, payment link for the fee only | 0–100 | Founder copy-pastes AI drafts |
| B. Light automation | A + Make (free 1,000 ops or US$9–29) + Airtable + small-model API (<SAR 5 at 100 requests) | 35–200 | Form logging, JSON extraction, brief drafts, reminders; WhatsApp still manual |
| C. WhatsApp API bot | BSP inbox (Wati or respond.io US$59–99) ± AI add-on (US$99+) + Meta fees | 300–800 + 1–3 per request | 24/7 intake bot, broker template broadcasts, shared inbox |
| D. Existing Muwakkil app + LLM calls | App + API calls | Hosting unknown + 0.02–0.4 per request | Avoids Meta fees for broker fan-out if brokers use the app. **Not assessed: the app was not available** |

Gateway fees: the model assumes a 1.75% blend (60% mada at 1%, cards at 2.75%) plus SAR 1 per transaction, on Telr's published tier [H-S9][L-S24]. Third-party estimates for Moyasar and Tap run to 2.5–2.9% [M-S25], so get quotes. Charging only Muwakkil's own fee, not the whole reward, keeps gateway cost and the regulatory issues of holding funds small (file 09).

### 7.2 Capacity-limited results (about 20.8 founder hours a month for operations)

| Mode | Revenue model | Founder minutes per request/case | Capacity per month | Contribution at capacity (SAR/month) | SAR per operations hour | After SAR 100/h shadow cost | After marketing to fill capacity |
|---|---|---|---|---|---|---|---|
| 1. Current model, manual (Stack A) | 10% of SAR 800 | 56 | 22 requests | −8 | −0.4 | −2,086 | −1,789 |
| 2. Current model + AI drafting (Stack B) | 10% of SAR 800 | 22 | 57 requests | −48 | −2.3 | −2,126 | −4,583 |
| 3. Current model + WhatsApp API bot (Stack C) | 10% of SAR 800 | 15 | 83 requests | −542 | −26.1 | −2,620 | −7,193 |
| 4. Broker-paid leads + AI (Stack B) | SAR 30 per unlock | 22 | 57 requests | +1,460 | 70.2 | −619 | −3,075 |
| 5. Managed agent, founder alone, manual | SAR 990 prepaid | 480 per case | 2.6 cases | +1,414 | 68.1 | −664 | +635 |
| 6. Managed agent, founder + AI | SAR 990 prepaid | 300 per case | 4.2 cases | **+2,193** | **105.5** | **+115** | **+946** |
| 7. Managed agent with hired part-time agents | SAR 1,250, half to the agent | 60 (founder supervision) | 20.8 cases | +8,112 | 390.3 | +6,033 | +1,876 |

Marketing costs SAR 80 per request in modes 1–4 and SAR 300 per managed case in modes 5–7. All are ASSUMPTIONS from file 15.

**What the modes show**
1. **The current model loses money in every operating mode.** Automation makes the loss bigger, because each extra request processed loses money. A WhatsApp API bot is the worst option (−SAR 542 a month before marketing).
2. **Broker leads pay SAR 70 per founder hour, but only if requests arrive free.** If each request has to be bought at SAR 80, the mode loses SAR 3,075 a month.
3. **Of the founder-run modes, only "managed agent + AI" beats the founder's SAR 100/h shadow wage, and only barely (+SAR 115 a month).** At capacity it brings in about SAR 2,600 a month of revenue.
4. **Hired agents scale the managed model to about 21 cases a month**, but marketing to fill that capacity leaves SAR 1,876 a month. That is still a small business; the reason is the same as in scenario 3.

---

## 8. What is rational to test, and what has to be true

**What to test.** These are tests, not a product build. The brief rules out changing the application during this assignment.
1. **Offer A, the managed used-car buying agent in Riyadh.** SAR 299 deposit, SAR 990 total; a fixed deliverable of 3 inspected options plus negotiation.
2. **Offer B, SAR 30 broker unlocks**, run on the same requests.
3. **Stack A or B only**, at no more than SAR 150 a month for tools.
4. **AI only as an internal drafting tool.** A Haiku-class model or a consumer assistant handles extraction, briefs and offer tables. A human closes every deal and states every price from a broker's quote.

**Conditions, beyond file 10's count thresholds**

| Condition | Threshold | Why |
|---|---|---|
| Cost per enquiry recorded for every channel | Must be measured | Section 4.4: counts alone cannot show break-even |
| Paid, completed purchases ÷ enquiries | ≥ (cost per enquiry + 15) ÷ 873 | Contribution break-even for Offer A |
| Founder hours per accepted case (timed) | ≤ 5 h | Scenario 5's assumption; above about 5.3 h per case, mode 6 falls below the SAR 100/h shadow wage |
| Brokers who pay at least one SAR 30 unlock | ≥ 10 unlocks (file 10), from at least 5 different brokers | One broker buying repeatedly is not a market |
| Leakage on Offer A | 0 balances avoided after a deposit, or one at most | Prepayment is the whole point |

---

## 9. Desk evidence versus what must be decided by customers, brokers or a lawyer

| Assumption that drives the result | Best desk evidence | Status | Decided by |
|---|---|---|---|
| Acquisition cost per request or enquiry | Google CPC SAR 3–65; estimated SAR 15–220 per qualified request [L-S30–S32] | ESTIMATE | Paid experiment (30-day plan) |
| Fill and close rates | US dealer leads convert at 6–9%; Airtasker ≈36% of tasks booked (Low) [L-S38–S42] | ESTIMATE from foreign proxies | Paid experiment |
| Leakage | Haraj honour fee; Zhubajie's collapse [C-S1][K-S66] | DESK-E (no Saudi measure) | Muwakkil's own records (file 17) + experiment |
| Broker willingness to pay per lead | None in KSA; global pay-per-lead survivors | NONE locally | Experiment (Offer B) |
| Customer willingness to prepay a car agent | US$250–1,500 abroad [K-S47]; none found in KSA | NONE locally | Experiment (Offer A) + 10 interviews |
| Founder hours per case | 6–10 h agent benchmark [L §15]; 56/22-minute task model [M §4.3] | ESTIMATE | Time the first 20 requests |
| Dialect extraction accuracy | No relevant benchmark [M-S33] | NONE | 50–100-message internal test set |
| Gateway, WhatsApp and LLM costs | Published or BSP-copied price cards [M-S1–S15][M-S25] | DESK-V/E | Supplier quotes |
| Legality of plate brokerage; licence for managed car buying | Files 09 and 16 | Open (L7) | Lawyer |

The complete register of 45 model inputs and 27 decisive questions is in `15_Assumption_and_Evidence_Register.xlsx`. It shows evidence class, the test that decides each one, and its threshold.
