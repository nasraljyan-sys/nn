# F — Marketplace unit economics, take rates, liquidity and disintermediation

Thread question: can "10% of a ~SAR 800 broker reward (≈ SAR 80 ≈ USD 21 per completed deal)" sustain a business, and how would a request-driven marketplace reach liquidity in ONE city (Riyadh)?

Research date: 2026-12-20. Exchange rate used for conversions: USD 1 = SAR 3.75 (peg).

**Method note (read first).** Two tool limits shaped this file and lower its confidence:
1. Page fetching was blocked by the session's network allow-list (abovethecrowd.com, www.lennysnewsletter.com and whop.com all failed to resolve), so **no source page was read in full**. Every item below marked "snippet" rests on the search tool's extract of the page, not on my own reading.
2. The shared web-search budget ran out after about 35 queries on this thread (later retries were refused). Planned searches on Saudi CAC/CPI, supply-acquisition cost, Sarah Tavel, Version One, bounty/reward platforms other than Taskcn, Mrsool/Vinted/Mercari/OfferUp fee schedules, and the Thumbtack pricing timeline did **not** run.

Where I rely on background knowledge that was not retrieved in this session, it is tagged **RECALL (unverified this session)** and listed separately in section "R". Nothing tagged RECALL should be quoted in the final report without re-checking.

Label key: VERIFIED FACT · REPORTED · ESTIMATE · UNVERIFIED · NOT FOUND (as defined in the common brief). "ANALYSIS" = my own arithmetic or reasoning.

---

## Key findings

