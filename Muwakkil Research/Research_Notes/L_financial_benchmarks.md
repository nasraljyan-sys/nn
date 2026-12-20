# L — Evidence base for the financial model's assumptions (Saudi first, global second)

Research date: 2026-12-20. Currency: USD 1 = SAR 3.75 (peg). Scope: test each value in `build/assumptions.json` (S1 = current model realistic, S2 = current model best case, S3 = pivot to managed buying agent) against published evidence.

**Method and limits (read first).**
- Page fetching was blocked for almost every host. One page was read in full: Haraj's FAQ (haraj.com.sa). Everything else is **snippet**: the search tool's extract of the page, not my own reading. The Sources table marks which is which.
- About 45 searches were run, in Arabic and English. Saudi cost data is overwhelmingly agency-blog or salary-aggregator quality. Where a number comes from a vendor with a commercial interest, it is labelled as such.
- For some ad-cost figures the search tool merged several agency pages, so I cannot always say which page carried which number. Those are marked "attribution across pages uncertain" and kept at Low confidence.
- To avoid repetition, figures already in F (take rates, Thumbtack/Bark lead prices, TrueCar per-unit revenue, Gu & Zhu, Hagiu & Wright) and H (Telr rates, app-install ranges, salary conflict) are cited by their existing IDs (F-Sx, H-Sx) and not re-researched unless I found something new.
- "ANALYSIS" = my own arithmetic on the cited inputs.

---

## Key findings

1. **Saudi people costs are higher, and harder to keep flexible, than the model implies for a full-time hire, but S2's three-person Year-3 team (SAR 35k/month) is about right.** Aggregators put a Riyadh customer-service salary at roughly SAR 5,100–9,500 a month [S9][S10][S11]. ZenHR puts a mid-level software engineer at a SAR 18,000 median (12,000–28,000) [S7]. Payscale's entry-level developer data converts to about SAR 6,000–9,000 a month [S8]. A new Saudi hire also costs the employer about 12.75% in GOSI contributions from July 2026 (10% annuities + 2% occupational hazards + 0.75% SANED), although one source gives a lower rate [S1][S2]. A Saudi counts fully towards Nitaqat only at a wage of at least SAR 4,000, and that threshold rises to SAR 5,000 in April 2027 [S3][S4]. The **SAR 5,000 Year-2 "part-time operations assistant"** therefore fits a half-time Saudi (counted as half from SAR 3,000) or a flexible-work (Marn) hourly contract, but not a full-time customer-service hire, whose all-in cost is about SAR 6,500–11,000 (ANALYSIS).

2. **Nitaqat is a fixed obligation from the first hire, not just a growth-stage issue.** Micro-entities (up to nine workers) were brought into Nitaqat and must employ at least one Saudi registered with GOSI. The owner can count as that Saudi if he or she is not counted at another entity [S6]. The founder works on Muwakkil eight hours a week. If he or she is counted at an employer elsewhere, the first Saudi hire becomes mandatory before any visa or expat-related service. Separately, the small-business exemption from the expat levy expires on 21 January 2027, after which each expat costs about SAR 800 a month (SAR 9,600 a year) [S13]. Expat developers are therefore no longer a cheap option in 2027. (REPORTED; Medium. The micro-entity rule source is undated and should be checked on the HRSD/Qiwa Nitaqat manual.)

3. **Government and admin fees are small, so the Year-1 admin line of SAR 500/month is achievable, but only if the founder keeps his or her own books and has no paid office.** The new Commercial Register law (in force since 3 April 2025) replaced renewal with an annual confirmation [S16]. Sources conflict on the fee: SAR 200 for the main register [S15] or SAR 500 for an individual establishment's annual confirmation [S14]. A first legal consultation through a Saudi platform starts at about SAR 100 [S21]. Outsourced bookkeeping by an accounting office is quoted at SAR 1,500–4,000 a month for a small firm [S20], and a registered business address in Riyadh starts at about SAR 750 a month [S17]. Either one alone exceeds the S1/S3 Year-1 admin budget. (ESTIMATE; Low–Medium.)

4. **The technology line (SAR 500/month in Year 1) is supported.** Apple's developer programme costs USD 99 a year (about SAR 31 a month) and Google Play a one-off USD 25 [S27]. Zoho CRM is free for up to three users and USD 14 per user per month on the Standard plan with annual billing [S28]. WhatsApp Business Platform rates for Saudi Arabia are about USD 0.0107 (SAR 0.04) per utility message and USD 0.0576 (SAR 0.22) per marketing message, and service conversations are free [S22][S23]. Meta added SAR billing and *cut* Saudi utility rates in April 2026 [S22]. A thousand transactional notifications a month cost about SAR 40. (VERIFIED for the Meta rate change and the Apple/Google fees; REPORTED for the exact per-message rates.)

5. **The payment-gateway assumptions (1.75% blended + SAR 1) are reasonable and possibly slightly high.** Tap announced mada at 1% capped at SAR 200 from September 2023 [S24]. Telr publishes mada 1% and cards 2.75% + SAR 1 [H-S9]. Moyasar and HyperPay price by private quote, and third-party figures for them conflict (mada anywhere from 1% to 2.5%) [S24][S25]. SAMA's December 2025 fee guide capped some card fees and continues a pattern of regulator-led price cuts [S26]. At a 60% mada mix, 1.75% is a fair blend. (REPORTED; Medium.)

6. **Paid acquisition is the assumption with the weakest support and is probably understated in S1 and S2.** Saudi Google Search clicks are quoted at roughly SAR 4–16 in automotive and SAR 3–65 in real estate. Real-estate cost per lead is quoted anywhere from SAR 60–250 to SAR 350–900 [S30][S31]. The only Saudi automotive "cost per acquisition" figure found (about SAR 573) is explicitly modelled, not measured [S30]. A UAE dealer-marketing blog gives AED 4–25 per car lead [S33]; US search-driven dealer leads average about USD 33–44 (SAR 123–166) [S34]. On these inputs, a *posted, qualified request* from paid search costs about SAR 70–220 (ANALYSIS: SAR 11 per click ÷ a 5–15% landing-to-request rate). Social could be cheaper: at about SAR 14–18 per thousand impressions [S32] (H-S7), a request could cost SAR 15–60 if the creative converts well, but quality is unproven. **The S1 cpr of SAR 40 and S2 of SAR 25 sit at the optimistic end of social and well below search; S3's SAR 150 is consistent with the evidence.** No Saudi marketplace has disclosed its CAC (NOT FOUND).

7. **Influencer marketing does not fit the budget.** Agency guides put Saudi nano-influencer posts at SAR 200–1,500 and micro-influencers at SAR 1,500–8,000 per post; mid-tier Snapchat partnerships at SAR 8,000–35,000; and one agency describes anything under SAR 15,000 a month as "one-off collaborations rather than a programme" [S35]. S1's SAR 250 a month buys at most one nano post. Saudi user-acquisition ad spend fell 11% year on year in AppsFlyer's 2025 data, the only market in its set to contract [S36]; that could lower prices slightly, but I found no Saudi CPI figure for 2025 (NOT FOUND).

8. **Conversion assumptions: S1 is in line with car-dealer evidence, S2 is above the best dealers, and property converts far lower.** The model's request-to-deal rate is fill × close: S1 0.5 × 0.12 = **6%**, S2 0.75 × 0.25 = **18.75%**, S3 0.85 × 0.35 = **29.75%**. US dealer benchmarks: internet leads close at about 6% within 30 days (phone leads 14%, showroom 25%) [S38]; qualified leads close at 12.4% at the average dealer [S37]; and a dealer-software vendor calls above 6% "strong" and 9%+ "top-performing" [S39]. Online real-estate leads convert at 0.4–1.2% per NAR data cited by Inman, quoted second-hand [S40]. **S1's 6% matches an average dealer's internet lead; S2's 19% exceeds what professional dealers with stock and staff achieve; S3's 30% is plausible only because a prepaid fee filters to showroom-grade intent.** For property requests, any value above about 2% would be unsupported.

