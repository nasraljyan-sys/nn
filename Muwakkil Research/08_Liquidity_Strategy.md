# Muwakkil — Marketplace Liquidity Strategy (Riyadh first)

**Date:** 20 December 2026
**Status of the evidence:** every source was read at search-result level only; the research environment could not open pages. Numeric targets in this document are the analyst's proposals unless a source ID follows them. Source IDs such as [F-S13] refer to `11_Source_Database.xlsx`.

---

## 1. The short answer

A request marketplace is "liquid" when a customer who posts a request reliably gets several credible offers quickly, and a broker who answers requests reliably wins paid work. Muwakkil does not have that problem solved by having "more than 100 brokers" registered. One hundred brokers spread over seven categories and a whole country is thin everywhere.

The recommended operating model is the opposite of a broad launch:

1. **One city, one category, one sub-segment** — Riyadh, used cars, one price band.
2. **Ten to fifteen vetted brokers, recruited by hand**, not hundreds of sign-ups.
3. **The founder routes each request to three to five chosen brokers** instead of broadcasting it, and personally fulfils any request nobody answers.
4. **Run on WhatsApp and a spreadsheet** until 100–200 requests have been handled.
5. **Charge from the first week**, before the customer's phone number reaches a broker, because that is the last moment a fee can be enforced.
6. **Expand only after a measurable gate is passed** four weeks in a row.

The strategy is designed so that failure shows up within weeks and costs little.

---

## 2. Why liquidity is the hard part of this model

**Request-and-bid is the lowest-liquidity marketplace design.** In a "double-commit" marketplace the customer must post and wait, then suppliers must choose to respond, then the customer must choose again. Venture investors who study marketplaces describe this as the design with the lowest fill rate; marketplaces where the platform picks the match have the highest [F-S31][B-S50]. Airbnb moved away from double-commit to raise its fill rate [F-S31]. Thumbtack's chief executive described the request-for-quote model as a one-to-two-year detour and concluded that what customers needed was matchmaking [F-S15].

**The closest precedent failed on exactly this point.** Zaarly let anyone post any request with a price. It closed that product in 2013 and stated that the model could only work where supply was guaranteed or already plentiful [F-S27].

**Breadth divides the brokers you have.** Each category, and each sub-segment within it, needs its own depth. A broker who sources Toyota Camrys under SAR 60,000 cannot answer a request for a villa, a number plate or a gold set. Seven categories with 100 brokers means roughly 14 brokers per category before splitting by city and sub-segment — and most registered brokers are inactive in any marketplace. (The 100-broker figure is historical project information from the founder; its current accuracy has not been checked.)

**Frequency does not rescue it.** A household buys a car every several years. Expected paid deals per acquired customer over three years is close to one. Adding categories raises frequency per customer but splits liquidity further. The two fixes pull in opposite directions, and the evidence favours fixing liquidity first: all but one of 17 well-known marketplaces constrained themselves at launch [F-S13].

**Trust features make leakage worse, not better.** Research on a large freelance marketplace found that as trust between the two sides increased, more deals moved off the platform [F-S5]. A verified-broker badge tells the customer the broker is safe to deal with directly. Any trust feature therefore has to be paired with a fee collected up front.

---

## 3. Definitions and the numbers to manage

| Term | Meaning | How Muwakkil measures it |
|---|---|---|
| Fill rate | Share of requests that receive at least one credible offer | Requests with ≥1 offer within 24 hours ÷ requests posted |
| Depth | Whether the customer has a real choice | Requests with ≥3 offers within 24 hours ÷ requests posted. Thumbtack managed to this number [F-S15]. |
| Time to first offer | Speed of the first human response | Median minutes, in working hours |
| Conversion | Share of requests that end in a verified purchase | Verified deals ÷ requests |
| Collection (the leakage measure) | Share of completed deals on which Muwakkil was actually paid | Fees collected ÷ verified deals |
| Broker utilisation | Whether a broker earns enough to stay | Paid wins per active broker per month |
| Founder load | Whether one person can run it | Founder minutes per request |

No published thresholds exist for request marketplaces; the leading source on liquidity metrics explicitly declines to give any [F-S31]. The targets below are proposals to be corrected by the first month of real data.

---

## 4. The operating model

### 4.1 Constrain: one city, one category, one sub-segment

