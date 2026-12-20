# 16 — Category deep dive: every category Muwakkil could serve

Date: 20 December 2026 · Scope: Saudi Arabia, Riyadh first · Companion files: `07_Financial_Model_3yr.xlsx` (sheet **CategoryEconomics**), `15_Assumption_and_Evidence_Register.xlsx` (sheet **Category_Assumptions**), raw notes `Research_Notes/I_categories_goods.md` and `Research_Notes/J_categories_re_b2b.md`.

This file replaces the used-car-centred view of the first round with a category-by-category examination of all eleven candidate markets: used cars, spare parts, mid-range number plates, premium number plates, residential rentals, residential sales, electronics, clothing and personal shopping, gold and jewellery, vehicle import on request, and supplies for small businesses (B2B). It also covers four other markets where Saudis already pay an intermediary: domestic-worker recruitment, Hajj and Umrah packages, car rent-to-own, and school placement.

---

## 0. How this was researched, and the limits

| Item | What was done |
|---|---|
| Research threads | **I** (goods: parts, plates, electronics, fashion, gold; 63 sources) and **J** (real estate, B2B, vehicle import, other intermediaries; 36 sources), run on 20 Dec 2026. Earlier threads A, C, D, E, F and G supply the used-car and market-size evidence. |
| Pages actually opened | haraj.com.sa search pages (buyer "wanted" samples), Saudi App Store listings (Deal, Aqar, Wasalt, Wasalt Business, Bayut, Speero, Soum), zatca.gov.sa vehicle-import pages, REGA's brokerage explainer and inquiries guide, and REGA's Q4-2025 sector report (PDF text). In total, 46 of the 99 category sources were read as full pages; the rest are search snippets. |
| Haraj samples | Single first-page snapshots taken on 20 Dec 2026 (about 18–21 posts each). They are **observations, not volumes**: Haraj's ranking is not purely chronological. |
| Search budget | The shared budget of 200 web searches across five agents ran out partway through threads I and J. Domestic-worker recruitment, Hajj/Umrah, school placement, small-business counts, B2B commission rates, plate-dealer commissions and personal-shopper mark-ups were **not searched**. They are marked "not searched" or "RECALL" (the analyst's background knowledge, unverified). |
| Arithmetic | Every per-deal and per-request figure below is calculated in the CategoryEconomics sheet, where each input can be changed. Fill, close and leakage per category are the analyst's **assumptions**. No Saudi request marketplace publishes them. |

**Definitions used throughout.**
- **Model A:** the current model. The customer posts a reward, and Muwakkil keeps 10% of it after the deal.
- **Model B:** the same, with a 30% share.
- **Model D:** the broker pays a small fee to unlock a qualified request.
- **Model G:** the founder personally runs a prepaid managed search.

---

## 1. The whole picture on one page

**Table 1 — Category economics, calculated in 07 → CategoryEconomics.** Monthly revenue target: SAR 15,000. Model D assumes two paid unlocks per filled request. Model G assumes 70% of cases succeed and the founder keeps 90%, with 20.8 operating hours a month.

| Category | Typical item (SAR) | Finder reward used (SAR) | Reward as % of item | Request → deal (assumed) | A: Muwakkil per deal (SAR) | A: per posted request (SAR) | A: requests a month for SAR 15k | D: per posted request (SAR) | D: requests a month for SAR 15k | G: max a month on founder hours (SAR) | Fit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Used cars (Riyadh) | 50,000 | 800 | 1.6% | 6.0% | 80 | 2.40 | 6,250 | 30.00 | 500 | 1,620 | Medium |
| Car spare parts | 600 | 90 | 15% | 15.0% | 9 | 0.54 | 27,778 | 9.00 | 1,667 | 786 | Weak |
| Number plates, SAR 1k–25k | 10,000 | 650 | 6.5% | 4.5% | 65 | 1.46 | 10,256 | 12.00 | 1,250 | 1,637 | Best behaviour fit, legality unknown |
| Number plates, SAR 100k+ | 300,000 | 7,500 | 2.5% | 2.0% | 750 | 10.50 | 1,429 | 40.00 | 375 | 6,547 | Niche |
| Residential rentals | 19,900 | 400 | 2.0% | 1.4% | 40 | 0.39 | 38,265 | 21.00 | 714 | licence needed | Poor |
| Residential sales | 810,000 | 14,000 | 1.7% | 0.9% | 1,400 | 8.82 | 1,701 | 60.00 | 250 | licence needed | Only as a licensed broker |
| Electronics | 2,500 | 90 | 3.6% | 7.0% | 9 | 0.25 | 59,524 | 7.00 | 2,143 | not viable | Poor |
| Clothing, personal shopping | 500 | 165 | 33% | 4.0% | 16.5 | 0.26 | 56,818 | 4.00 | 3,750 | not viable | Poor–weak |
| Gold and jewellery | 4,000 | 300 | 7.5% | 1.5% | 30 | 0.18 | 83,333 | 6.00 | 2,500 | not viable | None |
| Vehicle import on request | 120,000 | 1,325 | 1.1% | 5.0% | 132.5 | 3.98 | 3,774 | 30.00 | 500 | 1,637 | Low–medium |
| B2B supplies for SMEs | 10,000 | 550 (supplier commission) | 5.5% | 12.0% | 55 | 4.62 | 3,247 | 30.00 | 500 | supplier-paid | Medium for quotes; low for a bounty |

**How to read Table 1.**

1. **Under the current model (A), no category reaches SAR 15,000 a month at a request volume a solo founder could handle.**
   - The best cases need roughly 1,400–1,700 posted requests a month: premium plates and property sales.
   - Both of those are blocked: premium plates by volume and legality, property sales by licensing.
   - Used cars need about 6,250 requests a month.
   - The founder can handle about 50–80 requests a month with AI help (section 5 of `19_Alternative_Models_AI_and_Lean_Operations.md`).
2. **Charging brokers per qualified request (D) improves revenue per request by 5–30 times in every category.** Used cars go from SAR 2.40 to SAR 30. Whether Saudi brokers will pay is untested.
3. **A managed search (G) is capped by founder hours, not by demand.** At 8 hours a week, no category yields more than SAR 1,600–6,500 a month before marketing.
4. **No category shows a buyer paying a finder's reward today.** Thread I examined about 20 request posts across plates, parts, phones, gold and dresses. **Zero** offered a reward or commission to a finder [I-S3–S7][I-S11][I-S16–S18].

---

## 2. Category by category

### 2.1 Used cars (Riyadh) — the original focus, re-checked

**Demand and behaviour**
- Market: 1.0–1.6 million ownership transfers a year in Saudi Arabia, from vendor and press estimates. The only official partial figure is 312,790 Absher person-to-person sales in 2024 [E-S16][E-S17][E-S22][E-S31].
- Buyers rarely post "wanted" ads for cars. Haraj's own help forum calls buyer-request ads "a rare case" [E-S33]. Buyers browse listings.

**What buyers pay intermediaries today**
- The customary دلالة is 2.5% ("quarter of a tenth") at physical car markets [A-S30]. It is usually charged at the auction yard, and by custom the seller pays it [E-S33].
- Abroad, buyer-paid car brokers charge US$250–1,500 per car (about SAR 940–5,600) [K-S47]. CarEdge sells a US$999 human concierge and a US$149 AI tier [L-S57].
- No Saudi buyer-paid car-finder price was found [K gaps].

**Competition**
- Haraj, Syarah, Motory, CarSwitch, YallaMotor and dealers [03].
- Syarah has raised about US$60m (Series C, 2024) plus about US$12m from Impact46 (2026) [K-S84][K-S85].
- Cars24 closed its Saudi operation on 3 May 2023 [K-S45]. Kavak's 2022 Saudi plan has no visible outcome [K-S40].
- Car finance request services (اطلبها, Car Radar) are paid by dealers or financiers, not buyers [03].

**Regulation**
- No car-brokerage licence was found.
- A commercial registration and the E-Commerce Law apply [D].
- Holding the buyer's money needs a SAMA-licensed provider [D].
- VAT "deemed supplier" exposure arises only if Muwakkil sets the price or collects the price of the car [13].

**Economics**
- Item SAR 50,000 and reward SAR 800 (1.6%). At 10%, Muwakkil earns SAR 80 per collected deal.
- With fill 50%, close 12% and leakage 50%, that is **SAR 2.40 per posted request**.
- The 6% request-to-deal rate equals an average US dealer's internet-lead conversion [L-S38]. Better is unlikely, because Muwakkil's brokers have no stock or showroom.
- Under model D, a SAR 30 unlock with two unlocks per filled request gives SAR 30 per request.
- Under model G, a SAR 990 managed fee at 8 hours per case gives **SAR 78 per founder hour** at a 70% success rate.

**Verdict:** **Medium.** Used cars are the largest ticket among the categories that need no licence. Global evidence supports a buyer-paid *agent*, but not a 10% cut of a buyer-posted reward.

**Test:** the 30-day plan's offer A (prepaid managed search) and offer B (broker unlock).

### 2.2 Car spare parts

**Demand and behaviour** [I]
- About 4 of 18 results in a "ابحث عن" search were buyer requests. Other searches returned none.
- Prices observed on Haraj run from the tens to the hundreds of riyals, with engines and gearboxes in the thousands [I-S9][I-S14].

**A paid finder layer already exists: the scrapyard runner (مندوب تشاليح)**
- One Haraj search returned **21 runner service ads in about four days**, 12 of them in Riyadh, naming the Al-Haer and Al-Sulay yards [I-S12].
- The ads offer to search several yards, inspect, send photos or video, and ship nationwide.
- **None publishes its fee.** Runners are paid through markup or delivery charges.
- One ad says the warranty is the yard's problem, not the runner's [I-S13].

**Request-to-quote apps have existed since 2017 without a winner**
- Speero has 3.8★ from about 5,500 ratings on the Saudi store [I-S21].
- A 2019 review describes a "mandatory SR 15 quotation fee", a single quote about 40% above market, and no refund [I-S21].
- Other request-and-bid parts apps include Tashlih Masters, Tashleeh Part and Tracto [03].

**Risk**
- Counterfeit share is estimated at 15–30% (undated industry or press snippet) [I-S59].
- Yard warranties run 3–7 days [I-S61].
- A platform that vouches for a part takes on that liability.

**Economics**
- A reward of SAR 30–150 means **SAR 3–15 to Muwakkil at 10%**, which is below the cost of one support conversation.
- Model D at SAR 5 per unlock gives SAR 9 per request.
- A managed parts search at SAR 60 per one-hour case earns SAR 38 per founder hour.

**Verdict:** **Weak** for the current model.
- The viable variant charges runners a subscription or lead fee.
- Alternatively, it serves workshops, where repeat B2B sourcing of hard-to-find parts is more frequent (section 2.11).

**Test:** mystery-shop 10 runners with the same part request, recording fee, markup, delivery charge and time to find.

### 2.3 Number plates, mid-range (about SAR 1,000–25,000)

**Demand and behaviour.** This is the only category with visible "wanted" behaviour at scale.
- Two Haraj searches ("مطلوب لوحة", "مطلوب لوحه") returned **19 distinct buyer requests among 42 results**, mostly in Riyadh. Eight were posted in roughly the last three days [I-S3][I-S4].
- The requests ask for specific letter and number combinations.

**But no finder's reward is offered**
- The three plate requests opened state a budget (SAR 1,000; SAR 22,000) or "negotiable" [I-S5–S7].
- None mentions a reward, commission, سعي or broker, and no replies were visible.
- The behaviour is "post a free request and wait", not "pay someone to find it".

**Who serves it**
- Absher auctions run by the General Department of Traffic, and Absher person-to-person transfer with two-party confirmation [I-S28][I-S29].
- Informal plate dealers [03].

**Regulation: unknown.** Plates are state-issued and move only through Absher or Muroor. Whether a private party may charge a finder's fee is **NOT FOUND**. It is lawyer question **L7** in `09_Saudi_Regulatory_Assessment.md` [D].

**Economics**
- Reward SAR 300–1,000 (mid SAR 650) means SAR 65 per deal at 10%.
- With a 4.5% request-to-deal assumption, that is SAR 1.46 per request.
- Model D at SAR 20 gives SAR 12 per request.
- A managed search at SAR 500 per four-hour case earns about SAR 79 per founder hour.

**Verdict:** **Best behaviour fit, but small, lumpy and legally unresolved.** It is a candidate for a second vertical only after lawyer question L7 is answered.

**Test (after L7):**
- Count "مطلوب لوحة" posts daily for 14 days.
- Message 20 posters and ask whether they would pay SAR 300, or 2.5%, payable on Absher transfer.

### 2.4 Number plates, premium (SAR 100,000 and above)

- The record "م ل ك 1" plate sold at the Riyadh Motor Show 2025 for a reported SAR 13.4m before VAT, plus about **SAR 335,000 of السعي (≈2.5%)** [I-S31]. A percentage commission culture exists at the top end, but at organised events.
- Model A gives SAR 750 per deal and SAR 10.50 per request.
- Deals are rare, so a managed search fits better than a marketplace. At SAR 7,500 per case and 15 hours, that is about SAR 315 per hour, but at roughly one case a month.
- Large sums raise fraud and anti-money-laundering exposure. Abu Dhabi police have warned about fake plate "auctions" demanding deposits [I-S34].

**Verdict:** **Niche.** Event organisers and established plate dealers own it.

### 2.5 Residential rentals (Riyadh)

**Volume** [J-S7]
- REGA's Q4-2025 report records 802,476 residential lease deals in the quarter: +6% quarter on quarter, −31.3% year on year.
- Average recorded value is about **SAR 19,900**, so the 2.5% commission is about **SAR 500**. Ejar's own fee is SAR 125 a year, paid by the landlord [J-S22].

**Behaviour and policy**
- Only 1 of 21 Haraj "wanted flat for rent" posts was a tenant's request; about 18 were offers [J-S33].
- Riyadh rents were frozen for five years from 25 September 2025, with stronger renewal protection [J-S24].
- REGA says Riyadh's rent-to-income burden fell from over 17.5% to about 15%, and new supply rose from about 50k to 65k units [J-S25]. Both reduce tenants' need to pay a finder.

**Competition**
- Aqar has 4.6★ from 239k ratings. Its request feature sits inside **Aqar+ at SAR 29.99 a month**, which includes up to 20 active requests [J-S11].
- Wasalt (3.5★, 451 ratings) routes a request to brokers free through **"شبيك"** [J-S12][J-S13].
- Deal is a request-first app (section 2.6). Bayut has saved-search alerts [J-S14].

**Regulation** [D][J-S2][J-S8][13]
- Any fee on a property deal needs a Fal licence. Fines run up to SAR 200,000 (Art. 4, Art. 19).
- Since 1 May 2026 a property platform must register with REGA and link to its systems, host its servers in Saudi Arabia, verify advertisers through Nafath, and hand over user data within two working days.

**Economics**
- At 10% of a SAR 400 reward, Muwakkil earns SAR 40 per deal.
- Online property leads convert at 0.4–1.2% [L-S40], giving **SAR 0.39 per request**. A SAR 15,000 month needs 38,000 requests.

**Note on file 06:** the market-sizing workbook used a base rental reward of SAR 900. The new evidence (about SAR 500) means **06 overstates the Riyadh rental pool by about 45%**. Rentals were already excluded from SAM and SOM (licence), so those figures are unchanged [15 → Sizing_Assumptions].

**Verdict:** **Poor.** The fee is small, the incentive to pay is weakest here, and a licence is required.

### 2.6 Residential sales (Riyadh) and commercial property

**The regulator already provides a buyer-side contract**
- REGA's guide lists a **"Brokerage Agreement between the Buyer/Tenant and the Broker"**: a person looking to buy or rent can contract a broker to search for a property with specific features.
- It requires a Fal licence and is created and approved on REGA's platform [J-S2] (page read).
- In property, Muwakkil's mechanic is therefore a regulated product, not a gap.

**Who pays the commission** [J-S1][J-S19]
- The law sets 2.5% of the sale value (or of first-year rent) "unless the parties agree otherwise in writing".
- It is borne by **the party who contracted with the broker**.
- By custom buyers carried the سعي, but REGA's spokesman said the party who requested the service pays. Press reports call this controversial.

**Formal brokerage is a small, seller-side slice**
- In Q4 2025 there were 124,026 brokerage contracts against 67,005 sales and 1,051,526 leases, about 11% of transactions.
- Most contracts are marketing mandates. Pure "sale brokerage" and "lease brokerage" contracts run at only about 1.2k–1.9k each per quarter nationally [J-S7] (chart labels garbled in extraction; Medium confidence).

**Riyadh's sales market collapsed in 2025** [J-S7]
- Riyadh holds 50.3% of brokerage contracts.
- But Riyadh residential sale deals fell **−64.4% year on year** in Q4 2025, and sale value fell −65.3%.
- Nationally, residential sales fell 37.7% to 60,138 deals worth SAR 48.7bn, an average of about SAR 810k.
- Commercial sales average about SAR 9m per deal (4,919 deals, SAR 44.3bn). These are enterprise-broker deals.

**Money per deal** [J-S3]
- First-year data: SAR 355m of documented commissions on about 219k contracts, about **SAR 1,620 per contract**.
- At 2.5% of SAR 810k, a sale earns about SAR 20,000, so a 10% platform share would be about SAR 2,000. That is possible only through a licensed structure.

**Deal, the request-first incumbent** [J-S10][J-S15][J-S16][J-S17]
- 4.2★ from about 2,000 ratings.
- Reviews complain that most responders are brokers rather than owners, that brokers pass on owner numbers they cannot verify, and of fraud losses.
- One reviewer **paid SAR 149 for a "serious request"** and received mismatched or fake offers.
- Deal sells broker packages; its "Professional" package takes a share of the سعي on deals.
- Its terms claim fees on deals closed off-platform.
- No request or deal count newer than February 2022 (100k requests, 20k brokers) was found.

**Verdict:** **Only as a licensed brokerage.** That would be a different, regulated business:
- a Fal-licensed establishment run by a Saudi national;
- a REGA-filed buyer agreement for every deal;
- platform registration;
- sub-brokerage contracts with partner brokers.

**Questions for a REGA lawyer:** L1–L3 in file 09, plus whether a buyer agreement can be paired with a sub-brokerage contract that shares the commission with a platform-broker.

### 2.7 Electronics

**Demand**
- In a national "مطلوب" snapshot (19 posts from about one hour), only one was a phone request [I-S1].
- Phone-specific "wanted" searches returned mostly sale ads, many using "مطلوب" to mean "asking price" [I-S15][I-S16].

**Incumbent**
- **Soum** has 4.4★ from about 27,000 ratings and claims more than SAR 300m in sales (January 2025, company claim via press) [I-S25][I-S48].
- It is a managed used-electronics marketplace with checks and guarantees.

**Economics**
- Used phones observed at SAR 450–5,800. A finder reward of tens of riyals means SAR 3–15 at 10%.

**Risks:** device compliance and stolen phones [I-S51].

**Verdict:** **Poor.** This is a commodity search problem with a strong incumbent.

### 2.8 Clothing, fashion and cross-border personal shopping

**A real paid trade, but supply-led**
- On Haraj, "طلب … من امريكا" posts are offers from sellers, not buyer requests [I-S20].
- "مطلوب فستان" returned zero buyer requests in 21 results [I-S18].
- Personal shoppers hide their fee in markup. One WhatsApp channel claims "no commission, shipping by weight" (self-claim) [I-S57].

**Rules**
- Parcels under SAR 1,000 are customs-exempt but not VAT-exempt (ZATCA page read) [I-S54].
- A SAR 15 data-processing charge applies since October 2024 [I-S55].

**Verdict:** **Poor–weak.** Tickets are low and fees opaque, with no anchor for a reward.

### 2.9 Gold and jewellery

**Size**
- Saudi gold jewellery demand was about 35 tonnes in 2024 (−8%), and bars and coins 15.4 t (+9%) [I-S35][I-S36].
- At about SAR 430 per gram for 21k gold, 35 t is on the order of SAR 15bn of metal (analyst arithmetic) [I-S44].

**Why it fits poorly**
- Prices are transparent per gram, and sales go through licensed shops.
- Dealers must apply due diligence on cash deals of SAR 50,000 or more and may not buy from unknown persons [I-S39].
- There are recent official counterfeit cases: 1,368 pieces worth SAR 3.7m in Riyadh in August 2025 [I-S41], and fake bars sold via Snapchat in 2024 [I-S42].
- Haraj "مطلوب ذهب" returned zero buyer requests in 21 results [I-S17].

**Verdict:** **None.** Muwakkil should not enter this category.

### 2.10 Vehicle import on request (US and GCC)

**Rules (ZATCA page updated 1 Sep 2026, read)** [J-S27–S29]
- Light vehicles may be at most five model-years old.
- Accident, flood, fire, frame-damaged and converted vehicles are banned. That is the core of the US salvage auctions.
- Non-conforming used vehicles imported by Saudi individuals pay 20–50% of value, minimum SAR 20,000.
- Residents may import one car every three years.
- **Since December 2024, individuals can import directly "without needing a customs broker".**

**Fees abroad** [J-S30][J-S31] (blog snippets, Low)
- US buying agents charge US$200–500, or a flat US$299.
- RoRo shipping to Jeddah costs US$1,200–1,800.

**Behaviour.** Haraj shows "استيراد على الطلب" offers from importers, not requests from buyers [J-S34].

**Economics**
- A finder fee of about SAR 750–1,900 gives SAR 75–190 at 10%.
- The real value is logistics and compliance, which require working capital and expertise.

**Verdict:** **Low–medium.** The rules have closed the salvage arbitrage and made self-import easy.

### 2.11 Supplies for small businesses (B2B)

**Behaviour**
- SMEs request quotes by phone or WhatsApp from known suppliers. No evidence was found of SMEs paying buyer-side finder fees [J §4].
- Intermediaries earn supplier margin or commission. Saudi rates were not found; 2–5% of a SAR 5–20k order (SAR 100–1,000) is an estimate.

**Competition**
- Funded, credit-led incumbents: BRKZ (construction materials with BNPL), SILQ/Sary (wholesale), Penny (procure-to-pay), Lawazem [G].
- Regionally, Tradeling claims 50,000 business buyers and 120,000 sellers [K-S68].
- Globally, request-for-quote is healthiest in B2B: Thomasnet sold for US$300m and Global Sources was taken private [K-S69][K-S70].

**Regulation.** No sector licence; this is the cheapest category to enter legally [J §4].

**Verdict**
- **Medium** for "request → competing quotes" with **supplier-paid** fees; **low** for a buyer bounty.
- It is crowded and capital-intensive (credit) at the general level.
- The niche that fits a solo founder: sourcing hard-to-find spare parts for independent workshops. That combines sections 2.2 and 2.11, with repeat demand and supplier-paid commission.

### 2.12 Other markets where Saudis already pay an intermediary

| Market | Does a buyer pay an intermediary? | Through whom | Opening for Muwakkil | Evidence |
|---|---|---|---|---|
| Domestic-worker recruitment (استقدام) | Yes, the household pays | MHRSD-licensed recruitment offices via the state Musaned platform | None: licensed activity on a state rail. Haraj search showed no recruitment offers [J-S35] | RECALL / not searched |
| Hajj and Umrah packages | The pilgrim pays the package provider | State Nusuk platform and licensed operators | None: state-run rail | RECALL, Low |
| Car rent-to-own | The buyer pays instalments; the intermediary is paid by the dealer or financier | اطلبها, Car Radar [03] | Lead generation for financiers, not a buyer bounty | Thread C, Medium |
| School and university placement | NOT FOUND | — | — | Not searched |

---

## 3. What the category evidence changes

**Table 2 — How the December evidence moves the sector ranking in `05_Sector_Opportunity_Ranking.xlsx`.**

| Category | Rank in 05 (adjusted) | Direction of new evidence | Why |
|---|---|---|---|
| Used cars | 1 | Unchanged | No new Saudi demand evidence. Cars24's exit and Syarah's funding confirm a contested market [K]. |
| Property sales | 2 | ↓ | A REGA buyer contract exists and is licence-only; Riyadh sales −64% YoY; most contracts are seller-side [J-S2][J-S7]. |
| B2B | 3 | ↔ | Supplier-paid quotes fit; a buyer bounty does not [J §4]. |
| Rentals | 4 | ↓ | SAR 500 fee, rent freeze, 1-in-21 tenant requests, free request features at Wasalt [J]. |
| Parts | 5 | ↔ | Real demand and paid runners, but SAR 3–15 per deal at 10% [I]. |
| Electronics | 6 | ↓ | Soum dominates; no buyer requests seen [I]. |
| Vehicle import | 7 | ↓ | Self-import without a customs broker since Dec 2024; salvage ban [J-S27][J-S28]. |
| Clothing | 7 | ↔ | Supply-led, opaque fees [I]. |
| Plates | 9 | ↑ demand / ? legality | 19 of 42 Haraj results were buyer requests; 2.5% السعي at the top end; but no finder rewards offered and legality unknown [I][D]. |
| Jewellery | 10 | ↓ | AML, transparent prices, zero requests [I]. |

**Cross-category conclusions**

1. **The evidence rules out the current mechanic in every category.** That mechanic is a buyer-posted bounty, open responders, and a 10% cut collected after the deal. Where tickets are large, the deal is licensed (property) or the market is tiny (premium plates). Where no licence is needed, the reward is too small (parts, electronics, fashion, gold) or the behaviour does not exist (cars, rentals).
2. **Multi-category makes it worse, not better.** In the financial model, scenario 6 (all categories) has a **negative** contribution per request (−SAR 0.78) even before marketing. About 100 brokers spread across eight categories leave every category thin, and the blended reward falls [07 → ScenarioComparison].
3. **Where a paid intermediary already exists, it is paid by markup or by the seller, not by a buyer-posted reward.** Examples: scrapyard runners, personal shoppers, import offices, property brokers under marketing mandates, and the auction-yard دلالة. Muwakkil would have to persuade these intermediaries to accept a 10% skim on income they currently hide in price.
4. **Two directions survive scrutiny, and both are untested in Saudi Arabia:**
   - a prepaid **managed buying agent** for used cars, where the customer pays for the service, not a reward;
   - **broker- or supplier-paid** access to qualified requests (cars; later workshop parts).

   Plates are a possible second vertical only after a lawyer answers L7.

---

## 4. Gaps and the cheapest primary research to close them

| Gap | Method | Cost | Time |
|---|---|---|---|
| Real request volume per category | Timed count of Haraj and X "مطلوب" posts for 14 days (plates, parts, cars) | Free | 15 min a day |
| Whether requesters would pay a finder | Message 20 plate requesters and 20 car buyers; quote a price | Free | 1 week |
| Runner fees and markups | Mystery-shop 10 scrapyard runners with one identical request | Free | 1 week |
| Plate-dealer commissions | Interview 5 Riyadh plate dealers | Free | 1 week |
| How Deal, Wasalt and Aqar handle requests | Post 5 real requests on each; record responses, quality and any fees asked | Free | 2 weeks |
| Fal brokers' willingness to pay per request, per month or per deal | Interview 10 Riyadh Fal brokers | Free | 2 weeks |
| Plate legality (L7) and property structures (L1–L3) | One fixed-fee consultation with a Saudi lawyer | ≈SAR 500–1,500 (estimate) | 1 week |
| Workshop parts sourcing (B2B niche) | Interview 10 independent workshop owners | Free | 1 week |

All category figures above can be edited in `07_Financial_Model_3yr.xlsx` → **CategoryEconomics**, and every assumption is classified in `15_Assumption_and_Evidence_Register.xlsx`.