9. **Request marketplaces do not publish fill rates; the one public proxy suggests a minority of posts become bookings.** Airtasker reported over 2.3 million posted tasks in FY25 [S42] and 835,647 booked tasks in its 2025 preliminary report [S42]. Read naively, that is about 36% booked per post. The two figures may not share a market scope, so I label it ESTIMATE, Low. Airtasker's FY23 report describes management working to raise "task assignment rates" and "completion rates" [S42], and its take rate rose to 17.6% in FY23 [S42]. Thumbtack pros' self-reported win rates range from about 6% to 40% of leads they pay for [S41] (forum anecdotes). **The S1 fill rate of 50% is not contradicted; S2's 75% and S3's 85% are above the only public proxy.**

10. **Measured leakage in academic studies is usually far below the model's 50% (S1), but those studies measure a different thing.** Measured disintermediation rates include: 2–8% on a cargo-delivery platform, rising by 3.95 percentage points (about doubling) after a commission was introduced [S46]; 22.4% across 19,826 Airbnb properties in an unpublished UC Irvine dissertation [S45]; and no more than one in 83 relationships on a home-cleaning app [S47]. Restricting off-platform chat tools cut disintermediation by about 18% in Gu's natural experiment [S44]. A widely quoted "90%" figure traces to a ZBJ self-survey [S44 search context] (UNVERIFIED). **All of these measure customers re-booking the same provider off-platform. Muwakkil's leakage is a broker choosing not to remit a fee on a single, off-platform deal that the platform cannot observe.** That is closer to an honour-system invoice, for which no compliance rate was found. Treat the S1 value of 50% as an untested assumption: it is not supported by data, but the academic numbers do not refute it.

11. **Haraj's fee is stated as an obligation, not on honour, and Haraj charges nothing on property.** Haraj's FAQ (page read) sets the fee at 1% of the sale or rental amount, says it "remains the responsibility of the advertiser until paid", and lists non-payment as grounds for an account ban. It lets fees under SAR 20 be accumulated or donated and exempts real-estate listings entirely [S43]. Two implications follow. (a) The incumbent enforces through account bans on a platform sellers depend on; a new entrant without that dependence has weaker leverage. (b) In property, the incumbent classifieds platform charges 0%, so a reward-based fee competes with free. No figure on Haraj's actual collection rate was found (NOT FOUND). This partly corrects the "honour system" wording in F-S26/RECALL R10.

12. **Broker supply: property has a large, licensed, measurable pool; cars, plates and parts do not.** REGA reported more than 86,000 licensed real-estate brokers and 75 licensed property platforms carrying 685,000 adverts (mid-2025). Coverage says 74,433 brokerage licences were issued in 2025, and individual licences fell year on year in Q3 [S50]. REGA's brokerage report gives the customary commission as about 2.5% of the deal, up to 5% by agreement [S51]. For used-car, plate and parts brokers, I found no headcount, no published fee and no earnings data. Classified adverts by self-described car and plate brokers do not state a fee [S61] (NOT FOUND). The model's broker-economics inputs for cars rest on no data.

13. **Supplier churn on the largest US lead platform runs about 6% a month, between the model's S1 and S2/S3 values.** Third-party analysis of Angi's Q4 2025 results put monthly pro churn at 6.0%, down from 6.5%, and still called it high [S52]. Transacting pros fell 14% in 2024 to about 168,000, and acquired pros fell 27–36% in 2025 [S52]. Angi is a mature brand with paid lead flow. **A new Saudi platform with thin demand is unlikely to beat 6%: S2/S3's 5% looks optimistic; S1's 10% is plausible.** Supply acquisition cost per pro was NOT FOUND for any platform.

14. **Repeat-purchase rates are low but defensible; multi-category does not obviously raise them.** No Saudi study of car ownership length was found. Gulf News reported that UAE and Saudi motorists change cars more often than Americans; UAE estimates range from every 3–4 years to every 5.2 years [S53]. The Saudi fleet's average age is about 8 years (2023–24) per vendor reports [S54], and about 32% of owners seek aftermarket parts each year (Ken Research, ESTIMATE) [S54]. One replacement every 5 years is about 1.7% of owners per month. The model's 0.3–1% per month of *past Muwakkil customers* posting again implies that 20–60% of those replacement events return to Muwakkil (ANALYSIS). That is reasonable for S1 and generous for S2. For rentals, Riyadh's five-year rent freeze from 25 September 2025 and automatic lease renewal [S55] should *reduce* moves, so rental frequency is likely to fall.

15. **Managed-agent (S3) pricing is supported; S3's margin depends on hours per case, which nobody publishes.** Car-buying concierges charge USD 200–1,000 flat (SAR 750–3,750). CarEdge sells a USD 999 human concierge and a USD 149 AI tier [S57]. CarEdge also claims a do-it-yourself buyer spends 14+ hours on the process (vendor) [S65]. Real-estate referral platforms keep 30% (UpNest) to 33% (HomeLight since October 2022) of the agent's commission [S59]. Redfin, which employs its agents, earned a 24.2% gross margin on real-estate services in 2024 [S58]. **S3's SAR 1,250 fee is inside the global band, and a 50% take is a gross split comparable to a referral fee plus agent pay.** If the sourcing agent spends 6–10 hours a case (ASSUMPTION), the SAR 625 left for the agent is SAR 60–100 an hour. That is enough to attract Saudi part-timers but leaves little for verification failures.

16. **Referral assumptions have only generic support.** Shopify calls 1–3% of customers arriving by referral "healthy" for ecommerce [S60]. Extole's median share rate is 20.8% in auto sales and 4.9% in consumer products [S60]. The median K-factor among apps with any virality was 0.45 in one small study [S60]. The model's 0.10–0.30 new requests per completed deal sits inside these bands; 0.25–0.30 (S2/S3) needs a deliberate referral mechanism. (ESTIMATE; Low.)

---

## Detailed evidence

### 1. Operating expenses in Riyadh

#### 1a. Salaries (monthly, SAR)

| Role | Figure | Basis | Label / confidence | Source |
|---|---|---|---|---|
| Customer-service representative (KSA) | Avg 7,150 base | Payscale, national, 2025 | REPORTED (aggregator); Low–Med | [S9] |
| Customer services (Riyadh) | Avg 9,555 (7,825–11,424) | Jooble, Riyadh, 2026 | UNVERIFIED (job-ad aggregator); Low | [S10] (= H-S17) |
| Customer-service rep (KSA) | Avg 5,104; entry ≈ 4,752 | Naukrigulf | REPORTED (aggregator); Low | [S11] |
| Software engineer, 3–7 yrs | 12,000 min / 18,000 median / 28,000 max | ZenHR 2025 guide | REPORTED; Medium | [S7] |
| Entry-level software developer (Riyadh) | Median ≈ SAR 71k/yr (≈ 5,900/month); P10 18k, P90 146k per year | Payscale; small sample, inconsistent labels | REPORTED; Low | [S8] |
| Early-career developer (Riyadh) | Median ≈ SAR 100–108k/yr (≈ 8,300–9,000/month) | Payscale | REPORTED; Low | [S8] |
| Retail model employee | Saudi SAR 5,000; expat SAR 3,000 | Qoyod's August 2026 operating-cost model (illustrative) | ESTIMATE; Low | [S15] |
| Part-time sales / broker recruiter | — | No Saudi part-time sales rate found | NOT FOUND | — |
| Freelance (non-employee) designer | SAR 100–200/hour beginner; 300–600 expert | Saudi freelance rate calculator | UNVERIFIED; Low | [S29 context] |
| App build by agency | From ≈ SAR 15,000 for a simple app/MVP | Saudi pricing guide | REPORTED; Low | [S29] |

Hays and Cooper Fitch Saudi salary guides did not surface (NOT FOUND).

#### 1b. Employment on-costs and rules