1. **The problem is the base, not the rate.** 10% of an SAR 800 reward is 0.2% of a SAR 40,000 car. Documented marketplace take rates on transaction value run from about 1.9% (OpenTable in Gurley's 2013 table) to 13–28% (eBay 13.9%, Airbnb 13.4%, Upwork 18.7%, Etsy 24.2%, Fiverr 27.7% for FY2025) [S1][S2][S3][S4]. Muwakkil is therefore one to two orders of magnitude below normal monetisation on goods value, while taking on the full cost of matching. (ANALYSIS on REPORTED inputs; Medium confidence.)

2. **Low-frequency categories that work earn 10–200× more per transaction.** TrueCar reported USD 472 per unit in 2022 (USD 380 in 2021) [S19]; Zillow Flex/Preferred takes 15–40% of the agent's commission [S21]; agent-to-agent referrals are typically 25% of commission, with worked examples of USD 1,875–3,750 [S22]; car-buying concierges charge roughly USD 200–1,000 flat, sometimes USD 1,000–3,000 [S23]. SAR 80 (USD 21) is 22× below TrueCar's per-unit revenue. For cars and property, which a customer buys every several years, the benchmark businesses all rely on hundreds to thousands of dollars per closed deal.

3. **Request/RFQ marketplaces overwhelmingly charge suppliers per lead, not on success, because completion cannot be observed.** Thumbtack pros pay for the lead, "not after being hired" [S16]; Bark sells credits at USD 2.35 each with typical leads costing 5–20 credits [S17]; Carwow's own partner site states it dropped its cost-per-sale model in 2020 for cost-per-enquiry [S20]. Carwow had contracted, licensed dealers and still moved off success fees. Collecting a success fee from informal Saudi brokers who close deals over WhatsApp and cash/bank transfer is a harder version of the same problem. (REPORTED; Medium confidence.)

4. **Disintermediation is documented in peer-reviewed work, and it gets worse as trust rises.** Gu & Zhu's randomised trial on a freelance marketplace found that higher trust increases hiring of good freelancers but, past a point, increases off-platform dealing enough to offset the revenue gain [S5]. Xie & Zhu report that introducing commissions on a ride-hailing platform raised leakage by nearly four percentage points, doubling detected off-platform transactions [S8]. The ZBJ (Zhubajie) case reports providers and clients leaving the platform to avoid a 20% commission, with stronger motive on larger transactions [S11]. Muwakkil's design (introduce a named broker to a named buyer for a high-value, one-off purchase) is close to the worst case in this literature.

5. **Most proven anti-leakage tools need the money to flow through the platform; Muwakkil's does not.** Hagiu & Wright's list is: invest in transaction benefits, limit communication, charge referral fees, price-parity clauses, seller competition, and hiding sellers who induce leakage [S7]. When the car or property is paid through bank transfer and government transfer-of-ownership rails, the platform cannot hold the goods payment, cannot insure it and cannot see it. The only levers left are (a) holding the *reward* in advance, (b) charging before contact details are revealed, and (c) reputation and exclusion. (ANALYSIS; Medium confidence.)

6. **Volume required is far beyond a solo, 8-hour-a-week operation.** At SAR 80 gross per collected deal, covering SAR 15k / 60k / 150k of monthly cost needs 188 / 750 / 1,875 *collected* deals per month. With 50% leakage those become 375 / 1,500 / 3,750 completed matches; at a 10% request-to-deal conversion that is 3,750 / 15,000 / 37,500 posted requests a month in one city. (ANALYSIS; the arithmetic is exact, the 10% conversion and 50% leakage are assumptions.)

7. **Allowable CAC is single- to low-double-digit riyals.** With one or two lifetime deals per customer and 30–50% leakage, a 3:1 LTV:CAC target allows SAR 13–37 per *transacting* customer, or roughly SAR 1.3–3.7 per request-poster if one in ten posters completes a deal. Only free channels (organic social, WhatsApp groups, referrals, SEO) fit. The 3:1 rule itself is a SaaS heuristic and payback under 12 months is the usual marketplace target [S34]. (ANALYSIS; Saudi CAC benchmarks NOT FOUND.)

8. **A per-lead (contact-unlock) fee earns an order of magnitude more per request and is enforceable.** Illustration: three brokers each paying SAR 15–40 to unlock a request yields SAR 45–120 per request regardless of outcome, against SAR 4 per request expected from the commission model (SAR 80 × 10% conversion × 50% collection). Thumbtack and Bark lead prices of USD 10–100+ and about USD 12–47 are the precedent [S16][S17]. The risk is equally documented: the FTC's HomeAdvisor order (up to USD 7.2M redress) arose from misleading claims about lead quality [S18], and Thumbtack's own forum is full of pros complaining of rising lead prices and non-converting leads [S16].

9. **The reverse/request model has a discouraging track record at consumer scale.** Zaarly, a "reverse Craigslist" where buyers posted requests with a price, reached over USD 1M a month in transactions, shut the request product in 2013 and ceased operating in 2021; its founder attributed the problem to buyers' lack of *certainty* of supply, not to trust [S27]. Thumbtack's CEO says the company took years to see that the real need was matchmaking rather than request-for-quote, and that seeing it sooner would have saved one to two years [S15]. Sharetribe's review calls the reverse model "difficult to scale" [S27].

10. **Constrain hard, and seed supply first by direct sales.** In Lenny Rachitsky's study of 17 large marketplaces, all but one constrained the initial market (by geography and/or category); about 80% concentrated on supply first; direct sales was the most common early supply lever, followed by referrals and piggy-backing; the median company used only two levers; SEO and paid were uncommon early [S13]. A multi-category launch contradicts the single most consistent finding in that study.

11. **The operational liquidity target for a request marketplace is "three or more offers per request, fast".** Thumbtack's early north-star was the share of requests receiving 3+ quotes; repeat use and satisfaction rose sharply above that level [S15]. On speed, the HBR audit found firms that responded to online leads within an hour were about seven times more likely to qualify them, and the average responder took 42 hours [S28]. No source gives a universal numeric threshold for fill rate; Point Nine and a16z define the metrics (search-to-fill, time-to-fill, utilisation, buyer-to-supplier ratio) but decline to set benchmarks [S31][S33].

12. **Managed/concierge models legitimately take far more.** The RealReal's consignment take rate was about 38% in 2024 [S24]; Saudi re-commerce platform Soum's co-founder cited a 10–20% commission on product value [S25]. These platforms hold the goods, the payment or both. If Muwakkil fulfilled requests itself and kept the whole SAR 800 reward, 19 deals a month would cover SAR 15k of cost, versus 188 under the commission model. That is a brokerage, not a marketplace, but it is the cheapest way to test willingness to pay.

13. **Haraj shows what a success fee looks like in Saudi practice: nominal, self-declared and discounted to encourage payment.** Haraj's stated fee is 1% of the agreed sale price, with a discount scheme for car and truck sellers that rewards timely payment and lets small fees (under SAR 20) be accumulated or donated [S26]. On a SAR 40,000 car that is SAR 400, five times Muwakkil's SAR 80, charged by the incumbent with the liquidity. A new entrant cannot assume better collection than the incumbent achieves.

14. **Prepaid-reward (bounty) platforms exist, but evidence on consumer conversion is thin and the supply side concentrates.** On Taskcn (Chinese "Witkey" bounty site) a very small group of users won a disproportionate share of tasks, and reward size correlated only weakly with number of submissions in the 2008 data [S36]. ZBJ waived its commission in 2015 to stop leakage and then suffered fake transactions used to inflate reputation [S11]. I found **no** documented conversion data for consumer "finder's reward" postings on cars, parts or property. (NOT FOUND.)

15. **Real estate is the one category where 10% of the reward is *below* market.** Referral and lead-success fees in US real estate run 25–40% of the agent's commission [S21][S22]. If the "reward" on a SAR 1M property were the full brokerage commission, 10% under-prices the lead by global standards, but only works where a signed, enforceable agreement with a licensed broker and visibility of the closing exist. (ANALYSIS.)

16. **Bottom line for the lead analyst.** The 10%-of-reward success commission fails three independent tests: revenue per deal (too small for a low-frequency category), collectability (completion is off-platform and unobservable), and required volume (thousands of requests a month). None of the cited precedents combines low ticket, low frequency, off-platform completion and a success fee. A lead-fee, prepaid-reward or concierge variant is defensible on the evidence; the current model is not. (ANALYSIS; High confidence in direction, Medium in magnitudes.)

---

## Detailed evidence

### 1. Take rates

#### 1a. Documented take rates (revenue ÷ transaction value)

| Marketplace | Take rate | Basis / year | Label | Source |
|---|---|---|---|---|
| OpenTable | 1.9% | Gurley's 2013 comparison table (via Sharetribe) | REPORTED | [S2] |
| eBay | "just under 10%" | 2011: ~USD 6.6B revenue on ~USD 68.6B GMS (Gurley) | REPORTED | [S1] |
| eBay | 13.9% | FY2025, net revenue ÷ GMV | REPORTED | [S3] |
| Airbnb | 13.4% | FY2025, revenue ÷ gross booking value (calculated) | ESTIMATE | [S3] |
| Upwork | 18.7% (18.0% in 2024) | FY2025; rise attributed to ads and paid tools | REPORTED | [S3][S4] |
| Etsy | 24.2% (22.3% in 2024) | FY2025, revenue ÷ GMS; includes ads and payments | REPORTED | [S3][S4] |
| Fiverr | 27.7% | FY2025, marketplace revenue ÷ GMV | REPORTED | [S3] |
| Uber | ~26.9% | Computed; overstated because some markets book the full fare as revenue | ESTIMATE | [S3][S4] |
| Online travel (merchant model, late 1990s) | "well over 30%" | Gurley | REPORTED | [S1] |
| Shutterstock | 70% | Gurley's 2013 table (via Sharetribe) | REPORTED | [S2] |
| The RealReal (managed consignment) | ~38.4% (37.5% in 2023) | FY2024 annual report, via third-party summary | REPORTED | [S24] |
| Soum (KSA, managed re-commerce) | 10–20% of product value | Co-founder quote in 2023 funding coverage | REPORTED | [S25] |
| Haraj (KSA classifieds) | 1% of agreed price, self-declared; discounts for car/truck sellers | Haraj FAQ and discount page | REPORTED (company) | [S26] |
| Zillow Flex / Preferred | 15–40% **of the agent's commission** (40% on all seller connections) | Zillow pricing page and FAQ; DelPrete Oct 2023 | VERIFIED (company page + trade press) | [S21] |
| Real-estate agent referral | typically 25%, range 20–40% **of commission** | Trade guides; CFA 2020 report | REPORTED | [S22] |
| StockX | ~11–12.5% incl. ~3% processing | Undated community spreadsheet | UNVERIFIED | [S4] |
| Vinted, Mercari, OfferUp, Mrsool | — | — | NOT FOUND this session (see RECALL list) | — |

Comparability caveat: take rates mix net and gross revenue, and GMV/GMS/gross bookings denominators; some include advertising and payments revenue [S4].

#### 1b. What determines a sustainable take rate

- Gurley's essay (18 Apr 2013) argues that pricing too high is the most dangerous mistake for a platform because a high rake becomes a "pricing umbrella" a lower-priced rival can exploit; he illustrates with Booking.com's agency model undercutting the 30%+ merchant model of Expedia and Travelocity [S1]. (REPORTED via snippets; I could not read the essay.)
- Sharetribe's reading of Gurley's table: the spread (1.9% to 70%) shows averages are meaningless; marginal cost and business-specific factors decide the level [S2].
- A substack summary of the essay adds that the rake becomes part of the buyer's landed price and so adds friction [S1 secondary].
- A TechCrunch piece of 16 Mar 2013 carries the title "If You Think 10% Is A Good Transaction Fee For Your Marketplace, Then It Will Struggle" [S37]. I saw the title only; its argument is UNVERIFIED.

Implication (ANALYSIS): Gurley's warning is about rates that are high relative to the value added. Muwakkil's issue is the opposite configuration: a moderate rate applied to a tiny base (the finder's reward) rather than to the transaction.

#### 1c. Effective take rate of "10% of the broker's reward" (ANALYSIS)

| Scenario | Item value (SAR) | Assumed reward (SAR) | Reward as % of item | Platform revenue (SAR) | Effective take on item value |
|---|---|---|---|---|---|
| Used car | 40,000 | 800 | 2.0% | 80 | **0.20%** |
| Spare part | 400 | 40 (assumption: 10% of item) | 10% | 4 | 1.0% |
| Spare part, generous reward | 400 | 100 | 25% | 10 | 2.5% |
| Property, flat reward | 1,000,000 | 800 | 0.08% | 80 | **0.008%** |
| Property, reward = customary 2.5% brokerage (RECALL, verify with the regulatory thread) | 1,000,000 | 25,000 | 2.5% | 2,500 | 0.25% |

Comparison: Haraj's nominal 1% on the same SAR 40,000 car is SAR 400 [S26]. eBay-level monetisation (13.9%) would be SAR 5,560. The reward assumptions for spare parts are mine; no evidence was found on what Saudi buyers would offer as a finder's reward for a part.

For a SAR 400 spare part, SAR 4 of revenue is likely to be consumed by card-processing cost on the reward itself (RECALL: Saudi gateways typically charge a percentage plus about SAR 1 per transaction; verify). Spare parts only work at very high frequency with zero human touch, which is the opposite of a broker-mediated flow.

### 2. Minimum viable revenue per transaction

#### 2a. Revenue per transaction in low-frequency and lead-gen businesses

| Business | Revenue unit | Amount | SAR equivalent | Label | Source |
|---|---|---|---|---|---|
| TrueCar | Average transaction revenue per unit sold | USD 335 (2019), 352 (2020), 380 (2021), 472 (2022) | 1,256–1,770 | VERIFIED (SEC 10-K, via snippet) | [S19] |
| Carwow (old model) | Fee per car sold | "£250–£500" per an unofficial blog; amount never published | ~1,200–2,400 | UNVERIFIED | [S20] |
| Carwow (since 2020) | Fee per enquiry; free to join, no subscription | Amount not published | — | REPORTED (company) | [S20] |
| Zillow Flex / Preferred | Success fee at closing | 15–40% of commission | Illustration: USD 400k home × 2.5% × 15–40% = USD 1,500–4,000 → 5,600–15,000 | VERIFIED rate; ESTIMATE amount | [S21] |
| Agent-to-agent referral | Share of commission | 25% typical; examples USD 1,875 and USD 3,750 | 7,000–14,000 | REPORTED | [S22] |
| US car-buying broker/concierge | Flat fee from buyer | USD 200–1,000; full-service ~USD 1,000; some USD 1,000–3,000 | 750–3,750 (up to 11,250) | REPORTED (partly vendor sources) | [S23] |
| Thumbtack | Per lead, paid by pro | USD 10 to over USD 100; anecdotes of USD 40–200; one USD 112 lead shared among five pros | 37–375+ per pro | UNVERIFIED–REPORTED (third-party guides, forum posts) | [S16] |
| Bark | Per lead, paid in credits | USD 2.35 per credit (official); typical lead 5–20 credits → ~USD 12–47 | 44–176 per pro | VERIFIED credit price; ESTIMATE per lead | [S17] |
| Angi / HomeAdvisor | Per lead | Price range NOT FOUND | — | NOT FOUND | [S18] |
| Haraj | 1% of sale, self-declared | SAR 400 on a SAR 40,000 car | 400 | REPORTED (company) | [S26] |
| **Muwakkil (assumed)** | 10% of reward on completion | SAR 80 | 80 | Assumption | brief |

#### 2b. When does under USD 25 per transaction work? (ANALYSIS)

The businesses that live on small per-transaction revenue (ride-hailing, food delivery, eBay/Etsy/Vinted-type resale) share four properties: (1) the payment runs through the platform, so the fee is deducted automatically and collection is near 100%; (2) purchase frequency is high, so lifetime revenue per customer is many multiples of one transaction; (3) matching is automated, with near-zero human cost per transaction; (4) acquisition leans on organic demand or habit. Muwakkil's flagship categories fail (1), (2) and (3). I did not retrieve per-transaction revenue or frequency figures for these companies in this session, so this paragraph is reasoning, not cited data.

Low-frequency categories compensate with high revenue per closed deal (table 2a) and demand captured through SEO or brand. Lenny Rachitsky's data shows paid acquisition and SEO become dominant growth levers only at scale (paid 70%, SEO 50% of companies), not at launch [S13].

### 3. Lead-gen versus success-commission economics

Evidence on why request marketplaces charge per lead or by subscription:

- **Thumbtack.** In the early request-for-quote model pros read each request and "deliberately choose to pay to respond" [S15]. Current descriptions: no sign-up or subscription fee; the pro is charged when a customer reaches out or when the pro accesses the lead, "even if it doesn't convert"; Thumbtack staff confirm pros "only pay for the cost of leads — not after being hired for a job" [S16]. Pros report prices rising from roughly USD 9–13 per lead to USD 40–200 and complain about competition and non-converting leads [S16] (forum anecdotes; UNVERIFIED as averages). The dated sequence of Thumbtack's pricing changes (pay-per-quote → pay-per-contact → Instant Match) was **NOT FOUND** in this session.
- **Bark.** Pure credit model; price shown before the pro responds; credits bought from Nov 2025 expire after three months and are non-refundable [S17].
- **Carwow.** The company's own partner blog headline states it "ditches cost-per-sale model in 2020" in favour of cost-per-enquiry, and its partner page says "our old cost per sale model is long gone" [S20]. Reasons given on the page were not retrieved; the direction of travel is what matters.
- **HomeAdvisor/Angi.** FTC complaint (Mar 2022) alleged false or unsubstantiated claims about lead quality and conversion; final order approved 20 Apr 2023 with up to USD 7.2M in redress [S18]. A lead-fee model shifts conversion risk to suppliers and invites exactly this conflict.
- **Zillow Flex/Preferred.** A success fee does work here, at 15–40% of commission, but Zillow sets it by contract with licensed agents and brokerages, can change it on 15 days' notice, and operates in a market where closings are recorded [S21]. Agents treat the fee as the main drawback [S21].
- **TrueCar.** Per-unit monetisation is collected from franchised dealers under contract [S19].
- **Haraj.** A success fee as an honour system, with discounts for prompt payers [S26].
- **IndiaMART, UpCounsel.** NOT FOUND this session (see RECALL).

Implication for Muwakkil (ANALYSIS): success fees are collected successfully only where (a) the supplier is a registered business under contract, (b) the platform can independently verify closing, or (c) the money passes through the platform. Informal Saudi brokers meet none of the three. The enforceable moment is *before* the broker receives the customer's contact; after that, the conversation moves to WhatsApp and the platform is blind. Academic support: Enache & Rhodes (2025) find platforms respond to disintermediation by front-loading fees on earlier interactions [S9]; Hagiu & Wright list "charging referral fees" among the standard responses [S7].

### 4. Disintermediation ("leakage")

| Evidence | Finding | Label | Source |
|---|---|---|---|
| Gu & Zhu, *Management Science* 67(2), 2021 | RCT on a major freelance marketplace: more trust raises hiring of high-quality freelancers; when trust is high enough it also raises disintermediation, offsetting revenue gains; tendency varies across clients and freelancers | VERIFIED (peer-reviewed; abstract) | [S5] |
| Gu, working draft (Wharton Mack Institute) | Restricting unmonitored communication channels reduced disintermediation on a US outsourcing platform | REPORTED (draft) | [S6] |
| Hagiu & Wright, *Management Science* 70(3), 2024 | Leakage is partial in equilibrium; tools: transaction benefits, limiting communication, referral fees, price parity, on-platform seller competition, hiding leakage-inducing sellers | VERIFIED (peer-reviewed; abstract) | [S7] |
| Xie & Zhu, "Platform Leakage" (2023 conference paper) | Introducing commissions on a ride-hailing platform increased leakage by nearly 4 percentage points, doubling detected disintermediated transactions | REPORTED (working paper) | [S8] |
| Enache & Rhodes (2025 working paper) | With repeat transactions, platforms counter disintermediation by charging more for earlier transactions | REPORTED (working paper; URL association inferred) | [S9] |
| Zhu & Iansiti, HBR Jan–Feb 2019 | Vulnerability to disintermediation is one of five network properties that decide platform success; Homejoy cited; remedies include insurance, communication tools, dispute resolution | REPORTED (secondary summary) | [S10] |
| ZBJ/Zhubajie case | Providers and SME clients left the platform to avoid a 20% commission; commission waived June 2015; waiver triggered fake transactions; motive to leak grows with transaction value; platform gathers evidence from client complaints; pivot toward value-added services (trademark registration) | UNVERIFIED copy of a case study; dates conflict with Baidu Baike | [S11] |
| Homejoy (closed 2015) | Customers and cleaners arranged repeat work directly; Forbes (via Oxford Internet Institute) reported only 15–20% of customers rebooked within a month; USD 19 promotional cleans vs USD 85+ normal price attracted price-sensitive users; founder named worker-classification lawsuits as the deciding factor | REPORTED (secondary) | [S12] |
| Upwork | "Conversion fee" lets a client take a freelancer off-platform legally; a third-party mirror gives 13.5% of estimated annual earnings; circumvention can mean permanent suspension; sharing contact details before a contract is penalised | VERIFIED policy existence (company help centre); UNVERIFIED rate | [S35] |

**Leakage-rate estimates.** I found no general, citable estimate of leakage rates across marketplaces. Xie & Zhu's "doubling" and the Homejoy rebooking figure are the only quantitative data points retrieved. The 30/50/70% scenarios used below are assumptions for sensitivity, not benchmarks. (NOT FOUND.)

**Countermeasures and feasibility when the goods payment is off-platform (ANALYSIS, drawing on [S5]–[S12], [S35]):**

| Countermeasure | Evidence it works | Feasible for Muwakkil? |
|---|---|---|
| Escrow / payment protection on the main transaction | Core of Upwork, Airbnb, Fiverr-type models; listed as "transaction benefits" [S7][S10] | **No** for the car or property price (paid by bank transfer and official transfer rails). **Yes** only for the reward |
| Holding the reward in advance (prepaid bounty) | Taskcn/Witkey model: requester's award is posted in advance [S36] | Yes technically; adds friction; holding client money needs a licensed payment partner (regulatory thread to confirm) |
| Charging before contact is revealed (lead / unlock fee) | Thumbtack, Bark, Carwow post-2020 [S16][S17][S20]; "referral fees" [S7]; front-loading [S9] | **Yes**, the most enforceable option in a WhatsApp market |
| Masking contact details / limiting communication | Reduces leakage [S6][S7]; Upwork penalises early contact sharing [S35] | Weak: a car or property deal needs a phone call and a viewing; one message exposes the number |
| Insurance, guarantee, dispute resolution | Recommended in HBR [S10] | Limited: Muwakkil cannot guarantee a car it never holds; could guarantee refund of the reward or pay for an inspection |
| Reputation and ranking; hiding leakage-inducing sellers | [S7]; ZBJ collected evidence from complaints [S11] | Partly: works only once the platform sends brokers enough repeat business to make delisting costly |
| SaaS tools for supply | NFX tactic 7; Thumbtack's approach [S15][S30] | Possible later (broker CRM, request inbox); out of scope for a solo founder now |
| Value-added services at the transaction moment | ZBJ's pivot to trademark services [S11] | Possible: inspection booking, ownership-transfer assistance, financing or insurance referral, each with its own fee |
| Contractual penalties / conversion fees | Upwork [S35]; Zillow agent contracts [S21] | Low enforceability against informal individuals; realistic only with registered brokerage offices |
| Lowering or waiving the commission | ZBJ waiver cut leakage but produced fake deals and removed revenue [S11] | Already near zero on item value; not a lever |

The Gu & Zhu result carries a specific warning: verifying and badging brokers (a natural "trust" feature) increases the client's willingness to deal with that broker directly [S5].

### 5. Liquidity

**Definitions.** Sharetribe: liquidity is the probability a listing leads to a transaction within a period (seller liquidity) or that a visit leads to a transaction (buyer liquidity) [S32]. Point Nine: track search-to-fill rate, utilisation rate, time-to-fill and buyer-to-supplier ratio per category and per geography; "marketplace-picks" models have the highest fill rate; Airbnb moved from double-commit to buyer-pick to raise fill; time-to-fill matters most where the platform assigns the match [S31]. a16z's "13 metrics" lists match rate (utilisation/success rate) and market depth [S33]. A TaskRabbit executive called fill rate the north-star metric without giving a number [S31].

**Benchmarks.** Point Nine and its secondary summaries explicitly give no thresholds [S31]. One low-quality third-party page proposes 35–50% sell-through as "good" and 50%+ as "excellent" for service marketplaces, with no method stated [S32] (UNVERIFIED; Low). Thumbtack's internal target was the share of requests with 3+ quotes [S15] (REPORTED via a talk write-up; Medium). Buyer-to-supplier ratios for Uber, Airbnb, Upwork: NOT FOUND this session.

**Speed.** HBR's "The Short Life of Online Sales Leads" (Mar 2011): among firms that responded at all, average response time was 42 hours; firms responding within an hour were about 7× more likely to qualify the lead than those responding an hour later and 60× more likely than those waiting 24 hours or more [S28] (REPORTED via secondary write-ups; Medium). The "5 minutes vs 30 minutes = 100× contact, 21× qualification" figures come from InsideSales.com's own study, a vendor of calling software, often mislabelled as an "MIT study" [S28] (REPORTED; Low–Medium). Both are B2B sales data, not consumer marketplaces; treat them as directional.

**Cold-start frameworks.**
- Lenny Rachitsky (17 marketplaces, late 2019): constrain (all but one did); geography when supply and demand must be co-located, otherwise category; ~80% supply-first, with only Rover, TaskRabbit and Zillow demand-constrained; early supply levers: direct sales first, then referrals and piggy-backing; median two levers; at scale referrals bring about 10–15% of new supply at one company; at scale the mix shifts to paid growth (70%), geographic expansion (65%), conversion optimisation (50%), SEO (50%), direct sales (35%), referrals (30%) [S13].
- Andrew Chen: the "atomic network" is the smallest network that is stable and self-sustaining; for marketplaces the first move is usually a critical mass of supply; solve for the "hard side" [S29].
- NFX (Currier, Jul 2019): 19 tactics; tactic 1 is get the hardest side first; tactic 7 is build a SaaS tool (Thumbtack's route); others include constraining geography and time and manually fulfilling early orders [S30]. The full list was not retrieved.
- Thumbtack: early years were "absolutely building the network"; the team scraped the web for supply [S15].
- "Come for the tool, stay for the network", single-player mode, and the DoorDash/Zappos/Airbnb concierge stories: RECALL only (section R).

### 6. Frequency and retention

Retrieved evidence here is thin. What the sources support:

- Payback = CAC ÷ monthly gross profit per customer; low purchase frequency pushes the burden onto first-order margin [S34] (generic e-commerce sources; Low–Medium).
- Homejoy shows the pattern of buying demand with discounts into a relationship that then leaks [S12].
- Lenny's data on constraint [S13] and Zaarly's history [S27] bear on horizontal breadth: Zaarly accepted any request and concluded it could only work where supply was guaranteed or already plentiful.
- Named frameworks (Gurley's ten marketplace factors, Casey Winters, Dan Hockenmaier, the Craigslist "unbundling" argument, Thumbtack's horizontal strategy): **NOT FOUND this session**; RECALL only.

ANALYSIS: for a car (bought every several years) the expected number of paid deals per acquired customer over a three-year model horizon is close to 1. Adding categories raises frequency per customer but splits brokers and requests across more sub-markets, each needing its own "3+ offers" depth (see playbook arithmetic). The frequency fix and the liquidity fix pull in opposite directions; the cited evidence favours liquidity first.

### 7. CAC benchmarks

- LTV:CAC of 3:1 originates in SaaS (attributed to David Skok); it assumes mature cohort data and should be computed on margin, not revenue [S34]. Payback under 12 months is the commonly cited investor expectation; one source says under 6 months is excellent for marketplace buyers; another puts marketplaces at 1–3 months [S34]. These are blog-level sources that disagree (Low–Medium).
- a16z: CAC must include all acquisition costs, including referral fees, credits and discounts [S34].
- Supply acquisition cost for Thumbtack, Angi, Uber: NOT FOUND this session.
- MENA/KSA consumer CAC or cost-per-install: effectively NOT FOUND. The only Saudi-specific figures surfaced were 2023 AppsFlyer benchmarks for unrelated app types (Android action games about USD 0.05 per install; dating apps about USD 0.82), which say nothing about a marketplace's cost per *transacting* customer. A generic ad-benchmark site gives USD 2–5+ per iOS install and USD 1–3 per Android install, not Saudi-specific [S39] (UNVERIFIED; Low). Even the low end of that generic range (about SAR 4–11 per install, before any install-to-request or request-to-deal drop-off) exceeds the per-poster ceiling in table A4.
- Seed-stage marketplace contribution-margin benchmark: NOT FOUND.

### 8. Managed marketplace / concierge alternative

- The RealReal: ~38.4% take in 2024; a Nov 2022 commission change deliberately discouraged low-value consignments, taking up to 80% on the cheapest items to make them profitable [S24]. Lesson: managed platforms price *up* on small tickets because handling cost is fixed.
- Soum: 10–20% of product value, lower for higher-value items and frequent sellers; listed price includes delivery, VAT and commission [S25].
- Car concierges: USD 200–1,000 flat is normal; flat fees are preferred to commission because they align the broker with the buyer; some "free" brokers are paid by the dealer [S23].
- The a16z "managed marketplaces" essay was NOT retrieved.

ANALYSIS: SAR 800 sits inside the global car-concierge fee band (SAR 750–3,750). That supports the *reward level* as plausible for a done-for-you service. It does not support giving 90% of it away to a third-party broker while keeping SAR 80 for running the market.

### 9. Bounty / reward-posting models

- **Taskcn (China, "Witkey").** Requesters post a monetary award and solvers compete, winner-take-all. Yang, Adamic & Ackerman (ACM EC 2008): a small core of users wins a large share of tasks; probability of winning falls with number of submitters; later analysis found only a weak correlation between reward size and number of submissions in that data. Liu, Yang, Adamic & Chen ran a field experiment varying reward size and a reserve submission [S36]. The detailed experimental results were not retrieved (see RECALL).
- **ZBJ/Zhubajie.** Began with bounty-style tasks and a 20% commission; leakage; commission waiver; fake transactions; move to value-added services. Aggregator pages claim later decline, which I could not verify [S11].
- **Zaarly.** Buyer-posted requests with a stated price; request product closed 2013 [S27].
- Bountysource, HackerOne, Bountify, Google Answers, referral-hiring bounties, lost-and-found bounties: NOT FOUND this session (RECALL only).
- Whether prepayment or a deposit improves seriousness and broker response: no direct evidence retrieved. NOT FOUND. This is a primary-research question and a cheap one to test.

---

## Own analysis A — "What must be true" for a commission model at SAR 80 per deal

All figures are my arithmetic. Inputs that are assumptions are stated; none is a benchmark.

**A1. Collected deals needed per month** (cost ÷ revenue per collected deal)

| Monthly cost to cover | At SAR 80 gross | At SAR 60 net (assumes ~SAR 20 lost to payment fees on the reward, VAT and refunds) |
|---|---|---|
| (i) SAR 15,000 lean | 188 | 250 |
| (ii) SAR 60,000 small team | 750 | 1,000 |
| (iii) SAR 150,000 funded startup | 1,875 | 2,500 |

**A2. Completed matches needed once leakage is included** (collected ÷ (1 − leakage); SAR 80 gross)

| Cost tier | 0% leakage | 30% | 50% | 70% |
|---|---|---|---|---|
| (i) 15k | 188 | 268 | 375 | 625 |
| (ii) 60k | 750 | 1,072 | 1,500 | 2,500 |
| (iii) 150k | 1,875 | 2,679 | 3,750 | 6,250 |

At SAR 60 net the 50%-leakage row becomes 500 / 2,000 / 5,000.

**A3. Posted requests needed per month** (matches ÷ request-to-deal conversion; SAR 80 gross)

| Cost tier | Leakage | 5% conversion | 10% | 20% |
|---|---|---|---|---|
| (i) 15k | 30% | 5,357 | 2,679 | 1,339 |
| (i) 15k | 50% | 7,500 | 3,750 | 1,875 |
| (i) 15k | 70% | 12,500 | 6,250 | 3,125 |
| (ii) 60k | 50% | 30,000 | 15,000 | 7,500 |
| (iii) 150k | 50% | 75,000 | 37,500 | 18,750 |

Read the other way: a founder who can generate 300 requests a month would need a 63% request-to-collected-deal rate to cover even SAR 15k. Expected revenue per posted request = SAR 80 × conversion × (1 − leakage): at 10% and 50% that is **SAR 4**; at 20% and 30% it is SAR 11.

**A4. CAC ceiling per transacting customer** (LTV = SAR 80 × lifetime paid deals × (1 − leakage); ceiling = LTV ÷ 3)

| Lifetime paid deals per customer | 0% leakage | 30% | 50% | 70% |
|---|---|---|---|---|
| 1.0 | 27 | 19 | 13 | 8 |
| 1.5 | 40 | 28 | 20 | 12 |
| 2.0 | 53 | 37 | 27 | 16 |
| 3.0 | 80 | 56 | 40 | 24 |

Break-even CAC (1:1) is three times each cell. Per *request-poster* the ceiling is the cell multiplied by the conversion rate: at 10% conversion, 1.5 lifetime deals and 30% leakage it is SAR 2.80. Supply-side acquisition and all operating costs are extra.

**A5. Founder-time constraint.** At about 35 hours a month and an assumed 20 minutes of human handling per request (triage, broker chasing, follow-up), capacity is about 100 requests a month. At 10–20% conversion and 50% collection that is 5–10 collected deals, i.e. SAR 400–800 a month. The assumption of 20 minutes is mine and should be measured.

**A6. What would have to be true, in plain terms.** For tier (i) alone: thousands of requests a month in Riyadh from free channels, a conversion rate that request marketplaces do not publish and that Zaarly's history suggests is low, brokers voluntarily remitting a fee they could withhold without detection, and repeat custom in categories people buy rarely. Each condition is individually uncertain; jointly they are improbable.

---

## Own analysis B — Ranked alternative revenue models

Ranking criterion: revenue per request × enforceability in a WhatsApp-dominant market × feasibility for a solo founder. Higher is better.

| Rank | Model | Documented precedent | Pros | Cons | Enforceability in KSA/WhatsApp context |
|---|---|---|---|---|---|
| 1 | **Broker pays per lead / contact unlock** | Thumbtack, Bark, Carwow since 2020 [S16][S17][S20] | Paid before leakage can occur; monetises every qualified request; scales with request value | Needs real, verified demand first; lead-quality disputes (FTC v. HomeAdvisor [S18]); informal brokers' willingness to prepay is untested | **High** (fee collected before the phone number is shown) |
| 2 | **Customer prepays the reward into platform custody; platform keeps a cut on release** | Taskcn/Witkey bounty model [S36]; ZBJ [S11] | Proves customer seriousness; makes the success fee collectable; strong signal to brokers | Friction lowers posting volume; disputes over "who found it"; custody of funds needs a licensed partner | **High** for the fee; disputes are the cost |
| 3 | **Managed concierge: Muwakkil (or a vetted in-house broker) fulfils and keeps most or all of the fee** | Car concierges USD 200–1,000 [S23]; Soum 10–20% [S25]; The RealReal ~38% [S24] | 10× revenue per deal; direct learning about willingness to pay; quality control | Labour-bound; not a marketplace; licensing questions for property brokerage | **High** (Muwakkil is the counterparty) |
| 4 | **Small refundable seriousness deposit from the customer** | No direct precedent retrieved | Filters idle requests; raises broker response | May deter genuine users; refund handling | High, but evidence of effect is NOT FOUND |
| 5 | **Broker subscription / membership** | Haraj membership (SAR 1,490 per six months reported in 2016) [S26]; Carwow reported to be planning one [S20] | Predictable; no per-deal tracking | Sellable only after brokers see steady deal flow; premature at launch | High once value is proven |
| 6 | **Fixed success fee with contracted, registered suppliers** | TrueCar USD 335–472 per unit [S19]; Zillow Flex 15–40% of commission [S21] | High revenue per deal | Needs registered businesses, contracts and a way to verify closings; Carwow abandoned it [S20] | Medium with licensed offices; Low with individuals |
| 7 | **Customer posting or priority fee** | Classifieds' paid promotion; no request-side precedent retrieved | Simple | Charging the side you most need at launch | High, but likely suppresses demand |
| 8 | **Current model: % of reward on success** | Closest: Haraj's honour-system 1% [S26] | No upfront friction; appealing pitch | Smallest revenue; unobservable completion; leakage [S5][S8][S11] | **Low** |
| 9 | **% of item value** | eBay, Etsy, Soum, where payment is on-platform [S3][S25] | Largest base | Payment is off-platform; cannot be observed | **Very low** unless Muwakkil handles the payment |
| — | **B2B SaaS or procurement tooling** | NFX tactic 7; Thumbtack [S15][S30] | Recurring revenue; lock-in | A different company; outside this thread | n/a |

Illustrative comparison per 100 requests (ANALYSIS; all inputs are assumptions): commission model at 10% conversion and 50% collection = SAR 400. Lead-fee model with an average of 2.5 unlocks at SAR 25 = SAR 6,250. Concierge at 10% conversion and SAR 800 kept = SAR 8,000 (before the founder's time). The ordering is robust to wide changes in the assumptions; the absolute figures are not.

A combined design consistent with the evidence: prepaid or deposit-backed request (model 2 or 4) → a capped number of brokers pay a small unlock fee (model 1) → reward released on the customer's confirmation, with the platform's cut deducted (success fee made collectable). Hagiu & Wright's and Enache & Rhodes' models both point toward moving revenue to the front of the interaction [S7][S9].

---

## Own analysis C — Riyadh-first liquidity playbook

Each step cites the evidence it rests on. Numeric thresholds are my proposals unless a source is given.

1. **One city, one category, one sub-segment.** All but one of 17 large marketplaces constrained at launch [S13]. Choose the single category the sector-ranking thread scores highest and narrow it further (for example one car segment and price band). Do not open property, plates, jewellery and electronics in parallel.

2. **Seed supply first, by hand.** About 80% of the studied marketplaces went supply-first and direct sales was the top lever [S13]; Chen and NFX both say to secure the hard side first [S29][S30]. Recruit brokers in person and by phone from showrooms, auction yards and existing broker WhatsApp groups (piggy-backing, tied second in [S13]). Use two levers, not ten (median was two [S13]).

3. **Size supply from the "3+ offers" target, then cap it.** Thumbtack's metric was the share of requests with at least three quotes [S15]. Brokers needed ≈ 3 ÷ (probability an invited broker responds). If that probability is 30%, about 10 active brokers per sub-segment are needed; at 20%, 15. Then check utilisation: with 150 requests a month and 15% conversion there are about 22 deals to share, so more than 10–12 brokers leaves each with under two wins a month and they disengage. Start with roughly 10–15 vetted brokers in the one sub-segment and admit more only when requests outgrow them. (Formula is ANALYSIS; the response probability must be measured.)

4. **Founder as broker of last resort.** Manually fulfilling early orders is a listed NFX tactic [S30] and Zaarly's stated failure was uncertainty of supply [S27]. Every request should receive at least one credible offer even if the founder sources it personally. This also yields direct data on what a customer will actually pay.

5. **Response-time targets.** Acknowledge each request within minutes (automated WhatsApp reply). Aim for a first human offer within one working hour and three offers within 24 hours. Basis: the one-hour effect and 42-hour average in the HBR audit [S28]; these are B2B figures, so treat the targets as hypotheses and track conversion by response-time bucket from the first request.

6. **Human-in-the-loop matching over open bidding.** Point Nine notes that platform-picked matching gives the highest fill rate [S31]; Thumbtack concluded matchmaking, not RFQ, was the core need [S15]. Route each request to three to five chosen brokers rather than broadcasting to all.

7. **Run it on WhatsApp before building product.** A form or WhatsApp Business number for intake, a spreadsheet for the pipeline, and a broadcast list per sub-segment are enough for the first 100–200 requests. Keep the customer's number hidden until a broker commits (pays the unlock fee or accepts terms), because that is the last enforceable moment [S6][S7].

8. **Charge something from the first week.** Engagement is not willingness to pay. Test, on separate request cohorts: (a) a small broker unlock fee, (b) a prepaid or deposit-backed reward, (c) fully managed fulfilment at the full fee. Record the share of customers who actually pay and the share of brokers who actually prepay.

9. **Measure these weekly:** requests posted; share with ≥1 and ≥3 offers within 24 hours; median time to first offer; request-to-verified-deal rate; share of deals where the fee was collected (the leakage measure); deals per active broker; share of requests from repeat or referred customers; founder minutes per request.

10. **Expansion gate (proposed).** Open a second sub-segment or district only after four consecutive weeks in which at least 70% of requests get three offers within 24 hours, median first offer is under an hour in working time, fee collection exceeds an agreed floor, and active brokers average at least two paid wins a month. If these are not met within the validation period, the category or the model should change rather than the geography.

11. **Be careful with trust features.** Verified-broker badges and public ratings raise matching quality but, per Gu & Zhu, also raise off-platform dealing [S5]. Pair every trust feature with a front-loaded fee or prepaid reward.

---

## Disconfirming / negative evidence

- **No precedent found** for a marketplace that combines low revenue per deal (about USD 21), low purchase frequency, off-platform payment and a success-based fee. Every comparable that survives uses per-lead fees, subscriptions, on-platform payment, or four-figure success fees under contract [S16][S17][S19][S20][S21].
- **Carwow abandoned cost-per-sale** despite having contracted dealers [S20].
- **Zaarly**, the closest consumer "post a request with a price" precedent, closed that product after two years and the company ceased operations in 2021 [S27]. Counterpoint for balance: a TechCrunch commentator argued Zaarly abandoned the vision too early [S27].
- **Thumbtack's CEO** describes the RFQ model as a detour of one to two years [S15]; Thumbtack remains horizontal and its pros publicly complain about lead economics [S16].
- **Leakage rises with trust and with transaction size** [S5][S11]; commissions themselves induce leakage [S8].
- **Waiving fees is not a cure**: ZBJ's waiver brought fake transactions [S11].
- **Bounty supply concentrates** in a few professional solvers [S36], which undermines the "many brokers compete" premise and suggests a handful of brokers would capture most requests and then have every reason to keep clients for themselves.
- **Lead-fee models carry their own failure mode**: supplier resentment and regulatory action over lead quality [S16][S18]. Moving to rank 1 in table B is better, not safe.
- **Haraj**, with dominant liquidity, charges 1% on trust and needs discounts to encourage payment [S26]. A newcomer charging 0.2% on trust is weaker on both counts.
- **Evidence in Muwakkil's favour**, for balance: the SAR 800 reward level is within the global car-concierge fee range [S23], so the *customer-side price point* is not implausible; real-estate success fees of 15–40% of commission show that large referral cuts are sustainable where enforcement exists [S21][S22]; and supply-first, constrained launches have worked repeatedly [S13].

---

## Gaps

**Not found in this session (search budget exhausted or pages unreachable):**
- Saudi or MENA marketplace CAC or cost per first transaction (only unrelated 2023 app-install benchmarks surfaced [S39]); the Sensor Tower 2025 Middle East App Growth Report may hold usable figures and was not read.
- Supply-side acquisition cost at Thumbtack, Angi or Uber.
- Any general estimate of marketplace leakage rates.
- Buyer-to-supplier ratios and fill-rate numbers for Uber, Airbnb, Upwork, Thumbtack.
- Dated history of Thumbtack's pricing changes; Angi lead price ranges; IndiaMART and UpCounsel models.
- Fee schedules for Vinted, Mercari, OfferUp, StockX (official), Mrsool.
- Frameworks by Gurley (ten factors), Sarah Tavel, Casey Winters, Dan Hockenmaier, Version One, a16z on managed marketplaces, Sangeet Choudary.
- Evidence on Bountysource, HackerOne, Bountify, Google Answers, referral-hiring bounties.
- Evidence that deposits or prepayment improve requester seriousness or supplier response.
- Full text of every source: Gurley's table, Lenny Rachitsky's series, NFX's 19 tactics, the HBS ZBJ case and the HBR articles should be read directly before quotation. The hosts abovethecrowd.com, www.lennysnewsletter.com and whop.com must be allowed in the session's network settings for that.

**Needs primary research in Riyadh:**
1. What share of real customers will prepay or deposit a reward, and at what amounts by category.
2. Whether informal brokers will pay SAR 10–50 to unlock a verified request, and how that changes with deposit-backed requests.
3. Actual request-to-deal conversion and time-to-first-offer on 100 real requests.
4. Actual fee remittance by brokers after a deal closes off-platform (true leakage).
5. Broker response probability per invitation (drives the number of brokers needed).
6. Founder minutes per request.
7. Typical finder's fees that Riyadh car brokers and spare-part sourcers already charge, and who pays them.
8. Payment-gateway cost on small reward amounts and the licensing position on holding customers' reward money.

---

## R — Background knowledge NOT retrieved in this session (RECALL; unverified; do not cite without checking)

These are included only so the lead analyst knows what to verify. Confidence reflects my memory, not a source.

| # | Item | My confidence |
|---|---|---|
| R1 | Etsy charges a 6.5% transaction fee plus a USD 0.20 listing fee; Fiverr takes 20% from sellers plus a buyer service fee of about 5.5%; Poshmark takes 20% on sales over USD 15; Vinted charges buyers a "buyer protection" fee of roughly 5% plus a small fixed amount and sellers nothing; Mercari (US) has charged about 10%; OfferUp charges about 12.9% on shipped items and nothing on local cash deals | Medium–High |
| R2 | Thumbtack moved from pros buying credits to send quotes, to charging when the customer responds (around 2017), to "Instant Match" with automatic charging for direct leads (around 2018) | Medium |
| R3 | DoorDash began as a simple site with PDF menus and the founders delivering orders; Zappos' founder photographed shoes in shops and bought them at retail when ordered; Airbnb sent photographers to hosts in New York | High |
| R4 | "Come for the tool, stay for the network" is Chris Dixon's phrase (2015); the Craigslist "unbundling" graphic is Andrew Parker's (2010); Gurley's "All Markets Are Not Created Equal" lists ten factors including frequency and whether payment flows through the platform | High |
| R5 | Google Answers let askers set a price per question and took a cut; it closed in 2006; a field experiment by Chen, Ho and Kim found higher prices bought longer but not better answers | Medium |
| R6 | Liu, Yang, Adamic & Chen (Management Science, 2014) found higher rewards on Taskcn attracted more and better submissions, while an early high-quality "reserve" submission deterred strong entrants | Medium |
| R7 | Bountysource failed to pay out bounties and became insolvent around 2023; HackerOne charges companies a platform fee on top of bounties | Medium |
| R8 | Saudi VAT is 15%; mandatory registration applies above SAR 375,000 of annual taxable revenue | High (confirm with regulatory thread) |
| R9 | Customary Saudi real-estate brokerage commission is 2.5% of the sale value | Medium (confirm with regulatory thread) |
| R10 | Haraj frames its commission as a moral obligation on the seller's conscience rather than an enforced charge | Medium |
| R11 | Saudi vehicle sales can be completed through an official electronic vehicle-sale service with an intermediary account for the price, which keeps the goods payment outside any private marketplace | Medium (confirm with regulatory thread) |
| R12 | Paid app installs in Saudi Arabia are among the more expensive globally, typically several US dollars each | Low–Medium |

---

## Sources

"Read" column: **snippet** = I saw only the search tool's extract or summary of the page; no page in this table was opened and read in full (fetching was blocked).

| ID | Claim supported | Title | Publisher | URL | Published | Read | Type | Confidence |
|---|---|---|---|---|---|---|---|---|
| S1 | eBay rake just under 10% (2011); merchant model >30%; high rake as "pricing umbrella" | A Rake Too Far: Optimal Platform Pricing Strategy | Above the Crowd (Bill Gurley) | https://abovethecrowd.com/2013/04/18/a-rake-too-far-optimal-platformpricing-strategy/ | 2013-04-18 | snippet | press (investor essay) | Medium |
| S2 | Gurley table range OpenTable 1.9% to Shutterstock 70% | Marketplace pricing: How to define your ideal take rate | Sharetribe Academy | https://www.sharetribe.com/academy/how-to-set-pricing-in-your-marketplace/ | undated | snippet | company (guide) | Medium |
| S3 | FY2025 take rates: Fiverr 27.7%, Etsy 24.2%, Upwork 18.7%, eBay 13.9%, Airbnb 13.4% | What is a take rate | Whop | https://whop.com/blog/what-is-a-take-rate/ | undated (covers FY2025) | snippet | press (company blog compilation) | Medium |
| S4 | Etsy 22.3% and Upwork 18.0% in 2024; Uber ~26.9% computed; comparability caveats; StockX spreadsheet figure | What Is Take Rate in a Marketplace? | Rework | https://resources.rework.com/libraries/marketplace-growth/marketplace-take-rate | undated | snippet | press (guide) | Medium (Low for StockX) |
| S5 | Trust raises hiring but also disintermediation (RCT) | Trust and Disintermediation: Evidence from an Online Freelance Marketplace | Management Science 67(2):794–807 (Gu & Zhu) | https://pubsonline.informs.org/doi/10.1287/mnsc.2020.3583 | 2021 | snippet (abstract) | academic | High |
| S6 | Restricting unmonitored communication reduces disintermediation | Technology and Disintermediation in Online Marketplaces (draft) | Wharton Mack Institute (G. Gu) | https://mackinstitute.wharton.upenn.edu/wp-content/uploads/2021/03/Gu-Grace_Technology-and-Disintermediation-in-Online-Marketplaces.pdf | 2021 (draft) | snippet | academic (working paper) | Medium |
| S7 | Countermeasure list; leakage partial in equilibrium | Marketplace Leakage | Management Science 70(3):1529–1553 (Hagiu & Wright) | https://ideas.repec.org/a/inm/ormnsc/v70y2024i3p1529-1553.html | 2024 | snippet (abstract) | academic | High |
| S8 | Commissions raised ride-hailing leakage ~4 pp, doubling detected off-platform trips | Platform Leakage: Incentive Conflicts in Two-Sided Markets | Xie & Zhu, Platform Strategy Symposium paper (BU Questrom) | https://questromworld.bu.edu/platformstrategy/wp-content/uploads/sites/49/2023/06/PlatStrat2023_paper_27.pdf | 2023 | snippet | academic (working paper) | Medium |
| S9 | Front-loaded pricing as response to disintermediation | Enache & Rhodes working paper (title not captured; URL association inferred from search results) | Toulouse School of Economics | https://publications.ut-capitole.fr/50863/1/wp_tse_1645.pdf | 2025-05 | snippet | academic (working paper) | Low–Medium |
| S10 | Disintermediation as a network property; Homejoy example; remedies | Why Some Platforms Thrive… and Others Don't (summary of Zhu & Iansiti, HBR Jan–Feb 2019) | MAAW summary of HBR | https://maaw.info/ArticleSummaries/ArtSumZhuandIansiti2019.htm | 2019 | snippet (secondary) | academic/press | Medium |
| S11 | ZBJ 20% commission, leakage, June 2015 waiver, fake transactions, value-added pivot | ZBJ case (unofficial copy); Baidu Baike entry | pdfcoffee copy; Baidu Baike | https://pdfcoffee.com/zbj-case-pdf-free.html ; https://baike.baidu.com/en/item/Zhubajie.com/890402 | undated | snippet | academic case (unverified copy) | Low–Medium |
| S12 | Homejoy leakage, 15–20% monthly rebooking, USD 19 promos, lawsuits | Why Homejoy Failed…; Homejoy: a Silicon Valley darling's path to the grave; OII blog | TechCrunch; HBS Digital Initiative (student post); Oxford Internet Institute | https://techcrunch.com/2015/07/31/why-homejoy-failed-and-the-future-of-the-on-demand-economy/ ; https://d3.harvard.edu/platform-digit/submission/homejoy-a-silicon-valley-darlings-path-to-the-grave/ ; https://www.oii.ox.ac.uk/?p=14787 | 2015-07-31; undated | snippet | press / academic blog | Medium |
| S13 | 17 marketplaces; constraint; supply-first 80%; levers early and at scale | How to kickstart and scale a marketplace business (series) and author's X posts | Lenny's Newsletter (L. Rachitsky) | https://www.lennysnewsletter.com/p/how-to-kickstart-and-scale-a-marketplace ; https://x.com/lennysan/status/1205518261137203201 | 2019-11 to 2019-12 | snippet | press (practitioner research) | Medium–High |
| S15 | Thumbtack 3+ quotes metric; RFQ → matchmaking; SaaS tool; scraping | How Billion Dollar Marketplaces Are Built (Thumbtack CEO interview); LAUNCH festival notes | NFX; Medium (This Week in Startups notes) | https://www.nfx.com/post/billion-dollar-marketplace-thumbtack ; https://medium.com/this-week-in-startups-notes/42-days-to-launch-festival-spotlights-on-marco-zappacosta-thumbtack-c643a4719531 | undated | snippet | press (founder interview) | Medium |
| S16 | Thumbtack charges per lead not per hire; price ranges and complaints | What is Thumbtack & how it works; Thumbtack Community threads; Trustpilot | Housecall Pro; Thumbtack Community; Trustpilot | https://www.housecallpro.com/resources/what-is-thumbtack-how-it-works/ ; https://community.thumbtack.com/discussion/2397/how-leads-are-priced ; https://community.thumbtack.com/discussion/comment/4400/ | undated | snippet | press / forum | Medium (model), Low (prices) |
| S17 | Bark credit price USD 2.35; 5–20 credits per lead; expiry rule | What is a credit and how much does it cost?; Bark cost UK | Bark help centre; whito.co.uk | https://help.bark.com/hc/en-us/articles/13346288068892 ; https://whito.co.uk/tools/bark-cost-uk/ | undated | snippet | company / press | High (credit price), Low–Medium (per lead) |
| S18 | FTC order against HomeAdvisor, up to USD 7.2M, lead-quality claims | HomeAdvisor matter (1923106); FTC fines HomeAdvisor | US Federal Trade Commission; TechCrunch | https://search.ftc.gov/legal-library/browse/cases-proceedings/1923106-homeadvisor-matter ; https://techcrunch.com/2023/01/23/the-ftc-fines-homeadvisor-up-to-7-2m-for-lying-about-lead-quality-and-other-matters | 2022-03 to 2023-04 | snippet | official / press | High |
| S19 | TrueCar monetisation per unit USD 335 / 352 / 380 / 472 | TrueCar Form 10-K FY2022 and FY2020 | US SEC (EDGAR) | https://www.sec.gov/Archives/edgar/data/1327318/000132731823000006/true-20221231.htm ; https://www.sec.gov/Archives/edgar/data/1327318/000132731821000019/true-20201231.htm | 2023; 2021 | snippet | official (company filing) | High |
| S20 | Carwow dropped cost-per-sale in 2020 for cost-per-enquiry; unofficial £250–500 figure | Carwow: a 'race to quality' not 'to the bottom'; partners page; unofficial business-model blog | Carwow; businessmodelcanvastemplate.com | https://www.carwow.co.uk/partners/insights/blog/carwow-ditches-cost-per-sale-model-in-2020 ; https://www.carwow.co.uk/partners/new | undated (2020) | snippet | company / press | Medium–High (model change), Low (amount) |
| S21 | Zillow Flex fee 15–40% of commission; 40% on seller connections; rise in 2023 | Flex pricing; Zillow Preferred FAQ; Zillow Flex Fee Rises to 40 Percent | Zillow; Mike DelPrete | https://www.zillow.com/premier-agent/flex-pricing ; https://www.zillow.com/preferred/faq/ ; https://www.mikedp.com/articles/2023/10/12/zillow-flex-fee-rises-to-40-percent | current; 2023-10-12 | snippet | company / press | High |
| S22 | Referral fee 25% typical, 20–40% range; USD examples | The Complete Guide to Real Estate Referral Fees 2026; Real Estate Referral Fees report | The Close; Consumer Federation of America | https://www.theclose.com/real-estate-referral-fees ; https://consumerfed.org/wp-content/uploads/2020/09/Real-Estate-Referral-Fees-Report-9-21-20.pdf | 2026; 2020-09-21 | snippet | press / research | Medium–High |
| S23 | Car broker/concierge fees USD 200–1,000, up to 3,000 | How Much Does a Car Broker Cost?; Car-Buying Services; car broker guide | CarWhere (vendor); Experian; Chase; Credit Karma | https://www.carwhere.com/guides/car-broker-cost ; https://www.experian.com/blogs/ask-experian/car-buying-services-what-you-need-to-know/ ; https://www.chase.com/personal/auto/education/buying/car-broker | undated (2025–2026) | snippet | company / press | Medium |
| S24 | The RealReal take rate ~38.4% (2024); 2022 commission change | 2024 Annual Report; Q3 2024 results | The RealReal; third-party summaries | https://s25.q4cdn.com/440516453/files/doc_financials/2024/ar/2024-Annual-Report.pdf ; https://www.sec.gov/Archives/edgar/data/1573221/000157322124000124/real-20241104xex991pressre.htm | 2025; 2024-11-04 | snippet (via summaries) | official (company filing) | Medium |
| S25 | Soum commission 10–20% of product value | Saudi online marketplace Soum closes $18m Series A | Arab News; Wamda (which of the two carries the quote was not confirmed) | https://www.arabnews.pk/node/2429721/business-economy ; https://www.wamda.com/index.php/en/2023/12/soum-raises-18-million-series-round-led-jahez | 2023-12 | snippet | press (founder quote) | Medium |
| S26 | Haraj 1% fee, discount scheme, small-fee rule, 2016 membership prices | Haraj FAQ; Discount System; KSA car seller Haraj turns down $20M | Haraj; Wamda | https://haraj.com.sa/en/faq ; https://haraj.com.sa/en/discount.php ; https://wamda.com/2016/05/ksa-car-seller-haraj-turns-down-20m | current; 2016-05 | snippet | company / press | Medium–High |
| S27 | Zaarly request model, >USD 1M/month peak, 2013 shutdown of request product, certainty problem, 2021 closure; reverse model hard to scale | Zaarly Shutters Its Reverse Craigslist Marketplace…; Zaarly to cease operations; Three reasons why marketplaces fail | TechCrunch; Startland News; Sharetribe | https://techcrunch.com/2013/03/09/zaarly-shutters-its-reverse-craigslist-marketplace-goes-all-in-on-virtual-storefronts-as-co-founder-exits/amp/ ; https://startlandnews.com/2021/04/zaarly/ ; https://www.sharetribe.com/academy/3-reasons-why-peer-to-peer-marketplaces-fail-and-how-not-to/ | 2013-03-09; 2021-04; undated | snippet | press | Medium–High |
| S28 | Lead response: 42-hour average, 7× within an hour, 60× vs 24h; InsideSales 100× / 21× | The Short Life of Online Sales Leads; HubSpot and CBS write-ups | Harvard Business Review (via BYU ScholarsArchive); HubSpot; CBS News | https://scholarsarchive.byu.edu/facpub/9711 ; https://blog.hubspot.com/sales/average-lead-response-time-sales-data ; https://www.cbsnews.com/news/online-sales-leads-how-long-are-they-hot/ | 2011-03 | snippet (secondary) | academic/press | Medium (HBR), Low–Medium (InsideSales) |
| S29 | Atomic network; supply first for marketplaces; hard side | The Cold Start Problem (book page and chapter excerpts) | a16z; andrewchen.com | https://a16z.com/books/the-cold-start-problem/ ; https://andrewchen.com/solve-a-hard-problem-cold-start-problem/ | 2021 | snippet | press (book) | Medium |
| S30 | 19 tactics; hardest side first; SaaS tool; manual fulfilment | 19 Tactics to Solve the Chicken-or-Egg Problem and Grow Your Marketplace | NFX (J. Currier) | https://www.nfx.com/post/19-marketplace-tactics-for-overcoming-the-chicken-or-egg-problem | 2019-07 | snippet | press (investor essay) | Medium |
| S31 | Liquidity metrics; no thresholds; Airbnb fill-rate change; TaskRabbit north star | WTF is Marketplace Liquidity? | Point Nine | https://writing.pointnine.com/p/wtf-is-marketplace-liquidity | undated | snippet | press (investor essay) | Medium |
| S32 | Liquidity definitions; unverified 35–50% benchmark | Liquidity (glossary); What Is Marketplace Liquidity?; marketplace liquidity metrics | Sharetribe; Rework; Directorism | https://www.sharetribe.com/marketplace-glossary/liquidity/ ; https://resources.rework.com/libraries/marketplace-growth/marketplace-liquidity | undated | snippet | company / press | Medium (definitions), Low (benchmark) |
| S33 | Match rate and market depth as marketplace metrics | 13 metrics for marketplace companies | Andreessen Horowitz | https://a16z.com/13-metrics-for-marketplace-companies/ | 2020-02-21 | snippet | press (investor essay) | Medium |
| S34 | LTV:CAC 3:1 origin and limits; payback under 12 months; CAC must be fully loaded | Why do investors care so much about LTV:CAC; 16 Startup Metrics; assorted benchmark blogs | Andreessen Horowitz; FE International; others | https://a16z.com/why-do-investors-care-so-much-about-ltvcac/ ; https://a16z.com/16-startup-metrics/ ; https://www.feinternational.com/blog/ltv-to-cac-ratio-what-benchmark-do-buyers-expect | various | snippet | press | Low–Medium |
| S35 | Upwork conversion fee and circumvention penalties | The Upwork Conversion Fee; Why can't I get paid directly | Upwork help centre | https://support.upwork.com/hc/en-us/articles/17995710125715--The-Upwork-Conversion-Fee ; https://support.upwork.com/hc/en-us/articles/360048105134-Why-Can-t-I-Get-Paid-Directly | undated | snippet | company | High (policy), Low (13.5% rate) |
| S36 | Taskcn bounty model; winner concentration; weak reward–submission link; field experiment exists | Crowdsourcing and Knowledge Sharing: Strategic User Behavior on Taskcn; Crowdsourcing with All-Pay Auctions: a Field Experiment on Taskcn | ACM EC 2008 (Yang, Adamic, Ackerman); Liu, Yang, Adamic, Chen | https://dl.acm.org/doi/10.1145/1386790.1386829 ; http://yanchen.people.si.umich.edu/papers/taskcnfield_2013_04_MS_distr.pdf | 2008; 2013 | snippet | academic | Medium |
| S39 | Only Saudi install-cost data surfaced (2023, unrelated app types); generic CPI ranges | AppsFlyer benchmarks (Saudi Arabia, 2023); Facebook Ads cost-per-install pages | AppsFlyer; Superads | https://www.appsflyer.com/benchmarks/dating/dating/dating---overall/android/saudi-arabia/2023-02-01/small ; https://www.superads.ai/facebook-ads-costs/cost-per-app-install/united-arab-emirates | 2023; 2024–2025 | snippet | research-vendor | Low |
| S37 | Title only: 10% fee and marketplace struggle | If You Think 10% Is A Good Transaction Fee For Your Marketplace, Then It Will Struggle | TechCrunch | https://techcrunch.com/2013/03/16/marketplaces-businesses-are-tough-to-build/ | 2013-03-16 | title only | press | Low (content not seen) |
| S38 | Listed for follow-up; content not retrieved | A Guide to Marketplaces (2nd ed.) | Version One Ventures | https://versionone.vc/marketplaces-guide-ed2/ | undated | not read | press (investor guide) | n/a |
