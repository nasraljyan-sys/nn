# Thread B — International case studies of request-driven / reverse / demand-first marketplaces

**Analyst note on method and limits (read first).**
- Research date: 2026-12-20. English and Arabic web searches were run (≈32 queries executed).
- **No page could be opened.** The page-reading tool failed on every host tried (techcrunch.com, medium.com, abovethecrowd.com did not resolve — they are outside this session's network allow-list). Therefore **every source below was seen only as a search-engine result summary ("snippet")**, never as a full page. Confidence levels are capped accordingly.
- **The shared web-search budget ran out part-way through.** About 40% of the companies named in the brief could not be searched at all. They are listed under "Gaps" as NOT RESEARCHED rather than filled from memory.
- A small number of well-known facts are included from analyst background knowledge to keep the analysis coherent. Each is marked **[BG]** = *background knowledge, not retrieved in this session, no URL, must be verified before it is quoted in the final report*. No number marked [BG] should be treated as evidence.
- Labels used: VERIFIED FACT · REPORTED · ESTIMATE · UNVERIFIED · NOT FOUND, as defined in the common brief. Because nothing was read in full, almost nothing is labelled VERIFIED FACT; the best-supported items (official filings/press releases seen via snippet, or several independent outlets agreeing) are labelled "REPORTED (official)" or "REPORTED (multi-source)".

---

## Key findings

1. **In consumer markets, the "post a request, let suppliers compete" mechanism has been repeatedly launched and repeatedly withdrawn — usually by the company itself.** Zaarly shut its "request anything" marketplace in March 2013 and closed entirely in April 2021 [S13][S14]; TaskRabbit killed task bidding in July 2014 after bids and completed tasks declined [S6][S7]; Priceline retired Name-Your-Own-Price for flights (2016), cars (2018) and, per Wikipedia only, hotels (2020) [S1][S4][S5]; eBay withdrew "Want It Now" around 2010 [S18]; Fiverr retired public Buyer Requests for algorithmically-routed Briefs and then for an AI matcher [S33]; CarWoo's dealer reverse auction ran out of cash in January 2014 [S39]. For Muwakkil this is the single most important base-rate fact: the model is not untried — it has been tried by well-funded teams and mostly abandoned.

2. **Where request-first survives at scale, the supplier pays for access to demand (lead fee or subscription); success commission on a consumer-paid finder's reward is essentially absent among the winners.** LendingTree (US$319.7m revenue in Q4 2025 alone) is paid by lenders/insurers [S37]; IndiaMART (≈INR 1,388 crore FY25 revenue, ≈217k paying suppliers) is subscription-funded [S42]; Bark sells credits per lead [S28]; Thumbtack and Angi charge pros per lead [S10][S31][S34]; UpNest/HomeLight take 25–33% of the agent's commission [S41]. Muwakkil's design — consumer funds a reward, platform skims 10% of it on success — has no scaled precedent that I could find.

3. **Muwakkil's assumed SAR 80 (~US$21) per completed deal is small against every documented analogue.** A single Thumbtack lead is reported by pros at US$120–165 in some categories (anecdotal) [S34]; a Bark lead is estimated at ~£7–40 and is sold to roughly five pros [S28]; uShip takes ~15–17% of the shipping price [S46]; Airtasker's monetisation rate was 21.6% of GMV on an average A$250 task (≈A$54 per booked task, my arithmetic) [S32]; real-estate referral platforms take ~30% of a multi-thousand-dollar commission [S41]. Lead-gen analogues also collect *whether or not a deal closes*; Muwakkil collects only on completion and only if the completion is visible to it.

4. **The reward level (≈SAR 800 ≈ US$213) is, however, in line with what consumers demonstrably pay human car brokers abroad.** US and Australian car-buying brokers are reported to charge flat fees of roughly US$200–1,000 / A$200–1,000 (some higher), or are paid by the dealer [S38]. This is evidence of real willingness to pay for *a trusted person who finds and negotiates a car* — but it is paid to a known professional as a service fee, not posted as a bounty to a crowd. It supports a concierge/brokerage *service* more than it supports a bounty *marketplace*.

5. **The documented reason for abandoning open requests is not lack of buyer interest — it is unreliable fulfilment.** Zaarly's CEO said the problem was "certainty": the platform could not guarantee that a posted request would be met [S13]. TaskRabbit cited falling bids and completed tasks and found both sides unhappy with bidding [S6][S9]. Urban Company dropped a lead-generation business that was ~50% of revenue in 2017 because it could not control whether or how well the job was done [S35]. A request marketplace sells a promise ("someone will find it"); each unfilled request destroys trust in that promise.

6. **Marketplace practitioners classify request→quote→accept flows as "double-commit" and regard them as the lowest-liquidity design.** a16z's Marketplace Glossary states that double-commit marketplaces "tend to have the lowest liquidity, since effort is required from both sides to match" [S50]; a practitioner summary adds that marketplaces and VCs have been "walking away" from the model because of its relatively low fill rate [S51]. This is the structural answer to "why is it rarer than classifieds": a listing needs one side to act once; a request needs the buyer to specify, several suppliers to respond individually, and the buyer to evaluate and commit.

7. **The direction of travel among survivors is away from "many suppliers quote" and toward "instant result, buyer picks".** Thumbtack replaced pay-to-quote with Instant Match (2017) and Instant Results (2018), claiming tripled quotes and +60% customer contact [S10][S11]; TaskRabbit moved to bookable taskers with posted hourly rates [S7]; Priceline replaced bidding with instant "Express Deals" [S5]; Angi moved to "homeowner choice" in January 2025, cutting network revenue 79% in Q4 2025 [S31]; Carwow dropped cost-per-sale for cost-per-enquiry in 2020 [S25]. Muwakkil is proposing to launch the version of the model that the incumbents evolved out of.

8. **Priceline shows the conditions under which consumer name-your-price genuinely worked — and those conditions are absent for used cars, parts and property in Riyadh.** NYOP worked while airlines/hotels had perishable distressed inventory they wanted to discount invisibly; it declined when airlines tightened capacity and when a cumbersome bid process met the mobile era [S1][S2][S3]. A used-car seller or parts dealer has no perishable inventory and no reason to hide a discount.

9. **Car-specific reverse marketplaces have a poor record even with capital.** CarWoo (dealers bid on a buyer's requested car) closed in January 2014 [S39]. TrueCar — the best-funded "dealers compete for you" brand — lost US$31m in 2024 and was taken private for ≈US$227m in January 2026 [S36]. Carwow reached £104.2m revenue in 2025 but still reported an adjusted EBITDA loss of £7.6m, and it abandoned success-based dealer fees [S21][S23][S25]. All three monetise franchised **new-car dealers**, a concentrated, professional supply side with marketing budgets — unlike Muwakkil's informal brokers.

10. **Real-estate "agents compete for you" works, but only by taking a large slice of a large, contract-enforced commission.** UpNest's fee is reported at 30% of the agent's commission; HomeLight's own help centre is reported to state a 33% standard fee in some cases, with 25–30% historically [S41]. The model depends on (a) commissions worth thousands of dollars and (b) brokerages that sign referral agreements and pay at closing. Whether Saudi brokers would sign and honour such agreements with a small platform is untested.

11. **Open bidding does survive in a few consumer categories — where the job is fulfilled and paid *through* the platform.** Airtasker (A$208.7m GMV, 835,647 booked tasks, 21.6% monetisation rate in FY25; GMV A$239.8m in FY26) [S32], uShip (reverse auction for freight; ~15–17% match fee) [S46] and Shiply [S47] all hold payment and so can enforce their cut. Muwakkil's underlying transaction (a car, a plate, a property) is settled off-platform between buyer and seller; only the reward could be escrowed.

12. **Mrsool is real Saudi evidence that consumers will post free-text requests and accept bids — but for a low-ticket, high-frequency, minutes-to-fulfil errand.** Couriers bid a delivery price that the shopper can reject [S44][S45]; NOMW Capital took a majority stake in 2025 ahead of a possible Tadawul listing [S43]. It demonstrates cultural acceptance of bargaining UX, not that the mechanism works for infrequent, high-value, trust-heavy purchases. Mrsool's commission terms are not officially published; third-party figures conflict [S45].

13. **Cross-border "bring me this item for a reward" platforms are the closest structural analogue to a consumer bounty, and they have stayed small.** Airfrov (Singapore) shut on 1 April 2021 [S48]. Grabr still appears to operate; traveller rewards are guided at ~10–20% of item cost and the platform historically charged a 7% service fee, with only ~US$3.5m of angel funding reported [S49]. A bounty model can clear, but no example found has grown large.

14. **Request-first is durable as a *feature* of a liquid listings marketplace, not as a standalone product.** Alibaba's RFQ market (company-claimed 20,000+ new requests/day) sits on top of a supplier-subscription catalogue [S54]; IndiaMART's buyer enquiries are sold to subscribed suppliers [S42]; eBay and Fiverr both ran request boards as side features and removed them [S18][S33]. The listings supply the liquidity and the SEO; the request board harvests residual demand.

15. **A 10% rake is "safe" in Gurley's framework but does not rescue thin unit economics.** Gurley's "A Rake Too Far" (2013) argues the most dangerous platform strategy is pricing too high; his table of marketplace rakes reportedly ranges from <2% (OpenTable) to 70% (Shutterstock) [S21][S57]. That logic defends a low percentage only when GMV is large and frequent. Muwakkil's rake is 10% of the *reward*, i.e. roughly 0.1–1% of the underlying purchase — closer to a payments margin than a marketplace take.

16. **Lead-gen models that do scale carry their own documented pathology: supplier resentment and regulatory risk.** The FTC ordered HomeAdvisor to pay up to US$7.2m (announced Jan 2023) over misrepresented lead quality [S30]; HBS's case note on Thumbtack records "dozens" of pros complaining of spending hundreds of dollars on quotes for few or no jobs [S12]; eBay users reported Want-It-Now posters being bombarded with irrelevant offers [S18]. If Muwakkil pivots to charging brokers per lead, it inherits this problem.

17. **Base rate (ESTIMATE, my own tally of a non-random sample).** Of 24 request-driven ventures/features whose outcome I could establish, 6 are dead or retired outright, 5 survived only by abandoning or diluting the request/bid mechanism, 1 was sold at a distressed value, and 12 continue — of which every one at scale is lead-fee, subscription, referral-share (25–33% of a professional's commission) or escrowed-commission (≈15–22%) based. Dead start-ups are under-documented, so the true failure rate is higher.

---

## Detailed evidence

### 1. Case studies

Legend: **[BG]** = background knowledge not retrieved this session. All other facts are from search summaries (not full pages).

#### 1.1 Consumer goods / name-your-price

**Priceline "Name Your Own Price" (US, launched 1998 [BG])**
- *Flow:* buyer names a price for an opaque flight/hotel/car; suppliers accept or not; buyer is committed if accepted.
- *Monetisation:* spread between bid and supplier's net rate [BG].
- *What changed:* ended for flights on 1 Sept 2016 [S1]; for rental cars in 2018, replaced by "Express Deals" (discounted opaque rate, no bidding) [S5]; Wikipedia gives 2020 for hotels (single source; Skift in 2018 said no plan to sunset hotels) [S2][S4].
- *Documented reasons:* Phocuswright analyst: the feature had been declining for several years while Booking.com grew; airlines now tightly control capacity so there is less distressed inventory; the company itself blamed reduced airline competition; reporting calls the bid process cumbersome and a poor fit for mobile [S1][S2][S3]. REPORTED (multi-source), Medium confidence.
- *[BG]:* Priceline's WebHouse Club (name-your-price for groceries and gasoline) closed in 2000 after heavy losses — the best-known attempt to take NYOP into everyday consumer goods. Not retrieved; verify.
- *Lesson:* consumer bidding works only where suppliers hold perishable surplus they want to discount invisibly. Buyers and platforms both migrated to instant, certain prices.

**Zaarly (US, 2011)**
- *Flow:* "reverse Craigslist" — buyers post what they want and what they'll pay; nearby people fulfil [S13].
- *Traction:* at peak processed more than US$1m in transactions per month (Sharetribe's account) [S15]. REPORTED, Medium-Low.
- *Pivot:* March 2013 — removed the request marketplace from web and app, kept only curated seller "storefronts"; a co-founder left [S13][S16]. Later pivoted again to vetted home services [S15].
- *Founder's stated reason:* critics expected trust/quality to be the problem; Fishback said the real issue was **certainty** — a start-up must either guarantee supply for specific services or steer buyers to things known to be in supply [S13]. REPORTED, Medium.
- *Outcome:* ceased operations April 2021 "after 10 years of grinding" [S14]. Dead.

**eBay "Want It Now" (US/UK, mid-2000s [BG] – c.2010)**
- *Flow:* buyers posted wanted ads; sellers searched them and responded with listings [S19].
- *Outcome:* discontinued around 2010 per an eBay Community answer; still live in the UK in Sept 2008 [S18][S20]. eBay gave no public reason.
- *User-reported reasons (UNVERIFIED, forum):* posters were bombarded with irrelevant offers; eBay began penalising sellers for irrelevant responses; speculation it encouraged off-platform sales [S18]. Low confidence, but notable: the largest consumer marketplace on earth had the liquidity to make a wanted board work and still removed it.

**Greentoe (US, YC 2014)**
- *Flow:* shopper names a price for a specific new product; offer goes to a network of manufacturer-authorised retailers; first to accept wins [S27].
- *Monetisation:* NOT FOUND (free to consumers; retailer terms undisclosed).
- *Outcome:* site still live; reports acquiring DiscountBandit (agreed Q3 2023) [S27]. Alive but no evidence of scale. Low-Medium confidence.

**Netotiate, Ubokia, PriceWaiter, Shpock, Craigslist/Facebook "wanted/ISO"** — NOT FOUND / NOT RESEARCHED (one combined query returned nothing relevant; budget exhausted). See Gaps.

#### 1.2 Services RFQ

**Thumbtack (US, 2008 [BG])**
- *Original flow:* customer describes a job; pros **paid to send a quote**, and the quote became visible to the customer only after payment [S10].
- *Why changed:* Thumbtack's own design team said charging to quote put friction in the wrong place and misaligned incentives [S10]. HBS case note: "dozens" of online complaints from pros who spent hundreds of dollars on quotes and won few or no jobs [S12].
- *New flow:* Instant Match (Sept 2017) auto-generates quotes from pro preferences and charges when the customer responds; Instant Results (May 2018) shows a list of available pros immediately. Company claim: quotes sent more than tripled and customer contact rose 60% [S11]. REPORTED (company), Medium.
- *Economics:* pay-per-lead, price varies by category/market/competition; anecdotal pro reports of US$120 for a US$400 job and a US$165 minimum lead in coaching [S34] (UNVERIFIED, forum/Trustpilot). Revenue reported as >US$300m in 2023 with EBITDA profitability (Built In; secondary) [S34].
- *North-star metric:* "Hire Rate" — found to correlate with later NPS (Lenny Rachitsky, quoting Thumbtack) [S53].
- *Outcome:* thriving, but **not** on the original RFQ mechanics.

**TaskRabbit (US, 2008 [BG])**
- *Original flow:* post a task, "rabbits" bid, poster picks.
- *Change:* announced 17 June 2014 after declines in bids and in accepted/completed tasks; relaunched 10 July 2014 with instantly-bookable taskers at set hourly rates in four categories [S6][S7].
- *Reasons:* marketplace ops found both customers and contractors unhappy with bidding; contractors felt they were underselling themselves [S9]. Busque later: "I wish we had done this sooner" [S8]. A secondary source says completed tasks doubled under the new model in testing (unsourced) [S9].
- *Academic:* Cullen & Farronato (Management Science, 2021) used TaskRabbit data: supply is highly elastic — when demand doubles, sellers roughly double tasks performed, prices barely move, and match probability falls only slightly [S55]. Baseline match rate NOT FOUND in the abstract.
- *Outcome:* pivoted; acquired by IKEA in 2017 [BG].

**Angi / HomeAdvisor (US)**
- *Flow:* homeowner submits a service request; matched pros pay per lead (plus subscriptions).
- *Regulatory:* FTC 2022 complaint alleged misrepresentation of lead quality/source (many leads bought from affiliates; many consumers not ready to hire); order announced Jan 2023, up to US$7.2m; no admission [S30]. REPORTED (official).
- *2025:* "homeowner choice" implemented Jan 2025; FY2025 revenue ≈US$1.03bn vs ≈US$1.19bn in 2024; Q4 2025 revenue −10% to US$240.8m, network revenue −79%, proprietary revenue +23%; service requests −4%, leads −9% [S31]. REPORTED (official IR), Medium-High.
- *Lesson:* even the largest lead-seller was pushed (by regulation and quality problems) toward the buyer choosing the pro rather than the platform blasting the request.

**Bark.com (UK, 2014 [BG])**
- *Flow:* buyer posts a request; pros spend credits to unlock contact details; ~5 pros per lead [S28].
- *Pricing:* credit ≈£1.80 + VAT list (≈£1.20–1.50 in packs); leads typically 5–20 credits → ≈£7–40 per lead; credits bought from 1 Nov 2025 expire after 3 months; no refunds (third-party guide) [S28]. ESTIMATE, Low-Medium.
- *Financials:* aggregators citing Companies House give Bark.com Global Ltd turnover ≈£84.9m (2024), ≈£81.9m (2023), pre-tax profit ≈£4.6m (2024); Endole shows £71.6m for the latest year (−15.7%); one site says "exceeding £54m" for 2024 [S29]. Sources conflict → Medium-Low; the filed accounts were not opened.
- *Outcome:* operating, apparently profitable; pure pay-per-lead; pays nothing back if no hire.

**Airtasker (Australia, 2012 [BG]; ASX-listed)**
- *Flow:* customer posts a task with a budget; taskers make offers; customer accepts; payment held by platform.
- *FY25 (to 30 Jun 2025):* GMV A$208.7m (+9.5%); 835,647 booked tasks; average task price A$250; monetisation rate 21.6% of GMV; marketplace revenue ≈A$45.0m; group revenue A$52.6m (+12.8%). *FY26:* GMV A$239.8m (+14.9%); marketplaces revenue A$52.0m [S32]. REPORTED (official ASX filings), Medium-High.
- *Not disclosed in what I saw:* offers per task, share of posted tasks that are booked.
- *Lesson:* the one clear consumer case where open bidding survives at scale — in local services, with in-app payment, a ~22% take, and >10 years of capital.

**Fiverr Buyer Requests → Briefs → AI matching**
- Public request board phased out across 2022–23 in favour of Briefs routed by algorithm to selected sellers; Fiverr's help centre now says an AI "headhunter" has fully replaced Briefs [S33]. Fiverr's official reason NOT FOUND; third-party interpretation is that the open board created "more noise than value" (UNVERIFIED).

**Urban Company / UrbanClap (India, 2014)**
- In 2017 discontinued its lead-generation business — then ~50% of revenue — to go full-stack [S35] (investor's account). Reasons: with lead-gen "you cannot control how the experience and partner will be"; customers wanted confirmed fulfilment, transparent pricing and standardised service; company says retention on both sides improved dramatically (company claim) [S35]. Required heavy investment in training, financing, tools. Later IPO'd (per the investor article title) [S35].

**Upwork, StarOfService, ProntoPro** — NOT RESEARCHED (budget).

#### 1.3 Cars

| Company | Flow | Who pays / how much | Traction & outcome | Source |
|---|---|---|---|---|
| **Carwow** (UK, c.2010–13 [BG]) | Buyer configures a new car; franchised dealers send offers | Historically a flat **fee per sale** from dealer (one low-reliability blog says £250–500); Carwow's own partner blog says cost-per-sale was replaced by **cost-per-enquiry** (2020) | Revenue £54.8m (2023) → £85.1m (2024; marketplace £58.9m, content £26.1m) → £104.2m (2025). Pre-tax loss £16.5m (2023), £20m (2024); adj. EBITDA loss £7.6m (2025). Operating, unprofitable | [S22][S23][S24][S25][S26] |
| **TrueCar** (US, 2005 [BG]) | Buyer sees a guaranteed price from certified dealers | Dealers pay (per-sale and subscription [BG]; per-unit fee NOT FOUND) | Net loss US$31m (2024); taken private at US$2.55/share ≈US$227m, closed 21 Jan 2026 | [S36] |
| **CarWoo** (US, 2009–2014) | Semi-anonymous reverse auction: dealers bid on the buyer's specified car | Fee model NOT FOUND | Closed Jan 2014 — rising burn, no new investment; staff went to TrueCar | [S39] |
| **Independent car brokers / buying agents** (US, AU) | Client hires a broker to locate and negotiate | **Consumer** pays flat ≈US$200–1,000 (US; dated source) / ≈A$200–1,000 (Finder), some A$500–3,000 (broker self-reported); or dealer pays A$250–1,000 referral; some 2–5% of price | Fragmented cottage industry; no dominant marketplace | [S38] |
| CarsDirect, Autobytel, CarBargains, CarEdge, Honk, Carvoy, DriveK, UK brokers | — | NOT FOUND / NOT RESEARCHED | — | — |

An anecdotal Quora answer from a founder of a shut reverse-auction car start-up asserts that there are essentially no true reverse-auction car services left [S40] (UNVERIFIED).

#### 1.4 Real estate

- **UpNest** (agents submit competing proposals to a seller/buyer): referral fee reported at **30%** of the agent's commission, paid at closing, calculated before the broker split [S41]. REPORTED (competitor blogs + Bankrate), Medium.
- **HomeLight** (algorithmic agent matching): fee is a percentage of the agent's gross commission; help centre cites **33%** standard in some cases; a 2022 trade report says it rose to 33% from 25% (<US$4m deals) / 30% [S41]. Medium.
- Industry norm for agent-to-agent referrals: **25–35%** [S41].
- Redfin, NoBroker, Magicbricks requirements, MENA request-based property apps — NOT RESEARCHED.

#### 1.5 Loans / insurance

- **LendingTree** (US, 1996 [BG]; "when banks compete, you win" [BG]): consumer submits one request, multiple lenders/insurers respond; revenue is referral/match fees paid by network partners [S37]. Q4 2025 revenue US$319.7m (insurance US$214.6m, consumer US$68.6m, home US$36.2m); FY2025 ≈US$1.12bn per a third-party tracker; 2026 guidance US$1.275–1.33bn [S37]. REPORTED (official release), Medium-High. Per-lead prices NOT FOUND.
- *Why it works:* financial products are standardised and fully specifiable in a form; suppliers have very high lifetime value per customer and large acquisition budgets; quoting is automated, so the "quote fatigue" problem does not arise.

#### 1.6 Freight / moving

- **uShip** (US, 2003–04 [BG]): shippers list loads, carriers bid (reverse auction); carriers pay no subscription, a "match fee" ≈15–17% of the shipping price when business is won (tiered in some categories); shippers also pay a service fee (one review: US$25–150, up to 17%) [S46]. Has added instant rates over time [S46].
- **Shiply** (UK, 2008 [BG]): same reverse-auction format; fee charged to both shipper and transporter, amount shown before acceptance; percentage NOT FOUND [S47].
- *Why it works:* carriers have idle return-leg capacity (near-zero marginal cost), jobs are heterogeneous and hard to price by catalogue, and payment runs through the platform.

#### 1.7 Cross-border personal sourcing / bounty

- **Airfrov** (Singapore, 2014–2021): travellers bring back requested goods for a fee; shut 1 April 2021 citing the collapse of international travel; operating company struck off [S48].
- **Grabr** (US, 2015 [BG]): shopper posts item + reward, travellers offer; 2016 coverage cites a 7% shopper service fee; current fee undisclosed; traveller reward guidance ≈10–20% of item cost, US$5 minimum; US$3.5m angel funding reported [S49]. Appears alive, small.
- Bistip, PiggyBee, Backpack, Superbuy/Taobao agents — NOT RESEARCHED.

#### 1.8 B2B RFQ

- **IndiaMART** (India, 1996 [BG]; listed): buyers post requirements; suppliers on paid subscriptions receive/consume enquiries. FY25 consolidated revenue ≈INR 1,388 crore (+16%); Q4 FY25 revenue INR 355 crore; ≈217,000 paying suppliers; unique business enquiries 27 million in the quarter (+10% YoY); net profit FY25 reported INR 181 crore (per article title — ambiguous period); platinum/gold tiers ≈50% of customers and ≈75% of revenue; ARPU ≈INR 65,590 per a non-authoritative blog [S42]. REPORTED (company release via press), Medium.
- **Alibaba.com RFQ:** free for buyers; suppliers quote within quotas tied to membership; Alibaba claims 20,000+ new RFQs/day; a third-party says responses are capped at 10 suppliers per RFQ (UNVERIFIED) [S54].
- TradeIndia, ThomasNet, Amazon Business RFQ — NOT RESEARCHED.

#### 1.9 MENA

- **Mrsool** (KSA, 2015 [BG]): "order anything" via chat; couriers bid a delivery price within a range, shopper can reject [S44][S45]. Commission: one Arabic guide says 20% of the restaurant invoice plus 20% of the courier's delivery price (example: courier's SAR 11 offer shown to customer as SAR 15); another says no fixed commission; another gives 15–25% for restaurants [S45] — third-party, conflicting, UNVERIFIED. April 2025: NOMW Capital acquired a majority stake, framed as preparation for a possible Tadawul listing; value undisclosed (PitchBook lists a US$200m buyout — UNVERIFIED) [S43]. Orders/revenue NOT FOUND.
- Other Saudi/Egyptian/Emirati/Jordanian request-first goods marketplaces — NOT RESEARCHED (budget). This is a material gap for the lead analyst; Thread on Saudi competitors should cover it.

### 2. Analytical questions

#### (a) Why are RFQ/reverse marketplaces rarer in consumer goods than listing classifieds?

1. **Lowest-liquidity matching design.** A request→quote→select flow is a double-commit model; a16z's glossary says these "tend to have the lowest liquidity, since effort is required from both sides" [S50]; practitioners report VCs and marketplaces moving away from it because of low fill rates [S51][S52].
2. **Uncertain fulfilment.** A listing either exists or does not, and the buyer learns that instantly. A request may never be answered. Zaarly's founder named this "certainty" problem as the reason for killing requests [S13].
3. **Supplier quote fatigue and low win rates.** Each response is custom work with a low probability of winning. Evidence: Thumbtack pros paying for quotes with few jobs [S12]; TaskRabbit contractors unhappy and underpricing themselves [S9]; falling bids before TaskRabbit's pivot [S6].
4. **Spam / adverse selection of responders.** When responding is free, the least busy and least relevant suppliers respond most (eBay Want It Now users bombarded with irrelevant offers [S18]). When responding is paid, good suppliers drop out and complaints mount [S12][S30].
5. **Friction and delay vs instant alternatives.** Priceline's bidding was "cumbersome" on mobile and was replaced by instant opaque deals [S2][S5]; Thumbtack and TaskRabbit both moved to instant results [S7][S11].
6. **No browse/SEO flywheel.** Listings are indexable inventory that attracts the next buyer for free; requests are ephemeral and attract nobody. (Analyst reasoning; consistent with request boards surviving only as features of listing sites [S18][S33][S54]. Thinker citation NOT RETRIEVED.)
7. **Leakage.** In goods, the request reveals the buyer's identity and need; once a supplier is introduced, the sale completes off-platform. eBay users speculated this was why Want It Now ended [S18] (UNVERIFIED). Carwow's retreat from per-sale to per-enquiry billing is consistent with the difficulty of charging on outcomes it cannot fully observe [S25].
8. **Commodity goods have a posted price.** For anything with a catalogue price, search beats asking; reverse models add value only where price or availability is opaque (see (b)).

Thinkers the brief asked for whose texts I could **not** retrieve (so no claims are attributed to them here): a16z "What's Next for Marketplace Startups", Andrew Chen, NFX, Sangeet Choudary, Josh Breinlinger, Casey Winters, and the academic NYOP/reverse-auction literature (e.g., Hann & Terwiesch 2003 on frictional costs in NYOP; Jap 2003/2007 on reverse auctions and supplier relationships — titles recalled [BG], not checked).

#### (b) Under what conditions does demand-first work?

Synthesising the survivors (LendingTree, IndiaMART, Alibaba RFQ, Bark, Thumbtack, Angi, Airtasker, uShip, UpNest/HomeLight, Carwow, Mrsool):

| Condition | Present in survivors | Present in Muwakkil? |
|---|---|---|
| Need cannot be served from a catalogue (heterogeneous/custom) | Services, freight, loans priced per applicant, custom B2B | Partly: rare parts, specific plates, off-market property — yes; mainstream used cars — no (Haraj/Syarah-type listings exist) |
| Suppliers are businesses with high CAC and idle capacity who already buy leads | Lenders, dealers, agents, tradespeople, carriers, exporters | Unclear: informal brokers (سماسرة/دلالين) may have no marketing budget |
| Supplier pays (lead/subscription), buyer free | All except Airtasker/uShip/Mrsool (escrowed commission) | No — buyer funds reward; platform takes 10% on success |
| Quote can be automated or is cheap to produce | LendingTree, Thumbtack Instant Match, Carwow | No — each broker must physically search |
| Fulfilment and payment through platform, or contract-enforced referral | Airtasker, uShip, Mrsool; UpNest/HomeLight via brokerage agreements | Only the reward could be escrowed; the purchase is off-platform |
| High ticket and/or high frequency so that revenue per request is meaningful | Mortgage, home sale, B2B order; or Mrsool's frequency | High ticket but low frequency, and the rake is on the reward, not the ticket |
| Large capital or a pre-existing liquid marketplace to bootstrap response rates | Thumbtack, Angi, Alibaba, IndiaMART | No (solo founder, ~8 h/week) |

#### (c) Which monetisation survived?

| Model | Examples | Documented level | Notes |
|---|---|---|---|
| **Pay-per-lead (supplier pays, win or lose)** | Thumbtack, Angi, Bark, Carwow (post-2020), LendingTree | Bark ≈£7–40/lead ×~5 pros [S28]; Thumbtack anecdotes US$120–165/lead in some categories [S34]; Angi ≈US$1.03bn revenue 2025 [S31]; LendingTree ≈US$1.12bn 2025 [S37] | Dominant among scaled winners; generates supplier complaints and FTC exposure [S12][S30] |
| **Supplier subscription** | IndiaMART, Alibaba RFQ (via membership) | IndiaMART ≈217k paying suppliers, ≈INR 1,388 cr revenue; ARPU ≈INR 65.6k (unconfirmed) [S42] | Needs field sales force [BG] |
| **Referral % of professional's commission** | UpNest, HomeLight | 25–33% of agent commission [S41] | Requires contract + closing process |
| **Escrowed transaction commission** | Airtasker, uShip, Shiply, Mrsool, Grabr | Airtasker 21.6% [S32]; uShip ≈15–17% (+ shipper fee) [S46]; Grabr 7% historic [S49]; Mrsool ≈20% of delivery fee (UNVERIFIED) [S45] | Only where the *service itself* is paid through the platform |
| **Spread / managed / full-stack** | Priceline NYOP, Urban Company | Not quantified here | Priceline retired it; Urban Company chose it over lead-gen [S35] |
| **Consumer-paid flat finder fee** | Independent car brokers | ≈US$200–1,000 [S38] | Exists as a profession, not as a scaled marketplace |
| **Success fee as a % of a consumer-posted reward** | — | **No scaled example found** | Muwakkil's current model |

Gurley's rake framework [S21][S57] supports keeping the *percentage* low; it does not address the case where the base (a SAR 800 reward) is itself small and infrequent.

#### (d) Documented conversion / liquidity metrics

| Metric | Value | Company / date | Label | Source |
|---|---|---|---|---|
| Quotes sent after auto-quoting introduced | "more than tripled" | Thumbtack, May 2018 | REPORTED (company) | [S11] |
| Customer contact rate change | +60% | Thumbtack, May 2018 | REPORTED (company) | [S11] |
| Completed tasks vs bidding model | "doubled" in test | TaskRabbit 2014 | UNVERIFIED (secondary, unsourced) | [S9] |
| Booked tasks / average price / monetisation | 835,647 / A$250 / 21.6% | Airtasker FY25 | REPORTED (official) | [S32] |
| Pros per lead | ≈5 | Bark | ESTIMATE (third party) | [S28] |
| Max quotes per RFQ | 10 | Alibaba | UNVERIFIED | [S54] |
| New RFQs per day | 20,000+ | Alibaba | REPORTED (company marketing) | [S54] |
| Unique business enquiries | 27m in Q4 FY25 | IndiaMART | REPORTED | [S42] |
| Network leads change after buyer-choice | −74% (FY), network revenue −79% (Q4) | Angi 2025 | REPORTED (official + summary) | [S31] |
| Demand elasticity of matching | match probability falls "only slightly" when demand doubles | TaskRabbit (academic) | REPORTED (abstract) | [S55] |
| Best predictor of satisfaction | Hire Rate ↔ NPS | Thumbtack | REPORTED | [S53] |
| **% of requests receiving ≥1 quote; quotes per request; request→hire rate; pro win rate** | **NOT FOUND for any company** | — | — | — |

The absence of public fill-rate figures is itself informative: companies with good fill rates advertise them. Muwakkil will have to generate these numbers itself (see Gaps).

#### (e) Base rate and recurring failure pattern

Tally (ESTIMATE; sample = ventures/features whose outcome I could establish in this session; not random):

| Outcome | Count | Names |
|---|---|---|
| Company dead | 3 | Zaarly (2021), CarWoo (2014), Airfrov (2021) |
| Request/bid feature retired by a surviving company | 3 | Priceline NYOP, eBay Want It Now, Fiverr Buyer Requests |
| Survived by abandoning/diluting request-bid mechanics | 5 | TaskRabbit, Thumbtack, Urban Company, Angi (homeowner choice), Carwow (per-sale → per-enquiry) |
| Sold at distressed value | 1 | TrueCar (≈US$227m) |
| Continuing with request-first core | 12 | LendingTree, IndiaMART, Alibaba RFQ, Bark, Airtasker, uShip, Shiply, UpNest, HomeLight, Mrsool, Grabr (small), Greentoe (small) |

So **12 of 24 (50%)** ended or materially retreated from the mechanism; of the 12 that continue, 10 are B2B/professional-supplier lead models or escrowed local-service/logistics models, and the 2 closest to "consumer goods bounty" (Grabr, Greentoe) show no evidence of scale. Survivorship bias means the real failure rate among all attempts is higher.

**Recurring failure pattern:** (1) launch horizontal "request anything" → (2) early buzz and request volume → (3) a large share of requests get no or poor responses, or suppliers tire of low win rates → (4) trust in the promise erodes on both sides, repeat usage falls → (5) company narrows to categories where supply can be guaranteed and replaces bidding with curated/instant supply (Zaarly, TaskRabbit, Thumbtack, Urban Company) or dies (CarWoo, Zaarly eventually). Sharetribe's review of Zaarly files it under "the focus is too broad" [S15].

---

## Disconfirming / negative evidence (against Muwakkil's current model)

1. **Horizontal "request anything" is the specific variant with the worst record** (Zaarly; early TaskRabbit; eBay Want It Now) [S13][S6][S18]. Muwakkil's multi-category scope (cars, parts, property, plates, electronics, jewellery) repeats it.
2. **No scaled marketplace found monetises by taking a cut of a consumer-posted finder's reward.** The winners charge suppliers [S31][S37][S42] or take 15–22% of an escrowed service price [S32][S46].
3. **SAR 80 per completed deal is below a single lead price on mature lead-gen platforms** [S28][S34], and it is earned only on success.
4. **Well-capitalised car reverse marketplaces struggled:** CarWoo died; TrueCar sold for ≈US$227m after losses; Carwow still loss-making at >£100m revenue [S39][S36][S23].
5. **Mature operators moved away from success-based supplier fees** (Carwow, 2020) and from multi-supplier bidding (Thumbtack, TaskRabbit, Angi, Priceline) [S25][S11][S7][S31][S5].
6. **Request boards attract low-quality responses when free and resentment when paid** [S18][S12][S30].
7. **The operating intensity of the survivors is far beyond a solo, 8-hour-a-week founder:** the fixes that worked were curated supply (Zaarly), supply guarantees and training (Urban Company), or large product/engineering investment in instant matching (Thumbtack) [S13][S35][S11].
8. **Counter-evidence in Muwakkil's favour (to be fair):** consumers do pay US$200–1,000 to car brokers [S38]; Saudis do use request-and-bid UX daily on Mrsool [S44]; open bidding does work on Airtasker/uShip where supply has idle capacity [S32][S46]; real-estate agent-competition platforms have persisted for a decade [S41]. None of these, however, validates the specific combination of *multi-category goods + consumer-funded reward + 10% success rake + off-platform purchase*.

---

## Gaps

**Tool limits.** No source page was read in full (network allow-list blocked page fetching); the shared search budget was exhausted after ≈32 queries. To fix: allow page fetching for techcrunch.com, medium.com, abovethecrowd.com, a16z.com, lennysnewsletter.com, sec.gov, find-and-update.company-information.service.gov.uk, announcements.asx.com.au, investor.indiamart.com; and re-run with more search budget.

**NOT RESEARCHED (named in brief, no search possible):** Netotiate, Ubokia, PriceWaiter, Shpock, Craigslist/Facebook wanted-ISO behaviour; Upwork, StarOfService, ProntoPro; CarsDirect, Autobytel/AutoWeb, CarBargains, CarEdge, Honk, Carvoy, DriveK, UK car brokers; Redfin, NoBroker, Magicbricks, MENA property request apps; Bistip, PiggyBee, Backpack, Superbuy/Taobao agents; TradeIndia, ThomasNet, Amazon Business RFQ; non-Mrsool MENA reverse marketplaces (Egypt, UAE, Jordan, KSA).

**NOT FOUND despite searching:** any public figure for % of requests receiving a quote, quotes per request, request→hire conversion or pro win rate (Thumbtack, Bark, Airtasker, Alibaba, eBay WIN); eBay's official reason for ending Want It Now; Fiverr's official reason for ending Buyer Requests; Greentoe's retailer fee; Carwow's current per-enquiry price; TrueCar's per-unit dealer fee; LendingTree's revenue per lead; Mrsool's official commission, order volume, revenue; Bark.com's audited turnover (aggregators conflict: ≈£54m vs ≈£85m for 2024).

**Thinker literature not retrieved** (only a16z's glossary [S50] and a Lenny Rachitsky post [S53] were seen): Gurley's essay text beyond its thesis; a16z "What's Next for Marketplace Startups"; Andrew Chen; NFX; Sangeet Choudary; Josh Breinlinger; Casey Winters; academic NYOP/reverse-auction papers. The final report should not attribute specific arguments to these authors on the strength of this file.

**Needs primary research (cannot be answered from desk research):**
- Fill rate: of N real requests posted in Riyadh in one category, what % get ≥1 credible broker response within 24 h, and what % complete?
- Will brokers pay per lead (and how much), versus accept a success-fee deduction?
- Will buyers escrow a SAR 800 reward up-front, and do they complete on-platform once introduced to the broker?
- Do Saudi brokers already serve this need through WhatsApp/X/Haraj "مطلوب" posts at zero platform fee?

---

## Summary table — lessons for a Saudi request-driven brokerage marketplace

| Company | Model | Monetisation | Outcome | Lesson for Muwakkil |
|---|---|---|---|---|
| Priceline NYOP | Consumer names price for opaque travel | Spread | Retired 2016–2020 | Bidding only works on perishable surplus; consumers prefer instant certain offers |
| Zaarly | Horizontal "request anything", local | Transaction fee | Requests killed 2013; company closed 2021 | Horizontal requests fail on *certainty of fulfilment*; guarantee supply in a narrow category first |
| eBay Want It Now | Wanted board on a giant marketplace | None direct | Removed c.2010 | Even with eBay's liquidity, wanted posts drew spam; treat as a feature, not a business |
| Greentoe | Name-your-price for new goods to authorised retailers | Undisclosed | Alive, small | Goods NYOP can persist as a niche; no evidence of scale |
| TaskRabbit | Task posting + bidding | Commission | Dropped bidding 2014; acquired | Both sides disliked bidding; fixed-price instant booking doubled completion (unverified) |
| Thumbtack | Request → paid quotes | Pay-per-quote → pay-per-lead | Thriving after redesign | Charging suppliers to respond backfires; automate the first response; optimise "hire rate" |
| Angi/HomeAdvisor | Request → leads sold to several pros | Pay-per-lead + subscription | ≈US$1bn, shrinking; FTC order | Lead-selling scales but breeds supplier distrust and regulatory risk; trend is buyer-chooses |
| Bark | Request → pros buy credits to unlock | Pay-per-lead credits | Operating, profitable (aggregator data) | A lean lead-gen model can be profitable — but it bills brokers win or lose |
| Airtasker | Task + open offers, escrow | ≈21.6% of GMV | Listed, growing | Open bidding works when payment is in-app and take rate is ~20%; took a decade |
| Fiverr Buyer Requests | Public request board | n/a (feature) | Replaced by algorithmic/AI matching | Route requests to a few matched suppliers; do not broadcast |
| Urban Company | Lead-gen → full-stack | Was lead fees; now commission on managed service | IPO'd | In low-trust markets lead-gen under-delivers; control of fulfilment won |
| Carwow | Buyer configures; dealers offer | Per-sale → per-enquiry (2020) | £104m revenue, still loss-making | Even the category leader moved off success fees; supply = franchised dealers with budgets |
| TrueCar | Dealers pre-commit prices | Dealer fees | Losses; sold ≈US$227m (2026) | "Dealers compete for you" has not produced durable profits |
| CarWoo | Dealer reverse auction | n/f | Dead 2014 | Pure reverse auction for cars could not fund itself |
| Car brokers (US/AU) | Human buyer's agent | Consumer flat fee ≈US$200–1,000 | Persistent cottage industry | Real WTP exists for a *trusted agent*; start as a concierge service, not a bounty board |
| UpNest / HomeLight | Agents compete / are matched | 25–33% of agent commission | Operating | Works only with big commissions and enforceable referral contracts |
| LendingTree | One form, many lender offers | Lender-paid match fees | ≈US$1.1bn revenue | Canonical success: standardised request, automated quotes, supplier pays |
| uShip / Shiply | Freight reverse auction, escrow | ≈15–17% match fee (uShip) | Operating | Works where suppliers have idle capacity and payment is on-platform |
| Grabr / Airfrov | Bounty for traveller-sourced goods | 7% historic fee; reward 10–20% | Grabr small; Airfrov dead | Closest bounty analogue; stays niche |
| IndiaMART | Buyer enquiries sold to suppliers | Supplier subscription | ≈INR 1,388 cr revenue, profitable | Request-first thrives in B2B with subscription and a sales force |
| Alibaba RFQ | RFQ board atop listings | Supplier membership | Feature of a giant | Request board works best layered on existing listing liquidity |
| Mrsool | Free-text order, couriers bid on delivery | Commission on delivery/merchant | Majority acquired 2025; IPO talk | Saudis accept request-and-bid UX — for fast, cheap, frequent errands |

---

## Sources

All rows: **Read = snippet** (search-engine result summary; full page not opened).

| ID | Claim supported | Title | Publisher | URL | Published | Read | Type | Confidence |
|---|---|---|---|---|---|---|---|---|
| S1 | NYOP flights ended 1 Sep 2016; reasons | Priceline Kills Name Your Own Price for Flights | Skift | https://skift.com/2016/09/02/priceline-kills-name-your-own-price-for-flights | 2016-09-02 | snippet | press | Medium |
| S2 | NYOP decline; cumbersome on mobile; hotels not yet sunset | The Death of Priceline's Name Your Own Price Is Likely Drawing Near | Skift | https://skift.com/2018/03/26/the-death-of-priceline-coms-name-your-own-price-is-likely-drawing-near/ | 2018-03-26 | snippet | press | Medium |
| S3 | NYOP "game over" context | Name Your Own Price: Game over for former game changer | Travel Weekly | https://www.travelweekly.com/Travel-News/Travel-Technology/Name-Your-Own-Price-Game-over-for-former-game-changer | not captured | snippet | press | Medium-Low |
| S4 | NYOP end dates incl. hotels 2020 | Priceline.com | Wikipedia | https://en.wikipedia.org/wiki/Priceline.com | undated | snippet | encyclopedia | Low-Medium |
| S5 | NYOP car rentals ended; Express Deals | Priceline ends Name Your Own Price car rentals | Frommer's | https://www.frommers.com/blogs/passportable/blog_posts/priceline-ends-name-your-own-price-car-rentals | 2018 (approx.) | snippet | press | Medium |
| S6 | TaskRabbit change announced after drop in bids/completed tasks | Following A Drop In Completed Jobs, Errands Marketplace TaskRabbit Shakes Up Its Business Model | TechCrunch | https://techcrunch.com/2014/06/17/following-a-drop-in-completed-jobs-errands-marketplace-taskrabbit-shakes-up-its-business-model | 2014-06-17 | snippet | press | Medium |
| S7 | Bidding killed; instant booking in four categories; 10 Jul 2014 | TaskRabbit pivots, launches on-demand service… | VentureBeat | https://venturebeat.com/business/taskrabbit-pivots-launches-on-demand-service-for-cleaning-handiwork-moving-errands | 2014-07 | snippet | press | Medium |
| S8 | Busque quotes on backlash; "wish we had done this sooner" | Through The Fire: What TaskRabbit Learned From Its Big Backlash | TechCrunch | https://techcrunch.com/2015/01/21/through-the-fire-what-taskrabbit-learned-from-its-big-backlash/amp/ | 2015-01-21 | snippet | press | Medium |
| S9 | Both sides unhappy with bidding; underselling; "completed tasks doubled" | TaskRabbit Moves Toward a Less Exploitative Model of On-Demand Labor | Recruiter.com | https://www.recruiter.com/recruiting/taskrabbit-moves-toward-a-less-exploitative-model-of-on-demand-labor | undated | snippet | press (secondary) | Low-Medium |
| S10 | Old Thumbtack: pros paid to quote; wrong place for friction | Thumbtack's Product Strategy | Thumbtack Design (Medium) | https://medium.com/thumbtack-design/thumbtacks-product-strategy-d0cdb5d81c03 | not captured | snippet | company | Medium |
| S11 | Instant Match (Sep 2017), Instant Results (May 2018); 3× quotes, +60% contact | Thumbtack Transforms How Customers Shop for Local Services With Instant Results | Business Wire (Thumbtack) | https://www.businesswire.com/news/home/20180501005566/en/Thumbtack-Transforms-Customers-Shop-Local-Services-Instant | 2018-05-01 | snippet | company | Medium |
| S12 | Pro complaints about paying for quotes; Instant Match late 2017 | Meet Thumbtack: Your Local Handyperson Reimagined | HBS Digital Initiative (student case) | https://d3.harvard.edu/platform-digit/submission/meet-thumbtack-your-local-handyperson-reimagined/ | undated (c.2018) | snippet | academic (student) | Low-Medium |
| S13 | Zaarly shuts request marketplace; "certainty" reason | Zaarly Shutters Its Reverse Craigslist Marketplace, Goes All In On Virtual Storefronts As Co-Founder Exits | TechCrunch | https://techcrunch.com/2013/03/09/zaarly-shutters-its-reverse-craigslist-marketplace-goes-all-in-on-virtual-storefronts-as-co-founder-exits/amp/ | 2013-03-09 | snippet | press | Medium |
| S14 | Zaarly ceases operations | Zaarly to cease operations Friday 'after 10 years of grinding' as a top KC startup | Startland News | https://startlandnews.com/2021/04/zaarly/ | 2021-04 | snippet | press | Medium |
| S15 | Zaarly >US$1m/month at peak; pivots; "focus too broad" | Three reasons why marketplaces fail (and how not to) | Sharetribe Academy | https://www.sharetribe.com/academy/3-reasons-why-peer-to-peer-marketplaces-fail-and-how-not-to/ | undated | snippet | industry blog | Low-Medium |
| S16 | Zaarly phases out buyer-centric marketplace | Zaarly phases out buyer-centric marketplace to focus on sellers | VentureBeat | https://venturebeat.com/business/zaarly-phases-out-buyer-centric-marketplace-to-focus-on-sellers | 2013-03 | snippet | press | Medium |
| S17 | (Title only; content not seen) scepticism about 10% marketplace fees | If You Think 10% Is A Good Transaction Fee For Your Marketplace, Then It Will Struggle | TechCrunch | https://techcrunch.com/2013/03/16/marketplaces-businesses-are-tough-to-build/ | 2013-03-16 | title only | press | Low |
| S18 | Want It Now discontinued c.2010; spam; no official reason | "Want It Now" still on ebay? / Why won't eBay bring back Want It Now? | eBay Community | https://community.ebay.com/t5/Buying/quot-Want-It-Now-quot-still-on-ebay/td-p/32816501 ; https://community.ebay.com/t5/eBay-Chat/Why-won-t-eBay-bring-back-Want-It-Now/td-p/2779257 | various | snippet | forum | Low |
| S19 | How Want It Now worked | Bring Back eBay Want it Now | Change.org | https://www.change.org/p/ebay-bring-back-ebay-want-it-now | undated | snippet | forum/petition | Low |
| S20 | Want It Now still live in UK Sept 2008 | Does Ebay still have the "wanted" section?? | Mumsnet | https://www.mumsnet.com/talk/ebay/616916-does-ebay-still-have-the-wanted-section | 2008-09 | snippet | forum | Low |
| S21 | "Most dangerous strategy is to price too high"; rake table | A Rake Too Far: Optimal Platform Pricing Strategy | Above the Crowd (Bill Gurley) | https://abovethecrowd.com/2013/04/18/a-rake-too-far-optimal-platformpricing-strategy/ | 2013-04-18 | snippet | investor essay | Medium |
| S22 | Carwow 2024 revenue £85.1m (2023 £54.8m) | Carwow accelerates momentum with record growth | Carwow | https://www.carwow.co.uk/news/9683/carwow-revenue-up-55-percent-2024 | 2025 | snippet | company | Medium |
| S23 | Carwow 2025 revenue £104.2m; adj. EBITDA loss £7.6m | Carwow revenue passes £100m but investment leaves £7.6m EBITDA loss | AM Online | https://www.am-online.com/news/carwow-revenue-passes-100m-but-investment-leaves-76m-ebitda-loss | 2026 | snippet | trade press | Medium |
| S24 | Carwow pre-tax loss £16.5m (2023) → £20m (2024); revenue mix | Carwow losses top £20m after a year of investment in new brands | Car Dealer Magazine | https://cardealermagazine.co.uk/carwow-losses-top-20m-after-a-year-of-investment-in-new-brands/318874 | 2025 | snippet | trade press | Medium |
| S25 | Carwow dropped cost-per-sale for cost-per-enquiry (2020) | Carwow: a 'race to quality' not 'to the bottom' | Carwow Partners | https://www.carwow.co.uk/partners/insights/blog/carwow-ditches-cost-per-sale-model-in-2020 | undated | snippet | company | Medium |
| S26 | Older Carwow per-sale dealer fee; £250–500 (low reliability) | Carwow (profile) / Selling your car to Carwow / How Does Carwow Company Work? | ONE (Spain) / Lovemoney / businessmodelcanvastemplate | https://startups.one.gob.es/companies/carwow ; https://www.lovemoney.com/guides/amp/113934/selling-used-car-online-carwow-review-costs-how-to-list-buy-my-car ; https://businessmodelcanvastemplate.com/blogs/how-it-works/carwow-how-it-works | undated | snippet | mixed | Low |
| S27 | Greentoe flow; alive; acquired DiscountBandit | Greentoe / An E-Commerce Site Where You Can Haggle Down The Price | Greentoe; TechCrunch; CB Insights | https://www.greentoe.com/discountbandit ; https://techcrunch.com/2014/07/04/an-ecommerce-site-where-you-can-negotiate-the-price-you-want-to-pay ; https://www.cbinsights.com/company/greentoe | 2014-07-04; undated | snippet | company/press | Low-Medium |
| S28 | Bark credit price, lead cost, ~5 pros/lead, expiry | Bark cost UK | Whito (trades advice site) | https://whito.co.uk/trades/tools/bark-cost-uk/ | 2025–26 | snippet | third-party blog | Low-Medium |
| S29 | Bark.com Global Ltd turnover/profit (conflicting) | Bark.com Global Limited — company profiles | Pomanda; Endole; Creditsafe; checkthat.ai | https://pomanda.com/company/10614196/bark.com-global-limited ; https://open.endole.co.uk/insight/company/10614196-bark-com-global-limited | undated | snippet | data aggregators | Low-Medium |
| S30 | FTC HomeAdvisor order, up to US$7.2m; allegations | FTC Order Requires HomeAdvisor to Pay Up to $7.2 Million… | US Federal Trade Commission | https://ftc.gov/news-events/news/press-releases/2023/01/ftc-order-requires-homeadvisor-pay-72-million-stop-deceptively-marketing-its-leads-home-improvement | 2023-01 | snippet | official | High |
| S31 | Angi 2025 revenue, homeowner choice, network −79%, SRs, leads | Angi Q4 2025 results / earnings summaries | Angi Investor Relations; Panabee | https://ir.angi.com/node/13006/html ; https://www.panabee.com/news/angi-earnings-2025-annual | 2026-02 | snippet | official / secondary | Medium-High |
| S32 | Airtasker FY25/FY26 GMV, tasks, price, monetisation rate, revenue | Airtasker FY25 and FY26 results announcements | ASX (Airtasker Ltd) | https://announcements.asx.com.au/asxpdf/20250828/pdf/06nhm909bp30th.pdf ; https://announcements.asx.com.au/asxpdf/20260826/pdf/0737x7bxp1zwtl.pdf | 2025-08-28; 2026-08-26 | snippet | official | Medium-High |
| S33 | Buyer Requests → Briefs → AI matcher | Personalized offers (Briefs) for freelancers; community threads | Fiverr Help Center / Fiverr Community | https://help.fiverr.com/hc/en-us/articles/4415608857745 ; https://community.fiverr.com/forums/topic/324729-fiverr-brief-system-explanation | undated | snippet | company / forum | Medium-Low |
| S34 | Thumbtack revenue >US$300m 2023; lead-price anecdotes | Thumbtack stability & growth FAQ; How leads are priced; Trustpilot reviews | Built In; Thumbtack Community; Trustpilot; Housecall Pro | https://builtin.com/company/thumbtack/faq/stability-growth ; https://community.thumbtack.com/discussion/2397/how-leads-are-priced ; https://www.housecallpro.com/resources/what-is-thumbtack-how-it-works/ | undated | snippet | secondary / forum | Low-Medium |
| S35 | Urban Company dropped lead-gen (50% of revenue) in 2017; reasons | Day Zero, Eleven Years Later: Reflecting On Urban Company's Journey to IPO; [Product Roadmap] UrbanClap to Urban Company; Levelling up on consumer satisfaction | Elevation Capital; YourStory; Free Press Journal | https://elevationcapital.com/perspectives/urban-company-ipo-day-zero-eleven-years-later-reflecting-on-journey ; https://yourstory.com/2021/03/product-roadmap-urban-company-home-services-startup-survived-test-time ; https://www.freepressjournal.in/brandsutra/levelling-up-on-consumer-satisfaction-urban-company | 2025; 2021-03; undated | snippet | investor / press | Medium |
| S36 | TrueCar take-private ≈US$227m; closed 21 Jan 2026; 2024 net loss US$31m | TrueCar to Be Acquired…; Fair Holdings-led group completes acquisition…; TrueCar reboot | TrueCar; Auto Remarketing; Dealership Guy | https://www.truecar.com/public-relations/press-releases/2025-10-15-TrueCar-to-Be-Acquired-by-Founder-Led-Strategic-and-Financial-Investor-Group-in-All-Cash-Go-Private-Transaction/ ; https://www.autoremarketing.com/ar/technology/fair-holdings-led-group-completes-acquisition-of-truecar-which-is-now-private/ ; https://news.dealershipguy.com/p/truecar-reboot-founder-scott-painter-returns-with-227-million-private-buyout-2025-10-16 | 2025-10-15; 2026-01; 2025-10-16 | snippet | company / trade press | Medium-High |
| S37 | LendingTree Q4 2025 revenue and segments; model; 2026 guidance | LendingTree Reports Fourth Quarter 2025 Results; LendingTree earnings hint at the future… | LendingTree (via Nasdaq); eMarketer | https://www.nasdaq.com/press-release/lendingtree-reports-fourth-quarter-2025-results-2026-03-02 ; https://www.emarketer.com/content/lendingtree-earnings-shopping-financial-products | 2026-03-02 | snippet | official / press | Medium-High |
| S38 | Car broker fee ranges US/AU | Car Brokers; Car brokers Australia: who are they and their fees; Car Broker Cost | CarsDirect; Finder (AU); CQ Car Brokers; COG CarSelect | https://www.carsdirect.com/car-buying/car-brokers ; https://www.finder.com.au/car-loans/car-brokers ; https://cqcarbrokers.com.au/blog/how-much-does-a-car-broker-cost/ ; https://cogcarselect.com.au/how-much-does-a-car-buying-service-cost-australia/ | c.2013; undated; 2026 | snippet | press / company | Low-Medium |
| S39 | CarWoo reverse auction; closed Jan 2014; reasons | CarWoo; CarWoo Runs Out of Investment Cash, Shuts Down; US-based car buying service CarWoo! closes down | Wikipedia; CarBuyingTips; VCPost | https://en.wikipedia.org/wiki/CarWoo ; https://www.carbuyingtips.com/articles/blog/carwoo-runs-out-of-investment-cash.htm ; https://www.vcpost.com/articles/21003/20140121/based-car-buying-service-carwoo-closes-down.htm | 2014-01-21 | snippet | press / encyclopedia | Medium |
| S40 | Anecdote: no true reverse-auction car services remain | What are some online reverse auction car-buying services…; The tragedy of TrueCar (discussion) | Quora; Hacker News | https://www.quora.com/What-are-some-online-reverse-auction-car-buying-services-where-dealers-compete-for-your-business ; https://news.ycombinator.com/item?id=7467283 | undated; 2014 | snippet | forum | Low |
| S41 | UpNest 30%; HomeLight 25–33%; norm 25–35% | What's the UpNest Referral Fee?; How much does HomeLight cost?; UpNest review | Clever; HomeLight Help Center; Bankrate; RealTrends | https://listwithclever.com/real-estate-blog/whats-the-upnest-referral-fee-5-things-to-know/ ; https://help.homelight.com/hc/en-us/articles/360002947414-what-does-homelight-cost- ; https://bankrate.com/real-estate/upnest-review | undated; 2022 (RealTrends) | snippet | company / competitor / press | Medium |
| S42 | IndiaMART FY25 revenue, paying suppliers, enquiries, ARPU | IndiaMART closes the year with strong Q4 FY25 results; IndiaMART Closes FY25 With a Net Profit of INR 181 Crore; IndiaMART FY25 (blog) | IndiaMART; Entrepreneur India; Substack blog | https://corporate.indiamart.com/2025/04/29/indiamart-intermesh-limited-closes-the-year-with-strong-q4fy25-results-with-13-revenue-growth/ ; https://www.entrepreneur.com/en-in/business-news/indiamart-closes-fy25-with-a-net-profit-of-inr-181-crore/490851 ; https://mydomicile.substack.com/p/indiamart-fy25-the-cash-machine-built | 2025-04-29 | snippet | company / press / blog | Medium |
| S43 | NOMW Capital majority stake in Mrsool; IPO intent; US$200m (unverified) | MRSOOL eyes IPO after NOMW Capital majority acquisition; Mrsool company profile | Wamda; PitchBook; Caplight | https://www.wamda.com/2025/04/mrsool-eyes-ipo-nomw-capital-majority-acquisition ; https://pitchbook.com/profiles/company/229331-26 ; https://www.caplight.com/company/mrsool | 2025-04 | snippet | press / data vendor | Medium (deal) / Low (value) |
| S44 | Mrsool couriers bid; shoppers bargain | Delivery app outdoes Uber by letting Saudis bargain on the go | NZ Herald (syndicated) | https://nzherald.co.nz/business/delivery-app-outdoes-uber-by-letting-saudis-bargain-on-the-go/LGSMT2HEJDN5ITRJAPXDSNBVFU | not captured | snippet | press | Medium |
| S45 | Mrsool commission figures (conflicting) | Mrsool Saudi delivery rates; ما هو تطبيق مرسول؟; Mrsool Commission in Saudi Arabia (2026) | projectsegy; wdeftksa; menuthere | https://projectsegy.com/mrsool-saudi-delivery-rates/ ; https://wdeftksa.com/sa/guides/delivery-mrsool ; https://menuthere.com/en/delivery-app-commission/mrsool-saudi-arabia | undated; 2026 | snippet | third-party guides | Low |
| S46 | uShip match fee ≈15–17%, tiers; shipper fee; instant rates | How to make more money on uShip (fees & promotions); uShip review; From 'Shipping Wars' to LTL | uShip; FreightWaves; moveBuddha; CCJ | https://www.uship.com/learn/carriers/fees-promotions/ ; https://www.freightwaves.com/checkpoint/uship-review/ ; https://www.freightwaves.com/news/from-shipping-wars-to-ltl ; https://movebuddha.com/blog/uship-review | undated; 2026 | snippet | company / press | Medium |
| S47 | Shiply reverse auction; fee to both sides | Shiply | Wikipedia | https://en.wikipedia.org/wiki/Shiply | undated | snippet | encyclopedia | Low-Medium |
| S48 | Airfrov shut 1 Apr 2021; reason | Airfrov website & apps to shut down for good on Apr. 1, 2021 | Mothership.sg; Goody Feed | https://mothership.sg/2021/03/airfrov-close/ ; https://goodyfeed.com/airfrov-shut-down/ | 2021-03 | snippet | press | Medium |
| S49 | Grabr 7% fee (2016); reward 10–20%; US$3.5m funding | Grabr App Connects Travelers to Online Shoppers; Grabr Raises $3.5M…; Is the Grabr app free to use?; Apps Like Grabr (2026) | EcommerceBytes; WWD/Sourcing Journal; Grabr Help; Qrrier | https://www.ecommercebytes.com/2016/08/11/grabr-app-connects-travelers-online-shoppers/ ; https://wwd.com/sourcing-journal/industry-news/grabr-raises-funding-from-investors-1238707512/ ; https://help.grabr.io/hc/en-us/articles/115007957767-Is-the-Grabr-app-free-to-use ; https://qrrier.com/blog/apps-like-grabr | 2016-08-11; undated; 2026 | snippet | press / company / competitor | Low-Medium |
| S50 | Double-commit marketplaces have lowest liquidity | The Marketplace Glossary | Andreessen Horowitz (a16z) | https://a16z.com/the-marketplace-glossary/ | 2020-02-18 | snippet | investor essay | Medium |
| S51 | VCs/marketplaces walking away from double-commit; matching taxonomy | How to select the right matching workflow for your marketplace | The Mobile Spoon | https://www.mobilespoon.net/2020/05/how-to-select-marketplace-matching-workflow.html | 2020-05 | snippet | practitioner blog | Low-Medium |
| S52 | Three matching modes in B2B; labour marketplaces start double-commit | The B2B Marketplace Stack; Labor marketplace models | Point Nine; Everee | https://writing.pointnine.com/p/the-b2b-marketplace-stack ; https://www.everee.com/blog/labor-marketplace-models/ | undated; 2026-02-12 | snippet | investor / company blog | Low-Medium |
| S53 | Thumbtack "Hire Rate" ↔ NPS; supply-first | Lenny Rachitsky posts; How to Kickstart and Scale a Marketplace Business | X (Lenny Rachitsky); Lenny's Newsletter | https://x.com/lennysan/status/1204601308696563718 ; https://www.lennysnewsletter.com/p/how-to-kickstart-and-scale-a-marketplace-9ee | c.2019-12 | snippet | practitioner | Medium |
| S54 | Alibaba RFQ free for buyers; 20,000+/day; 10-quote cap (unverified) | What is RFQ / RFQ market pages; Alibaba RFQ guide | Alibaba.com Seller Central; Supplyia | https://seller.alibaba.com/what-is-rfq ; https://seller.alibaba.com/rfq ; https://www.supplyia.com/alibaba-rfq/ | undated | snippet | company / third party | Low-Medium |
| S55 | TaskRabbit supply elasticity; match probability | Outsourcing Tasks Online: Matching Supply and Demand on Peer-to-Peer Internet Platforms (Cullen & Farronato) | Management Science 67(7):3985–4003 | https://pubsonline.informs.org/doi/epdf/10.1287/mnsc.2020.3730 | 2021-07 | snippet (abstract) | academic | Medium-High |
| S57 | Gurley table spans <2% (OpenTable) to 70% (Shutterstock) | How to set pricing in your marketplace | Sharetribe Academy | https://www.sharetribe.com/academy/how-to-set-pricing-in-your-marketplace/ | undated | snippet | industry blog | Medium-Low |

(There is no S56; numbering gap is intentional — a candidate source was dropped because its content was not seen.)