| Item | Finding | Label | Source |
|---|---|---|---|
| GOSI, Saudi first registered after 3 July 2024 | Annuities start at 9% each for employer and employee and rise 0.5 pt each July to 11% in 2028; 10% from July 2026, so employer total ≈ 12.75% (10% + 2% hazards + 0.75% SANED) | REPORTED; Medium (sources disagree on the 2026 step) | [S1][S2] |
| GOSI, Saudi already contributing before July 2024 | Employer 11.75% (9% + 2% + 0.75%) | REPORTED; Medium-High | [S1] |
| GOSI, expatriate | Employer pays 2% occupational hazards only | REPORTED; Medium-High | [S1] |
| Nitaqat full count | Saudi wage ≥ SAR 4,000 (since April 2021); half count at SAR 3,000–3,999 | VERIFIED (multiple press + ministry reports) | [S3][S5] |
| Nitaqat threshold rise | SAR 5,000 from 25 April 2027; SAR 6,000 from April 2028 (second step less well confirmed) | REPORTED; Medium | [S4] |
| Part-time Saudi | Counts as half if GOSI paid; minimum wage SAR 3,000 (some sources say 4,000); max two entities | REPORTED; Medium | [S5] |
| Micro-entities (≤ 9 workers) | Must employ at least one Saudi registered with GOSI; the owner may count if not counted elsewhere; otherwise red band and ministry services blocked | REPORTED; Medium (undated article) | [S6] |
| Flexible work (Marn) | Hourly wage; no paid leave, end-of-service or overtime obligations; contract documented on the platform; cap raised to 160 hours/month per employer; hourly minimum NOT FOUND | VERIFIED (HRSD pages, snippet) | [S12] |
| Expat levy, small entities | Exemption for entities of ≤ 9 workers (owner full-time) ends after 21 January 2027; levy SAR 9,600/yr per expat above the Saudi count (SAR 800/month) | REPORTED; Medium | [S13] |
| Medical insurance, Iqama, visa costs | Not researched in this thread | NOT FOUND | — |

**ANALYSIS: all-in monthly cost per hire (excluding medical insurance and recruitment):**

| Hire | Base | + GOSI (12.75%) | All-in | Nitaqat effect |
|---|---|---|---|---|
| Part-time Saudi ops assistant | 3,000–4,000 | 380–510 | **3,400–4,500** | Counts half |
| Flexible-work assistant, 80 h × SAR 40/h (hourly rate is an ASSUMPTION) | 3,200 | per Marn terms (NOT FOUND) | ≈ 3,200–3,600 | One-third count (older rule; verify) |
| Full-time Saudi customer service | 5,100–9,500 | 650–1,210 | **5,750–10,700** | Counts fully |
| Junior developer, Saudi | 6,000–9,000 | 765–1,150 | **6,750–10,150** | Counts fully |
| Mid-level developer | 12,000–18,000 | 1,530–2,300 | **13,500–20,300** | Counts fully |
| Expat junior developer, from 2027 | 6,000–9,000 | 2% = 120–180 + levy 800 | **6,900–9,980** + visa/Iqama | Raises the Saudi ratio needed |

Read against the model: people_y2 = SAR 5,000 (S1, S3) covers a part-time Saudi with margin, or a flexible-work hire; it does not cover a full-time hire. people_y2 = SAR 12,000 (S2) is about one full-time customer-service hire plus a part-timer. people_y3 = SAR 35,000 (S2) is about one customer-service hire, one junior-to-mid developer and one sales/ops person, all Saudi, before medical insurance. people_y3 = SAR 12,000 (S1, S3) is one full-time and one part-time Saudi.

#### 1c. Registration, licences, office, professional services