- **City:** Riyadh only. The Riyadh region holds about 27% of the Kingdom's population (8.6 million of 32.2 million at the 2022 Census) [E-S6][E-S10].
- **Category:** used cars. See `05_Sector_Opportunity_Ranking.xlsx` for why (large volume, no brokerage licence found, the founder can start now).
- **Sub-segment:** choose one and state it publicly, for example "Japanese and Korean saloons and SUVs, 2018–2023, SAR 40,000–90,000". The narrower the segment, the fewer brokers are needed for three offers.
- **Not now:** property (licence-gated), plates, jewellery, electronics, clothing, B2B. Requests in those categories should be declined politely and logged — the log is free demand data.

### 4.2 Seed supply first, by hand

About 80% of the marketplaces in the 17-company study started with supply, and direct sales was the most common first lever; the median company used two levers, not ten [F-S13].

- Recruit in person and by phone at the places Riyadh's used-car trade already gathers: showroom clusters, auction yards and existing broker WhatsApp groups. (Locations are for the founder to choose from local knowledge; the research did not map them.)
- Start from the existing broker list. Call every broker who has ever completed an operation through Muwakkil and ask three things: which segment they actually cover, how many cars they sourced last month, and whether they would pay a small fee to receive a verified buyer's number. Their answers are the first data point for the paid-unlock test.
- Vet before admitting: identity, commercial registration or freelance document if they have one, two reference deals, and agreement in writing (a WhatsApp message is enough for the pilot) to the response-time rule and the fee.

### 4.3 Size supply from the three-offers target, then cap it

Brokers needed ≈ 3 ÷ (probability that an invited broker responds).

| If an invited broker responds… | Active brokers needed in the sub-segment |
|---|---|
| 50% of the time | 6 |
| 30% of the time | 10 |
| 20% of the time | 15 |

Then check that brokers earn enough to stay. With 100 requests a month and 15% conversion there are 15 deals to share. Among 15 brokers that is one win each per month — too few. **Start with about 10 vetted brokers and add more only when requests outgrow them.** Winnings in bounty-style marketplaces concentrate in a small core of solvers anyway [F-S36]; plan for three or four brokers doing most of the work and treat them as partners.

### 4.4 Demand: small, targeted and paid for with evidence

The budget is SAR 3,000 and the model cannot afford paid installs: published agency figures put a Saudi app install at roughly USD 1.5–9 depending on the network [H-S6], while the current model earns about SAR 2.40 per posted request (see `07_Financial_Model_3yr.xlsx`). Demand therefore has to come from channels that cost time rather than money:

- A WhatsApp Business number and a one-page form, not an app install. WhatsApp reaches roughly 93–94% of Saudi internet users [G-S41][G-S42].
- Replies to people who are already asking: "مطلوب" (wanted) posts on Haraj, X and car groups. Haraj's own help pages describe buyer-request ads as rare [E-S33], so volume will be modest — which is itself a finding to record.
- The founder's own network and past customers, with a referral credit paid only after a completed deal.
- A small paid test (SAR 300–500) on one platform purely to measure cost per paid request — not to grow.

### 4.5 Match by hand; do not broadcast

Platform-picked matching gives the highest fill rate [F-S31]. For each request the founder picks three to five brokers who cover that exact segment and sends them an anonymised brief (car, year range, budget, district, deadline) without the customer's name or number. Brokers reply with a specific car, price, mileage and photos. The customer receives a short comparison, not a stream of calls.

### 4.6 Response-time rules

| Step | Target | Basis |
|---|---|---|
| Acknowledge the request | Within 5 minutes (automatic WhatsApp reply) | Proposal |
| First human offer | Within 1 working hour | Firms that responded within an hour were about seven times more likely to qualify a lead than those responding an hour later — a business-to-business study, so directional only [F-S28] |
| Three offers | Within 24 hours | Thumbtack's "three quotes" measure [F-S15] |
| No offer after 24 hours | Founder sources personally or tells the customer honestly and refunds | Zaarly's lesson on uncertain supply [F-S27] |

Brokers who miss the one-hour window twice in a month are moved to a reserve list.

### 4.7 Founder as broker of last resort

Manually fulfilling early orders is a standard cold-start tactic [F-S30]. It guarantees every customer an answer and gives the founder first-hand evidence of what a customer will pay and how long a deal takes. It also tests the pivot directly: if the founder can complete a managed purchase and keep the whole fee, the buying-agent model has its first real data.

### 4.8 Keep the phone number until someone has paid