| Item | Figure | Label | Source |
|---|---|---|---|
| Commercial Register (new law, in force 3 Apr 2025) | Renewal replaced by an annual confirmation; suspension after 90 days unconfirmed; one register per entity | VERIFIED (MoC release, snippet) | [S16] |
| CR annual confirmation fee, individual establishment | SAR 500 (Qoyod blog citing the MoC fee table) **vs** SAR 200 main register (Qoyod's 2026 operating-cost report) | REPORTED; conflict, Low–Medium | [S14][S15] |
| Amendment of CR data | SAR 100 | REPORTED; Low | [S14] |
| Chamber of Commerce subscription | Not found | NOT FOUND | — |
| Municipal (Balady) licence | Fees exist for issue/renewal; amounts not shown; civil-defence billed separately; whether an online-only business needs one was not confirmed | NOT FOUND (amount) | [S19 context] |
| Fal licence (if ever needed) | SAR 300/yr individual; SAR 1,000/yr establishment | already in model | [D-S8] |
| Registered business address (Riyadh) | From SAR 750/month | REPORTED (provider site); Medium | [S17] |
| Private serviced office / coworking desk | From SAR 1,500 / SAR 1,800 per month (one provider); private 2-person office from SAR 3,870 + VAT (aggregator) | REPORTED; Medium | [S17][S18] |
| Incorporation, foreign-investor route | SAR 20,000–25,000 incl. six months' virtual office; MISA licence SAR 60,000 avoidable via entrepreneur track | REPORTED; Medium (applies to foreign founders, not a Saudi sole proprietor) | [S19] |
| Bookkeeping by an accounting office | SAR 1,500–4,000/month for a small firm (< 200 transactions/month); 4,000–9,000 mid-sized | ESTIMATE (vendor template); Low | [S20] |
| Accounting software (Qoyod, Wafeq, Daftra) | Prices not shown in snippets | NOT FOUND | — |
| Legal consultation | From SAR 100 per consultation on a lawyer platform; varies by lawyer | REPORTED (platform's own claim); Low–Medium | [S21] |

**ANALYSIS:** a sole-proprietor CR (SAR 200–500/yr) + one or two legal consultations (SAR 100–1,000 each) + accounting software (assume SAR 100–200/month) comes to roughly SAR 250–400 a month. That fits admin_y1 = SAR 500 (S1, S3). Adding a business address (SAR 750+) or an outsourced bookkeeper (SAR 1,500+) breaks it. S2's SAR 1,500 is adequate for one of the two.

#### 1d. Technology, messaging, payments

| Item | Figure | Label | Source |
|---|---|---|---|
| WhatsApp utility template, KSA | USD 0.0107 ≈ SAR 0.040 | REPORTED (BSP pages, 2026); Medium | [S23] |
| WhatsApp marketing template, KSA | USD 0.0576 ≈ SAR 0.216 (Sleekflow shows 0.066) | REPORTED; Medium | [S23] |
| WhatsApp service conversations | Free since 1 Nov 2024; utility templates inside an open service window free | REPORTED; Medium | [S22][S23] |
| Meta pricing changes | SAR billing currency added 1 Apr 2026; Saudi utility/authentication rates reduced (Oct 2025 and Apr 2026) | VERIFIED (Meta developer changelog, snippet) | [S22] |
| Apple Developer Program | USD 99/yr (≈ SAR 371/yr; a Saudi help article says ≈ SAR 420) | VERIFIED | [S27] |
| Google Play | USD 25 one-off; 15% service fee on the first USD 1M (digital goods only, not relevant to physical goods/services) | VERIFIED | [S27] |
| Zoho CRM | Free up to 3 users; Standard USD 14/user/month annual, 20 monthly; Professional 23 | REPORTED (G2, Apr 2026); Medium | [S28] |
| HubSpot, Typeform, Tally, hosting | Not retrieved | NOT FOUND | — |
| Tap, mada | 1% capped at SAR 200 (from 1 Sep 2023; cap's current status disputed) | REPORTED; Medium | [S24] |
| Telr | mada 1%; cards 2.75% + SAR 1 | REPORTED | [H-S9] |
| Moyasar / HyperPay | Quote-based; third-party claims range from mada 1.0–1.75% + SAR 1 up to 2.5% | UNVERIFIED; Low | [S24][S25] |
| SAMA fee guide (Dec 2025) | Caps on several consumer fees, incl. 2% on international mada purchases | REPORTED; Medium | [S26] |
| mada e-commerce interchange | 0.70% | already in H | [H-S10] |

**ANALYSIS for tech_y1 (SAR 500/month):** Apple ≈ 31 + Zoho free + 1,000 utility messages ≈ 40 + 200 marketing messages ≈ 43 + domain/hosting (unpriced; assume 100–200) ≈ **SAR 215–315/month**. SAR 500 leaves room for one paid SaaS tool. Supported.

### 2. Customer acquisition cost

| Channel / metric | Figure | Label / confidence | Source |
|---|---|---|---|
| Google Search CPC, automotive, KSA | SAR 4–16 (one agency); SAR 11.12 with 1.94% conversion and SAR 573 CPA (a self-described *modelled* aggregate) | ESTIMATE; Low (attribution across pages uncertain) | [S30] |
| Google Search CPC, real estate, KSA | SAR 3–10; SAR 6–18; SAR 20–65 (residential) — about a 6× spread between sources | ESTIMATE; Low | [S30][S31] |
| Real-estate cost per lead, KSA/ME | SAR 60–250 (one source); Google CPL SAR 350–900 (residential, another) | ESTIMATE; Low | [S30][S31] |
| CPM, Snap / Meta / TikTok in-feed, KSA | SAR 14–16; 14–18 (two agencies); TikTok Riyadh USD 6–10 | ESTIMATE; Low | [S32] (= H-S7) |
| App install, KSA | Snapchat USD 1.5–4; Meta 3–7; Google App 4–9 | ESTIMATE; Low | [H-S6] |
| AppsFlyer KSA CPI benchmarks | Only 2023 game/dating categories (USD 0.05–0.82); Saudi UA spend −11% in 2025 | REPORTED; Medium for trend | [S36] |
| UAE car-dealer cost per lead | AED 4–25 (SAR 4–26), method not stated | UNVERIFIED; Low | [S33] |
| US car-dealer search lead | USD 32.79 average; USD 44.26 for automotive-for-sale campaigns (figures do not reconcile) | REPORTED (LocalIQ/WordStream via summary); Medium | [S34] |
| Classifieds-sold leads (YallaMotor CPL campaigns) | Product exists; prices not published | NOT FOUND | [S33 context] |
| Influencer posts, KSA | Nano SAR 200–1,500; micro 1,500–8,000; mid-tier Snapchat SAR 8,000–35,000; "below SAR 15k/month = one-off collaborations" | ESTIMATE (agency); Low | [S35] |
| Mawthooq influencer licence fee | Not confirmed | NOT FOUND | — |
| Saudi marketplace CAC disclosure | None found (only textbook examples) | NOT FOUND | — |
| Online start of purchase journey | 96% of UAE/Saudi car buyers begin online (Roland Berger, quoted second-hand) | REPORTED; Low–Medium | [S64] |

**ANALYSIS — cost per posted request (model item `cpr`).**

| Route | Inputs | Cost per posted request |
|---|---|---|
| Google Search, automotive | CPC SAR 11 ÷ 5–15% landing → request | **SAR 73–220** |
| Google Search, real estate | CPC SAR 6–20 ÷ 5–15% | SAR 40–400 |
| Social (Snap/TikTok/Meta) | CPM SAR 15; CTR 0.5–1% → CPC SAR 1.5–3; ÷ 5–10% | **SAR 15–60** (low intent) |
| App-install route | SAR 6–26 per install ÷ 20–33% installs that post | SAR 18–130 |

Conversion rates from click/install to request are ASSUMPTIONS. The ordering is robust: search is intent-rich but expensive; social is cheap but low intent, and its requests should be expected to convert below the S1 close rate. The cpr of SAR 25 (S2) needs social-led traffic with search-level intent, which the evidence does not show.

### 3. Conversion rates

| Funnel step | Figure | Label | Source |
|---|---|---|---|
| Dealer: qualified lead → sale (US, 2019–20) | 12.4% average; 46.7% of leads mishandled | REPORTED (Foureyes, dealer-CRM data); Medium | [S37] |
| Dealer: all leads, 30-day close (US, recent) | 16.2% overall | REPORTED; Medium | [S37] |
| Dealer: by source, 30-day | Internet 6%; phone 14%; showroom 25%; all leads 10.2% | REPORTED (DemandLocal); Medium | [S38] |
| Dealer software benchmark | > 6% "strong"; 9%+ "top-performing" | REPORTED (vendor); Low–Medium | [S39] |
| Dealer forum targets | Website leads 18–20%; third-party leads 5–7% | UNVERIFIED (forum) | [S37 context] |
| Real estate: online lead → close | 0.4–1.2% (NAR via Inman, second-hand); 2–3% (The Close); top teams 7–9% (Follow Up Boss, via summary) | REPORTED; Low–Medium | [S40] |
| Thumbtack/Bark pro win rate | 6–40% of paid leads (forum self-reports); a 30-day sample showed Thumbtack 22%, Bark 18% booked | UNVERIFIED | [S41] |
| Airtasker posted → booked | FY25 > 2.3m tasks posted; 835,647 booked tasks (2025); ≈ 36% if scopes match | ESTIMATE; Low | [S42] |
| Airtasker take rate | 17.6% FY23 (16.6% FY22), attributed to higher completion and fee changes | REPORTED (company); Medium-High | [S42] |
| Share of requests receiving ≥ 1 quote (Bark, Houzz, Checkatrade) | Not published | NOT FOUND | — |
| Classifieds contact → sale | Not published | NOT FOUND | — |
| TrueCar | No close-rate percentage disclosed; 2024: ≈ 7.0m monthly unique visitors, 355,900 units (cannot be turned into a lead conversion rate) | VERIFIED (10-K, snippet) | [S37 context; TrueCar 10-K FY2024] |
| Negotiation discount, Riyadh used cars | ≈ 5% off listed price | REPORTED (CarSwitch); Low | [S61] |

### 4. Leakage / disintermediation

| Evidence | Figure | Relevance to Muwakkil | Source |
|---|---|---|---|
| Xie & Zhu, cargo-delivery platform | 2–8% disintermediation by context; leakage +3.95 pp (+100.7%) after a commission | Shows commissions cause leakage; repeat B2B relationships | [S46] |
| UC Irvine dissertation, Airbnb | 22.4% average across 19,826 properties | Repeat-guest leakage; unpublished | [S45] |
| Bray et al., home-cleaning app (Kellogg) | ≤ 1 in 83 relationships disintermediated | Counter-evidence: leakage can be small where the platform adds value | [S47] |
| Gu, Skype block natural experiment | Restricting off-platform chat cut disintermediation ≈ 18% | Muwakkil cannot restrict WhatsApp | [S44] |
| ZBJ self-survey | ≈ 90% (survey claim) | UNVERIFIED | [S44 context] |
| Homejoy | Leakage cited as a cause, alongside economics and lawsuits; the 15–20% rebooking figure in F could not be re-confirmed this session | Qualitative | [S48]; F-S12 |
| Upwork | No published circumvention rate; community posts argue it is largely undetectable at scale | Qualitative | [S49] |
| Haraj | Fee 1% of sale/rental, "responsibility of the advertiser until paid", non-payment can lead to a ban; real estate exempt; compliance rate not published | Closest Saudi analogue; collection rate NOT FOUND | [S43] (page read) |

**ANALYSIS.** For Muwakkil, "leakage" combines two things: (i) the broker closes the deal but does not report or pay the fee, and (ii) the customer and broker meet through Muwakkil but close later outside its view. The academic rates (2–22%) relate to (ii) in repeat-service settings with on-platform payment. Neither (i) nor (ii) has been measured for a one-off, off-platform, honour-reported fee. The suggested range for S1 is therefore wide (30–70%), and the item needs a primary measurement (for example, the customer-confirmation rate on 50 closed requests).

### 5. Broker supply economics

| Item | Finding | Label | Source |
|---|---|---|---|
| Licensed real-estate brokers (KSA) | > 86,000 licensed brokers; 75 licensed property platforms; 685,000 adverts (mid-2025). 74,433 brokerage licences in 2025; individual licences fell from 7,468 to 6,325 (Q3 2024 → Q3 2025) | REPORTED (press citing REGA); Medium (the press items do not say whether figures count people or licences) | [S50] |
| Customary property commission | ≈ 2.5% of deal value, up to 5% by agreement | REPORTED (REGA report); Medium-High | [S51] |
| Used-car brokers (count, fees, earnings) | Adverts by self-styled brokers exist but publish no fees | NOT FOUND | [S61] |
| Plate brokers | Premium plates listed at SAR 25,000–55,000 in examples; broker fee not stated | NOT FOUND (fee) | [S61 context] |
| Vehicle ownership transfer via Absher | SAR 380 (230 + VAT on the service part, + 150 government fee) | REPORTED; Medium | [S61] |
| Angi pro churn | Monthly pro churn 6.0% in Q4 2025 (6.5% a year earlier); acquired pros −27% (Q4) / −36% (FY, conflicting); transacting pros −14% in 2024 to ≈ 168k | REPORTED (third-party analysis of filings); Medium | [S52] |
| Supply acquisition cost (Thumbtack, Angi, Bark) | Not disclosed | NOT FOUND | — |

### 6. Repeat purchase / frequency

| Item | Finding | Label | Source |
|---|---|---|---|
| Car replacement cycle | UAE: every 5.2 yrs (Carmudi) or 3–4 yrs (Autodata ME); article says UAE and Saudi motorists change cars more often than in the US; no Saudi-specific figure | REPORTED (dated press); Low–Medium | [S53] |
| Saudi fleet average age | ≈ 7.8–8 years (2023–24), up from ≈ 5.2 (2019) | ESTIMATE (vendor reports, conflicting); Low | [S54] |
| Parts demand | ≈ 32% of owners seek aftermarket parts each year (Ken Research); per-vehicle spend figures conflict wildly (USD 602 modelled vs SAR 23,000 implausible) | ESTIMATE; Low | [S54] |
| Rental moves | Leases typically annual via Ejar; Riyadh rents frozen 5 years from 25 Sep 2025; automatic renewal; landlord refusal limited | VERIFIED (law-firm and REGA summaries) | [S55][S56] |
| Rental move frequency | Not published | NOT FOUND | — |

**ANALYSIS.** One car replacement every 4–6 years means 1.4–2.1% of car-owning customers need another car in a given month. The model's repeat parameter (0.3% S1; 1% S2; 0.5% S3) implies Muwakkil captures about 15–70% of those events, depending on the scenario. Parts are more frequent (≈ 2.7% of owners a month seek parts) but the ticket and reward are tiny (F §1c). The rent freeze lowers the rental-move rate in Riyadh exactly where Muwakkil launches.

### 7. Managed concierge benchmarks

| Item | Figure | Label | Source |
|---|---|---|---|
| Independent car concierge / broker | USD 200–1,000 flat; ≈ USD 1,000 for established human services; some USD 1,000–3,000 | REPORTED (vendor and consumer-finance guides); Medium | [S57]; F-S23 |
| CarEdge | Human concierge USD 999; AI agent USD 149 per car | REPORTED (company); Medium | [S57] |
| Do-it-yourself buyer time | 14+ hours | Vendor claim; Low | [S65] |
| Dealer-paid "free" brokers | Some brokers are paid commissions by dealers | REPORTED (Experian); Medium | [S57] |
| UpNest | 30% of agent commission | REPORTED; Medium | [S59] |
| HomeLight | 25% → 33% from 25 Oct 2022; 30% in six states from 2023 | REPORTED (company help + Inman); Medium-High | [S59] |
| Redfin real-estate services gross margin | 24.2% in 2024 (25.2% in 2023); Q4 2024 21.9% | VERIFIED (company release) | [S58] |
| Time per case, concierge gross margin | Not published | NOT FOUND | — |

---

## Disconfirming / negative evidence

- **Paid acquisition looks more expensive than S1/S2 assume.** Every search-based number found (SAR 4–65 per click; SAR 60–900 per real-estate lead; USD 33–44 per US dealer lead) implies a qualified request costs more than SAR 40 unless it comes from cheap, low-intent social traffic [S30][S31][S33][S34].
- **S2's 18.75% request-to-deal rate is above what professional car dealers achieve on internet leads** (6%, top performers 9%+) [S38][S39], and Muwakkil's brokers have no stock, no showroom and no financing.
- **Property is structurally hostile to the fee:** online property leads convert at about 1% [S40], and the incumbent classifieds platform charges 0% on real estate [S43].
- **Nitaqat and the end of the expat-levy exemption** (21 Jan 2027) remove the "cheap expat hire" option and set a SAR 4,000 → 5,000 wage floor for a Saudi hire to count [S3][S4][S13].
- **Supply churns even on the largest lead platform** (about 6% a month at Angi) [S52].
- **No Saudi evidence exists for car/parts/plate broker earnings, broker numbers or fees**, so the supply side of the current model is untested.
- **For balance, evidence that favours the model:** tech and messaging costs are genuinely low and falling (Meta cut Saudi utility rates) [S22]; gateway fees on mada are about 1% [S24]; academic leakage rates in some settings are far below 50% [S46][S47]; S3's fee level and gross split sit inside global norms [S57][S58][S59].

---

## Gaps (what needs primary research)

1. Cost per *posted request* in Riyadh by channel: run SAR 1,000–2,000 of Snap/TikTok and Google Search tests to one landing page. Nothing published substitutes for this.
2. Leakage: the share of closed requests on which the broker pays, measured by customer confirmation.
3. Broker side: number of active used-car/parts/plate brokers in Riyadh, their current per-deal fee (سعي), and willingness to pay a per-lead or success fee. Needs 15–20 broker interviews.
4. Fill rate and time to first offer on the first 100 real requests.
5. Hours per case for a managed (S3) request; record it from the first cases.
6. Exact current fees: CR annual confirmation (SAR 200 vs 500), Chamber of Commerce, Balady licence for an online-only activity, Marn hourly minimum and GOSI treatment, medical insurance per employee. Check on the MoC/Saudi Business Center, Balady, Qiwa and GOSI portals.
7. Saudi salary data from a reputable survey (Hays, Cooper Fitch, GASTAT or HRDF wage data); aggregator data conflicts by up to 2×.
8. Haraj's actual fee collection rate (ask the company, or survey sellers).
9. A Saudi car-ownership-duration study (insurers, Abdul Latif Jameel or traffic department data).

---

## Assumption-by-assumption table

"Supports / contradicts" refers to the *direction* of the evidence; ranges are my suggestions on the evidence above (ANALYSIS).

| Assumption (id) | Current S1 / S2 / S3 | Evidence found | Verdict | Suggested range | Primary research? |
|---|---|---|---|---|---|
| item_value | 50,000 / 50,000 / 50,000 | Riyadh listings SAR 33k–209k [S61 context]; no new transaction-price data | No new evidence | 40,000–65,000 (unchanged) | N |
| reward | 800 / 800 / 1,250 | Car concierge USD 200–1,000 = SAR 750–3,750 [S57]; AI tier USD 149 ≈ SAR 560 [S57]; property commission 2.5% [S51]; no Saudi buyer-paid finder fee found | Supports S3; S1/S2 plausible but unverified for Saudi | 500–1,500 (cars); 1,000–2,500 for S3 | **Y** |
| take | 10% / 10% / 50% | Referral platforms keep 30–33% of commission [S59]; Airtasker 17.6% [S42]; Redfin GM 24% [S58] | Contradicts 10% as low vs norms; supports S3 as a gross split | 15–30% (S1/S2); 40–60% gross (S3) | Y |
| lead_fee | 0 | Thumbtack/Bark lead prices [F-S16][F-S17]; UAE car lead AED 4–25 [S33] | No Saudi evidence | Test SAR 10–40 | **Y** |
| offers_per | 2 / 3 / 1 | Thumbtack 3+ target [F-S15]; no fill data | No evidence | 1–3 | Y |
| sub_fee / sub_share | 0 | Haraj subscription [C-S2]; Angi moving pros to subscriptions [S52] | No Saudi evidence | Off until liquidity | Y |
| post_fee | 0 | None | No evidence | Off | Y |
| mkt_y1 | 250 / 2,000 / 500 | Nano post SAR 200–1,500; programmes ≥ SAR 15k/month [S35] | S1 too small for influencer use; fine for tests | 500–2,000 for a test period | N |
| mkt_y2 / mkt_y3 | 1k–2k / 10k–30k / 3k–8k | No evidence | No evidence | — | N |
| cpr | 40 / 25 / 150 | Search: SAR 73–220 per request (ANALYSIS on [S30]); social SAR 15–60 low intent [S32]; US dealer lead SAR 123–166 [S34]; RE CPL SAR 60–900 [S30][S31] | **Contradicts S1/S2 (too low for intent-rich traffic); supports S3** | S1 60–150; S2 40–80; S3 150–300 | **Y** |
| org_y1–y3 | 20–60 / 60–300 / 15–80 | No external evidence; founder-time bound [F A5] | No evidence | — | Y |
| referral | 0.10 / 0.25 / 0.30 | Ecommerce 1–3% of customers via referral; auto share rate 20.8%; median K 0.45 [S60] | Weak support (generic) | 0.05–0.20 | Y |
| repeat | 0.3% / 1% / 0.5% per month | Car replacement every 3–6 yrs [S53]; parts sought by 32% of owners/yr [S54]; Riyadh rent freeze reduces moves [S55] | Supports S1/S3; S2 generous | 0.2–0.6% | Y |
| fill | 50% / 75% / 85% | Airtasker ≈ 36% booked per post (Low) [S42]; no published fill rates | No direct evidence; S2/S3 above the only proxy | 30–60% (S1/S2); 60–85% S3 with founder fallback | **Y** |
| close | 12% / 25% / 35% | Dealer internet leads 6%, showroom 25%, all leads 10–16% [S37][S38]; top dealers 9%+ [S39]; property online 0.4–3% [S40] | S1 fill×close = 6% supported; **S2 (18.75%) contradicted**; S3 plausible with prepayment | S1 8–15%; S2 12–20%; S3 25–40% (cars only; property ≤ 5%) | **Y** |
| leak | 50% / 20% / 5% | Measured re-booking leakage 2–22% (different mechanism) [S45][S46][S47]; Haraj enforces by bans, collection rate unknown [S43] | No direct evidence; S3 supported by prepayment logic | S1 30–70%; S2 20–50%; S3 2–10% | **Y** |
| brk_cap | 10 / 15 / 8 | None | No evidence | — | Y |
| brk_min | 10 / 30 / 5 | Analysis only [F C3] | No evidence | — | Y |
| brk_churn | 10% / 5% / 5% | Angi monthly pro churn 6.0–6.5% [S52] | Supports S1; contradicts S2/S3 as optimistic | 8–15% | Y |
| brk_cac | 20 / 50 / 100 | Not disclosed anywhere | No evidence | 50–300 if founder time is costed | Y |
| proc_share | 10% / 100% / 100% | Structural choice | n/a | — | N |
| gw_pct | 1.75% | mada 1% (Tap, Telr); cards 2.75% [S24][H-S9]; others by quote [S25] | Supports (possibly slightly high) | 1.3–2.0% | N |
| gw_fix | SAR 1 | Telr SAR 1 [H-S9] | Supports | 0–1 | N |
| ops_per_req | 2 / 2 / 40 | WhatsApp utility SAR 0.04, marketing 0.22, service free [S22][S23]; Absher transfer SAR 380 if Muwakkil pays it [S61] | Supports | 1–5 (S1/S2); 30–80 (S3) | N |
| people_y1 | 0 | Founder unpaid | n/a (hides cost) | Show shadow cost | N |
| people_y2 | 5,000 / 12,000 / 5,000 | Part-time Saudi 3,400–4,500 all-in; full-time CS 5,750–10,700 [S1][S3][S9][S10][S11] | Supports part-time; contradicts if a full-time hire is meant | 4,000–5,000 part-time; 7,000–11,000 full-time | N |
| people_y3 | 12,000 / 35,000 / 12,000 | 3 Saudi FTEs ≈ 26,000–41,000 all-in excl. insurance (ANALYSIS) [S7][S8][S9] | Supports S2; S1/S3 ≈ 1.5 FTE | S1/S3 10,000–16,000; S2 30,000–45,000 | N |
| tech_y1–y3 | 500 / 800–4,000 | Apple USD 99/yr; Play USD 25; Zoho free–USD 14/user; WhatsApp cents [S22][S23][S27][S28] | Supports | Y1 250–600 | N |
| admin_y1 | 500 / 1,500 / 500 | CR SAR 200–500/yr [S14][S15]; legal from SAR 100 [S21]; bookkeeping office SAR 1,500–4,000/month [S20]; address from SAR 750/month [S17] | Supports only if self-bookkeeping and no office | 300–600 lean; 2,000–3,500 with outsourced books | N |
| admin_y2 / y3 | 800–1,000 / 3,000–5,000 | Bookkeeping SAR 1,500–4,000 [S20] | S1/S3 Y2–Y3 values look low once turnover requires proper books and VAT | 1,500–3,000 | N |
| cash0, fund_y1–y3 | 3,000 / 100k–600k | Not in this thread | — | — | N |

---

## Sources

"Read": **page** = I opened and read the page; **snippet** = I saw only the search tool's extract.

| ID | Claim supported | Title | Publisher | URL | Published | Read | Type | Confidence |
|---|---|---|---|---|---|---|---|---|
| S1 | New-hire GOSI schedule; 2026 rates; expat 2% | GOSI deduction percentage | Sabbar | https://sabbar.com/en/blog/gosi-deduction-percentage | 2026 | snippet | company (HR vendor) | Medium |
| S2 | Conflicting 2026 GOSI step (9.5%) | Understanding GOSI: guide for employers | greytHR | https://www.greythr.com/middle-east/blog/GOSI-compliance-in-saudi-arabia/ | 2025–26 | snippet | company | Low–Medium |
| S3 | Saudi counted in Nitaqat at ≥ SAR 4,000 from Apr 2021 | Decision to raise minimum wage for Saudis under Nitaqat to SAR 4,000 comes into effect | Argaam | https://www.argaam.com/en/article/articledetail/id/1460333 | 2021 | snippet | press | High |
| S4 | Threshold to SAR 5,000 (Apr 2027), SAR 6,000 (2028) | Saudi Arabia to raise minimum wage threshold | Zawya | https://www.zawya.com/en/economy/saudi-arabia-to-raise-minimum-wage-threshold-1850572 | 2025–26 | snippet | press | Medium |
| S5 | Half count SAR 3,000–3,999; part-time rules | Nitaqat Saudi employee count | Sabbar | https://sabbar.com/en/blog/nitaqat-saudi-employee-count | 2026 | snippet | company | Medium |
| S6 | Micro-entities must employ one Saudi; owner may count | (Nitaqat micro-entities article) | Sayidaty | https://www.sayidaty.net/node/54548 | undated | snippet | press | Medium–Low |
| S7 | Software engineer SAR 12k/18k/28k | Saudi Arabia Salary Guide 2025 | ZenHR | https://www.zenhr.com/en/salary-guide-ksa | 2025 | snippet | company (HR vendor) | Medium |
| S8 | Entry/early-career developer pay, Riyadh | Entry-Level Software Developer Salary, Riyadh | Payscale | https://www.payscale.com/research/SA/Job=Software_Developer/Salary/0bd8a545/Entry-Level-Riyadh | 2025–26 | snippet | research-vendor | Low |
| S9 | CSR average SAR 7,150 | Customer Service Representative Salary in Saudi Arabia | Payscale | https://payscale.com/research/SA/Job=Customer_Service_Representative_(CSR)/Salary | 2025 | snippet | research-vendor | Low–Medium |
| S10 | Customer services Riyadh SAR 9,555 | Customer services salary, Riyadh | Jooble | https://sa.jooble.org/salary/customer-services/Riyadh | 2026 | snippet | company (aggregator) | Low |
| S11 | CSR SAR 5,104; entry 4,752 | CSR salary in Saudi Arabia | Naukrigulf | https://www.naukrigulf.com/salaries/customer-service-representative-salary-in-saudi-arabia | undated | snippet | company (aggregator) | Low |
| S12 | Flexible work: hourly, no leave/EOSB; 160 h/month cap | Flexible work service | HRSD | https://www.hrsd.gov.sa/ministry-services/services/819427 | undated | snippet | official | Medium–High |
| S13 | Small-entity expat-levy exemption ends 21 Jan 2027; SAR 9,600/yr | (Expat levy exemption report) | Okaz | https://www.okaz.com.sa/local/na/2231502 | 2026 | snippet | press | Medium |
| S14 | CR annual confirmation SAR 500 (individual); amendment SAR 100 | السجل التجاري الإلكتروني | Qoyod blog | https://www.qoyod.com/blog/business-management/%D8%A7%D9%84%D8%B3%D8%AC%D9%84-%D8%A7%D9%84%D8%AA%D8%AC%D8%A7%D8%B1%D9%8A-%D8%A7%D9%84%D8%A5%D9%84%D9%83%D8%AA%D8%B1%D9%88%D9%86%D9%8A/ | 2025 | snippet | company | Low–Medium |
| S15 | CR fee SAR 200; illustrative salaries; operating-cost model | Business operating costs in Saudi Arabia | Qoyod | https://www.qoyod.com/en/reports/business-operating-costs-saudi/ | Aug 2026 | snippet | company | Low–Medium |
| S16 | New CR law in force 3 Apr 2025; annual confirmation | (MoC news release) | Ministry of Commerce | https://mc.gov.sa/ar/mediacenter/News/Pages/03-04-25-01.aspx | Apr 2025 | snippet | official | High |
| S17 | Business address from SAR 750/month; office 1,500; coworking 1,800 | Office solutions packages | Motaded | https://motaded.com.sa/ar/office-solutions-packages | undated | snippet | company | Medium |
| S18 | 2-person office from SAR 3,870 + VAT; coworking listings | Coworking spaces in Riyadh | Workin.space | https://workin.space/ar/saudi-arabia/riyadh | undated | snippet | company (aggregator) | Low–Medium |
| S19 | Incorporation SAR 20–25k (foreign route); MISA SAR 60k avoidable; hotdesk advice | Tawaref series: the truth about Saudi landing hard costs | Wamda | https://www.wamda.com/en/2024/03/tawaref-series-truth-saudi-landing-hard-costs | Mar–May 2024 | snippet | press (guest) | Medium |
| S20 | Bookkeeping SAR 1,500–4,000/month (small) | نموذج تخطيط طلب عرض خدمة محاسبية | Qoyod | https://www.qoyod.com/templates/%d9%86%d9%85%d9%88%d8%b0%d8%ac-%d8%aa%d8%ae%d8%b7%d9%8a%d8%b7-%d8%b7%d9%84%d8%a8-%d8%b9%d8%b1%d8%b6-%d8%ae%d8%af%d9%85%d8%a9-%d9%85%d8%ad%d8%a7%d8%b3%d8%a8%d9%8a%d8%a9/ | undated | snippet | company | Low |
| S21 | Legal consultation from SAR 100 | كم سعر استشارة محامي؟ | Bynh | https://bynh.sa/%d9%83%d9%85-%d8%b3%d8%b9%d8%b1-%d8%a7%d8%b3%d8%aa%d8%b4%d8%a7%d8%b1%d8%a9-%d9%85%d8%ad%d8%a7%d9%85%d9%8a%d8%9f/ | undated | snippet | company | Low–Medium |
| S22 | SAR billing from 1 Apr 2026; Saudi utility rates cut; free service conversations | Pricing on the WhatsApp Business Platform | Meta for Developers | https://developers.facebook.com/docs/whatsapp/pricing | 2026 | snippet | official (company) | High |
| S23 | KSA marketing USD 0.0576, utility 0.0107 (Sleekflow 0.066/0.012) | WhatsApp API pricing Saudi Arabia; WhatsApp Business API pricing | ChatMaxima; Sleekflow | https://chatmaxima.com/whatsapp-api-pricing/saudi-arabia/ ; https://help.sleekflow.io/en_US/whatsapp/pricing | 2026 | snippet | company (BSPs) | Medium |
| S24 | Tap mada 1% cap SAR 200 (2023); cap status disputed; third-party rates | Saudi payment gateway fees for startups 2026 | Startupik | https://startupik.com/saudi-payment-gateway-fees-startups-2026/ | 2026 | snippet | press (blog) | Medium–Low |
| S25 | Moyasar/Tap/HyperPay rates by quote; conflicting third-party figures | Payment gateway comparison: Moyasar, Tap, HyperPay | Origami | https://origami.sa/en/blog/payment-gateway-comparison-moyasar-tap-hyperpay/ | undated | snippet | company | Low |
| S26 | SAMA Dec 2025 fee guide; 2% cap on international mada | SAMA cuts banking and payment service fees under new guide | Saudi Gazette | https://saudigazette.com.sa/article/657623/SAUDI-ARABIA/SAMA-cuts-banking-and-payment-service-fees-under-new-guide | Dec 2025 | snippet | press | Medium–High |
| S27 | Apple USD 99/yr; Google Play USD 25; 15% tiers | Google Play and Apple App Store fees | SplitMetrics (+ Apple membership page) | https://splitmetrics.com/blog/google-play-apple-app-store-fees/ ; https://developer-mdn.apple.com/programs/whats-included/ | Aug 2025 | snippet | press / official | High |
| S28 | Zoho CRM free ≤ 3 users; USD 14/20/23/40/52 | Zoho CRM pricing | G2 | https://www.g2.com/products/zoho-crm/pricing | Apr 2026 | snippet | research-vendor | Medium |
| S29 | App builds from ≈ SAR 15,000; freelancer hourly calculator | App development cost in Saudi Arabia | Almaal | https://almaal.org/app-development-cost-saudi | 2026 | snippet | press (blog) | Low |
| S30 | KSA Google CPC by industry; automotive SAR 4–16 / SAR 11.12 modelled; RE CPL SAR 60–250 / 350–900 (attribution across pages uncertain) | Google Ads cost Saudi Arabia benchmarks; Average CPC Saudi Arabia 2026; Google Ads cost in Saudi Arabia | Alshammari; Bigalc; Adbenchly | https://alshammari.sa/blog/google-ads-cost-saudi-arabia/ ; https://bigalc.ae/blog/average-cpc-saudi-arabia-2026 ; https://adbenchly.com/country/saudi-arabia/ | 2026 | snippet | company (agency/modelled) | Low |
| S31 | Real-estate PPC costs in the Middle East | Cost of PPC for real estate in the Middle East | GetSold | https://getsold.ae/cost-of-ppc-real-estate-middle-east/ | 2026 | snippet | company (agency) | Low |
| S32 | CPM SAR 14–16 on Snap/Meta/TikTok | Snapchat, Meta, TikTok KSA benchmarks | RankRush KSA | https://rankrushksa.com/blog/social-media/snapchat-meta-tiktok-ksa-benchmarks/ | 2026 | snippet | company (agency) | Low |
| S33 | UAE dealer CPL AED 4–25; YallaMotor CPL product | Car dealership marketing Dubai; YallaMotor advertising | Clozer; YallaMotor | https://clozer.pages.dev/blog/car-dealership-marketing-dubai.html ; https://www.yallamotor.com/advertise/advertising | 2026 | snippet | company | Low |
| S34 | US dealer search lead USD 32.79 / 44.26 | Automotive marketing benchmarks 2026; Automotive search advertising benchmarks | Foundry CRO; LocalIQ | https://foundrycro.com/blog/automotive-marketing-benchmarks-2026/ ; https://localiq.com/blog/automotive-search-advertising-benchmarks/ | 2026 | snippet | company | Medium |
| S35 | Saudi influencer rates by tier; retainer threshold | Saudi Arabia influencer rates by tier; Influencer marketing Saudi Arabia | Starngage; RankRush KSA | https://starngage.com/plus/sr/blog/saudi-arabia-influencer-rates-by-tier-nano-to-mega-pricing-guide ; https://rankrushksa.com/blog/social-media/influencer-marketing-saudi-arabia/ | 2026 | snippet | company | Low |
| S36 | Saudi UA spend −11% in 2025 | Top 5 data trends report 2025 | AppsFlyer | https://www.appsflyer.com/resources/reports/top-5-data-trends-report-2025/ | 2025 | snippet | research-vendor | Medium |
| S37 | Dealer close rate 12.4% (qualified); 16.2% 30-day | Lead handling and sales benchmarks for auto dealers; 30-day dealer close rate | Foureyes | https://foureyes.io/learn/lead-handling-sales-benchmarks-for-auto-dealers ; https://foureyes.io/resources/30-day-dealer-close-rate | 2021; 2025 | snippet | research-vendor | Medium |
| S38 | Internet 6%, phone 14%, showroom 25%, all 10.2% | Dealership website conversion rate statistics | DemandLocal | https://www.demandlocal.com/blog/dealership-website-conversion-rate-statistics/ | 2025–26 | snippet | company | Medium–Low |
| S39 | > 6% strong; 9%+ top dealers | Measuring ROI in automotive retail | Keyloop | https://keyloop.com/blog/industry-insights/measuring-roi-in-automotive-retail | undated | snippet | company | Low–Medium |
| S40 | Online RE leads 0.4–1.2% (NAR via Inman) | Real estate leads: online conversion path | Placester | https://placester.com/real-estate-marketing-academy/real-estate-leads-online-conversion-path/ | undated | snippet | company | Low–Medium |
| S41 | Thumbtack pro win rates 6–40% | Leads/hired & income/advertisement ratios | Thumbtack Community | https://community.thumbtack.com/discussion/2264/leads-hired-income-advertisement-ratios | 2025–26 | snippet | forum | Low |
| S42 | Airtasker FY25 2.3m posted; 835,647 booked (2025); FY23 take rate 17.6%; assignment/completion focus | 2025 Annual Report; Appendix 4E FY25; FY23 coverage | Airtasker (ASX); Business News Australia | https://investors.airtasker.com/announcements/7235496 ; https://announcements.asx.com.au/asxpdf/20250828/pdf/06nhm6dp7f5rfz.pdf ; https://www.businessnewsaustralia.com/articles/airtasker-defies-drop-in-tasks-posted-by-consumers-to-drive-revenue-to-a-new-high.html | 2023–2025 | snippet | company / press | Medium (ratio Low) |
| S43 | Haraj 1% fee, obligation, bans, RE exempt, < SAR 20 accumulation | FAQ | Haraj | https://haraj.com.sa/en/faq | undated (accessed 2026-12-20) | **page** | company | High (for stated policy) |
| S44 | Restricting off-platform chat cut disintermediation ≈ 18% | Technology and disintermediation in online marketplaces | Grace Gu (Wharton Mack Institute / Management Science) | https://mackinstitute.wharton.upenn.edu/wp-content/uploads/2021/03/Gu-Grace_Technology-and-Disintermediation-in-Online-Marketplaces.pdf | 2021 / 2025 | snippet | academic | Medium–High |
| S45 | Airbnb disintermediation 22.4% (19,826 properties) | UC Irvine dissertation | UC Irvine (eScholarship) | https://escholarship.org/content/qt1d94g1mh/qt1d94g1mh.pdf | undated | snippet | academic (unpublished) | Medium–Low |
| S46 | Cargo platform 2–8%; +3.95 pp after commission | Platform leakage: incentive conflicts in two-sided markets | Xie & Zhu (BU Platform Strategy Symposium) | https://questromworld.bu.edu/platformstrategy/wp-content/uploads/sites/49/2023/06/PlatStrat2023_paper_27.pdf | 2023 | snippet | academic (WP) | Medium |
| S47 | ≤ 1 in 83 relationships disintermediated (home cleaning) | A disquieting lack of evidence for disintermediation | Bray et al. (Kellogg) | https://www.kellogg.northwestern.edu/academics-research/research/detail/2023/a-disquieting-lack-of-evidence-for-disintermediation-in-a/ | 2023 (Service Science 2026) | snippet | academic | Medium |
| S48 | Homejoy leakage as a cause | Why Homejoy failed | TechCrunch | https://techcrunch.com/2015/07/31/why-homejoy-failed-and-the-future-of-the-on-demand-economy | Jul 2015 | snippet | press | Medium |
| S49 | Upwork circumvention largely undetectable (opinion) | Upwork should start building up its anti-circumvention unit | Upwork Community | https://community.upwork.com/t5/Freelancers/Upwork-should-start-building-up-its-anti-circumvention-unit/m-p/1283969/highlight/true | Mar 2023 | snippet | forum | Low |
| S50 | > 86k licensed RE brokers, 75 platforms, 685k adverts; 74,433 licences in 2025; individual licences down | (REGA data coverage) | Okaz; Al-Watan; REGA | https://www.okaz.com.sa/economy/na/2205560 ; https://www.alwatan.com.sa/article/1190303 ; https://rega.gov.sa/media-center/الأخبار-والإعلانات/هيئة-العقار-97-نمو-بعقود-الوساطة-في-الربع-الأول-2025/ | 2025–26 | snippet (attribution across pages uncertain) | press / official | Medium |
| S51 | RE commission ≈ 2.5%, up to 5% | تقرير الوساطة العقارية | REGA | https://rega.gov.sa/media/wkfdtv3y/تقرير-الوساطة-العقارية.pdf | undated | snippet | official | Medium–High |
| S52 | Angi pro churn 6.0%/month; transacting pros −14% to 168k; acquired pros −27/−36% | Angi Q4 deep dive; Angi earnings 2025 annual | Barchart (StockStory); Panabee | https://www.barchart.com/story/news/164455/angi-q4-deep-dive-traffic-headwinds-cost-cuts-and-ai-product-expansion ; https://www.panabee.com/news/angi-earnings-2025-annual | 2025–26 | snippet | press (analysis of filings) | Medium |
| S53 | UAE/Saudi change cars more often; UAE 5.2 yrs / 3–4 yrs | Motorists in UAE and Saudi change cars more often than in US | Gulf News | https://gulfnews.com/business/motorists-in-uae-and-saudi-change-cars-more-often-than-in-us-1.1566380 | c. 2015 | snippet | press | Low–Medium |
| S54 | Fleet age ≈ 8 yrs; 32% of owners seek parts annually | KSA automotive aftermarket market | Ken Research (and other vendors) | https://www.kenresearch.com/industry-reports/ksa-automotive-aftermarket-market | 2024–25 | snippet | research-vendor | Low |
| S55 | Riyadh 5-year rent freeze from 25 Sep 2025; auto-renewal | Saudi Arabia introduces rent controls and automatic lease renewal | King & Spalding | https://www.kslaw.com/news-and-insights/saudi-arabia-introduces-rent-controls-and-automatic-lease-renewal | 2025 | snippet | press (law firm) | High |
| S56 | Leases typically annual via Ejar | Saudi Arabia lease agreements | Expat Focus | https://www.expatfocus.com/saudi-arabia/guide/saudi-arabia-lease-agreements | undated | snippet | press | Medium |
| S57 | Concierge USD 200–1,000; CarEdge 999 / AI 149; dealer-paid brokers | Car buying concierge: costs; Car-buying services | CarWhere; Experian | https://www.carwhere.com/guides/car-buying-concierge ; https://www.experian.com/blogs/ask-experian/car-buying-services-what-you-need-to-know/ | 2025–26 | snippet | company / press | Medium |
| S58 | Redfin RE services GM 24.2% (2024) | Redfin reports Q4 and full-year 2024 results | Redfin | https://investors.redfin.com/news-events/press-releases/detail/1281/redfin-reports-fourth-quarter-and-full-year-2024-financial | Feb 2025 | snippet | company (filing) | High |
| S59 | HomeLight 25% → 33% (Oct 2022); UpNest 30% | HomeLight raises agent referral fee to 33%; UpNest review | Inman; Bankrate | https://inman.com/2022/10/25/homelight-raises-real-estate-agent-referral-fee-to-33 ; https://bankrate.com/real-estate/upnest-review | 2022; undated | snippet | press | Medium–High |
| S60 | Referral rate 1–3% (ecom); Extole auto share 20.8%; median K 0.45 | Referral rate; Extole benchmarks; K-factor benchmarks | Shopify; Extole; Saxifrage | https://www.shopify.com/blog/referral-rate ; https://docs.extole.com/guides/dashboards-and-reporting/extole-dashboards-and-metrics/how-to-measure-and-benchmark-your-referral-program-success ; https://www.saxifrage.xyz/post/k-factor-benchmarks | 2025–26 | snippet | company | Low–Medium |
| S61 | Absher transfer SAR 380; ≈ 5% negotiation; broker adverts without fees | Buying a used car in Riyadh 2026; How much can you negotiate (CarSwitch); OpenSooq plates | Eagle KSA; CarSwitch; OpenSooq | https://eagle-ksa.com/article/best-used-car-showrooms-in-riyadh ; https://ksa.carswitch.com/newsroom/2026/08/14/%D9%83%D9%85-%D8%AA%D9%82%D8%AF%D8%B1-%D8%AA%D9%81%D8%A7%D9%88%D8%B6-%D8%B9%D9%84%D9%89-%D8%B3%D8%B9%D8%B1-%D8%B3%D9%8A%D8%A7%D8%B1%D8%A9-%D9%85%D8%B3%D8%AA%D8%B9%D9%85%D9%84%D8%A9-%D9%81%D9%8A-%D8%A7/ ; https://sa.opensooq.com/en/cars/car-plate-numbers | 2026 | snippet | company | Low–Medium |
| S62 | Forum: Haraj 1% paid by advertiser | مقدار عمولة حراج للصفقات العقارية؟ | Haraj forum | https://montada.haraj.com.sa/59057/ | undated | snippet | forum | Low |
| S64 | 96% of UAE/Saudi car buyers start online (Roland Berger, second-hand) | How Keyloop harnesses AI to drive efficiencies | Gulf News | https://gulfnews.com/auto/how-automotive-technology-leader-keyloop-harnesses-ai-to-drive-efficiencies-1.500223107 | 2025–26 | snippet | press | Low–Medium |
| S65 | DIY car buying takes 14+ hours (vendor claim) | Understanding car buying services | CarEdge | https://caredge.com/guides/understanding-car-buying-services | 2025–26 | snippet | company | Low |

(S63 not used.)