The customer's number is the product. Once a broker has it, nothing obliges anyone to report the deal: payment and ownership transfer happen off-platform (bank transfer and Absher). The academic and practitioner literature is consistent that commissions charged after the introduction invite the two sides to bypass the platform [F-S5][F-S7][F-S8][F-S11]. Haraj, with dominant traffic, collects its 1% on honour and offers discounts to encourage payment [C-S1][F-S26].

So one of two things must happen before the number is released:

- **the customer has prepaid** the service fee (managed buying-agent arm), or
- **the broker has paid** a small unlock fee (lead-fee arm).

Do not hold the customer's reward for a third-party broker inside the app during the pilot: holding money owed to others is likely a regulated payment activity (see `09_Saudi_Regulatory_Assessment.md`).

### 4.9 Tools for the first 100–200 requests

| Need | Tool | Cost |
|---|---|---|
| Intake | WhatsApp Business number + short form | Free |
| Pipeline | One spreadsheet: request ID, timestamp, segment, brokers invited, offer times, outcome, fee paid, founder minutes | Free |
| Payment | Payment link from a licensed Saudi gateway (mada about 1%, cards about 2.75% + SAR 1 at one published rate card [H-S9]) or bank transfer with receipt | Per transaction |
| Trust | Mojaz history report and a paid inspection on every shortlisted car (customers already pay about SAR 69–119 and SAR 99–599 for these [A-S9–S12][A-S17–S20]) | Passed through to the customer or included in the fee |

No new application features are needed for any of this, and none should be built until the gate in section 6 is passed.

---

## 5. Weekly dashboard

Record every Friday:

1. Requests received (in segment / out of segment).
2. Share of in-segment requests that paid before matching.
3. Share with ≥1 offer and ≥3 offers within 24 hours.
4. Median time to first offer.
5. Verified deals (ownership transfer seen).
6. Fees collected ÷ verified deals.
7. Paid wins per active broker.
8. Founder minutes per request.
9. Share of requests from referrals or repeat customers.
10. Cash in, cash out.

---

## 6. Expansion gate

Open a second sub-segment or district **only after four consecutive weeks** in which all of these hold:

| Measure | Gate |
|---|---|
| Requests with three offers within 24 hours | ≥ 70% |
| Median time to first offer | Under 1 working hour |
| Fees collected on verified deals | ≥ 90% (prepaid arms should be 100%) |
| Paid wins per active broker | ≥ 2 a month |
| Founder time | Under 45 minutes per request |
| Contribution per request after direct costs | Positive |

If these are not met by the end of the validation period, change the category or the model — not the geography. A design that does not reach liquidity in one narrow segment of the Kingdom's largest city will not reach it by adding cities.

**Order of expansion if the gate is passed:** a second car segment in Riyadh → adjacent services for the same customer (inspection, transfer, insurance referral) → a second city. Property enters only after licensing and legal review.

---

## 7. What could make this strategy wrong

- **Brokers may not answer anonymised briefs.** Saudi brokers are used to speaking to the buyer directly. If response rates stay under 20%, the pool needed (15+) may exceed what one sub-segment can feed.
- **Customers may not prepay.** No Saudi evidence was found of buyers paying a finder for a car. If fewer than one in ten serious enquirers pays, the buying-agent arm fails regardless of liquidity.
- **The founder's eight hours a week is the binding constraint.** At roughly 20–40 minutes per request, capacity is 50–100 requests a month. That is enough for a test and not enough for a business; the plan assumes a paid operator is hired only after the gate is passed.
- **The response-time evidence is from business-to-business sales**, not consumer marketplaces [F-S28]. Treat the one-hour rule as a hypothesis and track conversion by response-time bucket.
- **All benchmarks are foreign.** No Saudi data on request-marketplace fill rates, broker response rates or leakage was found.

---

## 8. Sources used in this document

Main source IDs: F-S5, F-S7, F-S8, F-S11, F-S13, F-S15, F-S26, F-S27, F-S28, F-S30, F-S31, F-S36 (marketplace economics and liquidity); B-S50 (marketplace design); E-S6, E-S10, E-S33 (Riyadh population; Haraj buyer-request ads); G-S41, G-S42 (WhatsApp reach); H-S6, H-S9 (advertising and payment costs); A-S9–S12, A-S17–S20 (what buyers pay for reports and inspections); C-S1 (Haraj commission). Full details, dates and confidence levels are in `11_Source_Database.xlsx`.
