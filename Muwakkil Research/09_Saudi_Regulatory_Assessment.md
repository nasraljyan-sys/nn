# Muwakkil (موكّل) — Saudi Regulatory Assessment

**Deliverable 09 · Date: 20 December 2026**

---

## 1. Read this first

> **This is a research summary. It is NOT legal advice.**
>
> - **No law, regulation or regulator web page could be opened in the research environment.** Every source below was read only as a search-engine result or snippet (a short extract of the page), never as the full document. A snippet often quotes the official text, but the surrounding articles, exceptions and later amendments were not seen.
> - **Some points come only from the analyst's background knowledge.** They are marked **RECALL** and **UNVERIFIED**. They have no retrieved source at all. They are included because hiding a known risk would be worse than showing an unconfirmed one.
> - **Every item in this document must be confirmed by a licensed Saudi lawyer, and against the official text, before the founder relies on it** — whether to launch, to sign a contract, to take a payment or to tell a customer or broker that something is permitted.
> - Where this document says "no licence requirement was found", it means exactly that. It does **not** mean "no licence is required".

### How to read the labels

| Label | What it means in this document |
|---|---|
| **VERIFIED FACT** | A snippet quoted an official text (regulator, Bureau of Experts, Saudi Central Bank) and press reports agreed with it. The full document was still **not** read. |
| **REPORTED** | Stated by press, a professional firm or a company page; not checked against the official text. |
| **UNVERIFIED** | Stated by one weak source, or not checked at all. |
| **RECALL** | Analyst background knowledge, not re-checked in this research. Always UNVERIFIED. Listed in the source database as row D-R*. |
| **NOT FOUND** | Looked for (or not reached) and nothing was retrieved. Absence of evidence, not evidence of absence. |
| **ESTIMATE / analysis** | The analyst's own calculation or reasoning. Not law. |

**Confidence** (High / Medium / Low) describes how much weight the evidence can carry. It is copied from the research file and has not been raised anywhere.

**Source IDs** such as [D-S5] refer to rows in `11_Source_Database.xlsx` in this folder. A compact key is in the appendix at the end.

### What was and was not researched

- Live search covered real estate, the E-Commerce Law, payments, part of personal data, and one tax point (the "deemed supplier" rule for marketplaces).
- Live search did **not** reach vehicles, car plates, spare parts, jewellery, most of commercial licensing, most of tax, consumer protection, verification tools or influencer advertising. Everything said about those topics is RECALL unless a source ID is shown.
- A search snippet often summarises several pages at once. Where a source row lists more than one web address, the claim was supported by that group of results; it was not always possible to tell which single page carried a given sentence.

### Terms used

| Term | Meaning |
|---|---|
| REGA | Real Estate General Authority (الهيئة العامة للعقار), the real-estate regulator. |
| Fal licence (رخصة فال) | REGA's licence for real-estate brokerage and related services. |
| SAMA | Saudi Central Bank (البنك المركزي السعودي), the payments regulator. |
| PSP | Payment service provider: a company licensed to move or hold other people's money (for example a payment gateway). |
| Principal | The customer's own money for the deal or the reward, as opposed to Muwakkil's fee. |
| PDPL | Personal Data Protection Law (نظام حماية البيانات الشخصية). |
| SDAIA | Saudi Data and AI Authority, which supervises the PDPL. |
| ZATCA | Zakat, Tax and Customs Authority. |
| MHRSD | Ministry of Human Resources and Social Development. |
| CR | Commercial registration. |
| Saudization | Rules reserving certain jobs for Saudi nationals. |
| Absher / Muroor | The government e-services platform, and the General Department of Traffic. |
| KYC | "Know your customer": identity checks a payment company runs before it pays someone. |
| DPO | Data protection officer. |
| AML | Anti-money-laundering rules. |
| CST | Communications, Space and Technology Commission. |
| SASO / SABER | The Saudi standards body and its product-conformity system. |
| SCCA | Saudi Center for Commercial Arbitration. |

---

> **Update after verification (20 December 2026).** Once page access was approved, the Real Estate Brokerage Law (REGA's English translation), REGA's 14 April 2025 release on 71 licensed platforms and ZATCA's deemed-supplier guideline were read in full. They confirm the licence requirement for electronic brokerage, the SAR 200,000 fine ceiling, the platform count and the 1 January 2026 effective date of the VAT rule. They also settle one open point: Art. 14 makes 2.5% a **default** that the parties may change in writing; the cap applies only to a broker paid by several parties to one deal. See `13_Verification_Log.md`. Everything else below remains at search-result level.

## 2. The short answer

1. **Real-estate brokerage is clearly regulated.** The Real Estate Brokerage Law says nobody may mediate a property deal for a commission, including through websites and social media, without a REGA licence, and REGA also licenses the platforms that carry such activity [D-S1][D-S2][D-S3][D-S6].
2. **Holding and passing on customers' money is clearly a regulated area.** The payments law requires a SAMA licence for "relevant payment services", with fines up to SAR 25 million, and nothing found confirms an exemption that would safely cover Muwakkil holding a reward and later paying it to a broker [D-S17][D-S18].
3. **Personal-data law and the E-Commerce Law apply in every category.** The data regulator is already publishing penalties, including for marketing without explicit consent [D-S26][D-S31][D-S32].
4. **Used cars, spare parts, electronics and clothing look unregulated at the brokerage level, but this is unconfirmed.** No brokerage-specific licence was found for them; the search for these sectors did not run, and what is said about them is the analyst's unverified recall.
5. **Four features of the current model could make it unlawful or force a redesign:** (a) letting unlicensed people answer property requests and taking 10% of a property reward without a Fal licence or REGA platform registration; (b) holding the reward in Muwakkil's own account until the deal completes; (c) sending a requester's phone number to many brokers without explicit consent, or sending WhatsApp/SMS blasts; and (d) relying on brokers who may not be allowed to trade in their own name, especially non-Saudis (this last point is RECALL, unverified).
6. **A fifth issue matters only at scale.** Since 1 January 2026 a VAT-registered marketplace that controls payment and complaints can reportedly be taxed on the whole reward, not just on its fee [D-S38].
7. **Gold/jewellery and car plates should stay out for now** on regulatory grounds alone; both rest on unverified recall and need a lawyer before they are touched.
8. **A 30-day pilot can be designed to avoid these problems rather than license around them:** stay out of real estate, gold and plates; never let the customer's principal pass through Muwakkil; charge only Muwakkil's own fee through an ordinary payment gateway; use only Saudi nationals or CR-holding establishments on the supply side; get explicit consent before sharing a customer's details; send no unsolicited messages; pay no influencers; and take one fixed-fee consultation with a Saudi lawyer before launch.
9. **None of this is settled** until a Saudi lawyer has confirmed it against the official texts.

---

## 3. Traffic-light table by sector

**How to read the light.** RED = the research rates the regulatory risk High. AMBER = Medium, or unknown. GREEN = Low. **GREEN does not mean "confirmed clear"**; it means no sector-specific rule was found, in sectors where the search mostly did not run.

| Sector | Light | Licence needed? (broker / platform) | Regulator | Main rule | Risk level | Confidence | Source IDs |
|---|---|---|---|---|---|---|---|
| **Real estate — sales** | RED | **Broker:** yes — Fal brokerage and marketing licence (reported SAR 300/yr individual, SAR 1,000/yr establishment) plus training; Saudi nationals only for brokerage roles. **Platform:** evidence points to yes — Fal platform licence (issued to brokers who operate platforms); registration and technical linkage with REGA under the May 2026 regulation; a licence for each property advertisement. | REGA; MHRSD (Saudization) | Commission 2.5% of the sale value by default unless agreed otherwise in writing (sources conflict on whether it is a ceiling); written brokerage contract deposited with REGA; earnest money capped at 5%; fine up to SAR 200,000. | **High** | High on the rule; Medium on how it applies to Muwakkil | [D-S2][D-S3][D-S6][D-S8][D-S12][D-S15] |
| **Real estate — rentals** | RED | Same as sales. | REGA; MHRSD | Same as sales, with commission 2.5% of **first-year rent** by default. | **High** | High on the rule; Medium on application | [D-S2][D-S3][D-S6][D-S8][D-S12][D-S15] |
| **Used cars** | AMBER | **Broker:** none specific FOUND (CR / showroom licence if trading; freelance document or CR if merely sourcing) — unverified. **Platform:** E-commerce intermediary duties; no vehicle-specific platform licence FOUND. | Ministry of Commerce; Muroor/Absher for transfer (RECALL) | No statutory commission rate found; ownership transfer runs through Absher (RECALL). | **Low–Medium (uncertain)** | Low–Medium — RECALL, not searched | RECALL [D-R*]; [D-S26] |
| **Car plates** | AMBER–RED | **Broker:** none FOUND; transfers only via Muroor/Absher (RECALL). **Platform:** unknown whether brokerage is permitted at all. | Muroor / General Department of Traffic (RECALL) | None found. The asset is state-issued and moves only through a state channel. | **Medium–High (unknown)** | Low — RECALL, not searched | RECALL [D-R*] |
| **Spare parts** | AMBER | **Broker:** CR for traders; none specific for finders FOUND. **Platform:** intermediary duties; avoid curating or guaranteeing goods (anti-fraud exposure). | Ministry of Commerce; SASO at import (RECALL) | None found on commission. Counterfeit or non-conforming parts fall under the Anti-Commercial Fraud Law (RECALL). | **Low–Medium** | Low–Medium — RECALL, plus one law-firm blog | RECALL [D-R*]; [D-S29] |
| **Electronics** | GREEN (unconfirmed) | **Broker:** CR for traders; none for finders FOUND. **Platform:** intermediary duties. | Ministry of Commerce | None found. | **Low** | Low — no sector search ran; only the general E-Commerce Law source | [D-S26] |
| **Clothing** | GREEN (unconfirmed) | Same as electronics. | Ministry of Commerce | None found. | **Low** | Low — as electronics | [D-S26] |
| **Jewellery / gold** | RED | **Broker:** Ministry of Commerce precious-metals licence for dealers (RECALL); AML obligations for dealers (RECALL). **Platform:** unknown whether an introducer counts as a "dealer"; AML optics. | Ministry of Commerce (RECALL) | None found on commission. | **High** | Low — RECALL, not searched | RECALL [D-R*] |
| **B2B supplies** | AMBER | **Broker:** CR; sector licences where the goods themselves are regulated. **Platform:** intermediary duties; VAT invoicing matters more (business customers need tax invoices). | Ministry of Commerce; ZATCA for invoicing | None found. | **Low–Medium** | Low — RECALL, plus the general E-Commerce Law source | RECALL [D-R*]; [D-S26] |
| *All sectors — payments* | RED if Muwakkil holds the money; GREEN if it only bills its own fee | **Broker:** IBAN and KYC with the PSP if paid through the platform. **Platform:** SAMA licence if the platform itself holds or transfers rewards; otherwise use a licensed PSP. | SAMA | Fine up to SAR 25 million (Payments Law Art. 12). | **High if self-held; Low if commission-only** | Medium–High on the law; application to Muwakkil UNVERIFIED | [D-S17][D-S18][D-S21] |
| *All sectors — personal data* | AMBER | **Broker:** becomes a recipient/controller of the customer's data. **Platform:** PDPL consent, privacy policy, 72-hour breach notice. | SDAIA | Fines up to SAR 5 million. | **Medium** | Medium–High on enforcement; several details RECALL | [D-S31][D-S32][D-S33] |

**Note on electronics, clothing and B2B.** The research file has no dedicated section for these three sectors. Everything known about them is in the rows above. The research's own summary groups vehicles, spare parts, electronics and clothing together as "Low–Medium" while its sector table rates electronics and clothing "Low"; the sector-table figure is shown here.

---

## 4. Detailed sections

### 4.1 Real-estate brokerage (REGA and the Fal licence)

#### What the evidence says

**The instruments.**

| Instrument | Arabic | Reference | Status | Label and confidence |
|---|---|---|---|---|
| Real Estate Brokerage Law | نظام الوساطة العقارية | Royal Decree M/130, 30/11/1443H (≈ 29 June 2022); 180-day transition before it came into force and for existing brokers to regularise | In force (≈ January 2023) [D-S2][D-S3][D-S4] | VERIFIED FACT, High |
| Implementing Regulations | اللائحة التنفيذية لنظام الوساطة العقارية | Issued 27/06/1444H (≈ 20 January 2023). A compiled text refers to a later REGA Board decision dated 19/05/1445H (≈ 3 December 2023); what it amended was not retrieved [D-S1] | In force | VERIFIED FACT (date), Medium |
| Regulation on Real-Estate Marketing and Advertising | اللائحة التنظيمية للتسويق والإعلانات العقارية | REGA Board Decision (2/35/M/26); published in the official gazette Umm Al-Qura on 1 May 2026 and effective on publication; put out for consultation in November 2025 [D-S12][D-S13][D-S14] | **New in 2026** | VERIFIED FACT (state news agency plus gazette mirror), Medium–High |
| Classification guide for licensed brokerage establishments | دليل تصنيف المنشآت المرخصة لنشاط الوساطة والتسويق العقاري | Draft; five tiers; results to be announced February 2027 [D-S16] | **Pending 2026–27** | REPORTED, Medium |
| MHRSD Saudization of real-estate professions | قرارات توطين الأنشطة والمهن العقارية | In force 1 October 2021; 100% for brokerage professions, 70% for other real-estate activities [D-S15] | In force | VERIFIED FACT (ministry page extract plus press), Medium–High |

**What the law says, from extracts of the official text and press reproductions.**

- **Definition.** Brokerage means mediating a real-estate transaction for a commission. It expressly includes electronic brokerage through websites and social-media platforms [D-S1][D-S2].
- **Licence.** "Real estate brokerage and providing real estate services are not allowed unless a license is obtained from the authority" [D-S2]. An individual must be 18 or older, have full legal capacity, have no conviction for a crime of dishonour or breach of trust (unless rehabilitated), and pass the qualifying programme for each activity. Practitioners are registered on REGA's platform [D-S1].
- **Brokerage contract (Art. 7).** It must be in writing. The broker must deposit a copy with REGA. It cannot be relied on without that deposit. It has a fixed term, 90 days by default [D-S5].
- **Co-brokerage (Art. 8).** A broker may contract with one or more other brokers for the same property unless the contract says otherwise [D-S5].
- **Commission (Art. 14).** 2.5% of the transaction value on a sale, and 2.5% of first-year rent on a lease, "unless the parties to the brokerage contract agree otherwise in writing". It is paid by whichever party signed the brokerage contract. Where the broker has contracts with several parties to the same deal, the total may not exceed the stated percentage [D-S2][D-S5]. The Implementing Regulations add that where one brokerage contract has several parties, the commission is shared equally unless agreed otherwise [D-S5]. **Conflict between sources:** REGA's own brokerage report describes 2.5% as a ceiling that may not be exceeded [D-S1]. So it is unclear whether a higher agreed figure is tolerated in practice.
- **Earnest money.** Capped at 5% of the transaction value; any excess counts as part-payment [D-S1].
- **Registration.** Brokers must register all brokerage contracts and completed transactions on REGA's electronic platform (Implementing Regulations Arts 16–17) [D-S2][D-S14].
- **Violations and penalties (Arts 18–19).** Listed violations include practising brokerage or real-estate services without a licence, giving false information to obtain a licence, and concealing material information about the property. Penalties are a warning, suspension for up to one year, cancellation of the licence, and a fine of up to SAR 200,000. Press reports say the fine is doubled if the violation is repeated within three years, and mention possible closure [D-S3][D-S4]. One extract of the violations table lists "practising without a valid licence — class A — SAR 5,000, doubled on repetition" [D-S14]; this may refer to a lapsed licence rather than to someone who was never licensed. UNVERIFIED detail.

**The Fal licence family** (from REGA's licence guide and press) [D-S6][D-S8].

| Licence | Who it is for | Reported fee | Notes |
|---|---|---|---|
| Fal — brokerage and marketing | Individuals and establishments | SAR 300/yr individual; SAR 1,000/yr establishment [D-S8] | Qualifying courses at the Saudi Real Estate Institute. Course costs are reported inconsistently: SAR 700–750 per course, or ≈ SAR 1,897.50 in total plus a SAR 150 exam [D-S9]. REPORTED, Low–Medium |
| Fal — brokerage and marketing **for real-estate platforms** | Brokers who operate an electronic platform | NOT FOUND | Requires technical linkage with REGA. 28 platforms were licensed at an earlier date and 71 by April 2025 [D-S6][D-S7] |
| Fal — property management; facilities management | Establishments | NOT FOUND | — |
| Fal — auctions; consultancy/analysis | — | NOT FOUND | Auction platforms must also link to REGA's platform [D-S14] |
| Advertising licence (the "sixth licence") | A licensed broker or establishment, for each advertisement | NOT FOUND | Mandatory data: property description, location, advertiser name, licence number. A QR code is acceptable. The advertisement must be removed when its purpose or licence ends [D-S12][D-S13] |

**Electronic brokerage platforms.** REGA's "Fal licence for brokerage and marketing for real-estate platforms" is granted to *brokers* who operate electronic platforms. 71 platforms had been licensed by April 2025, and REGA said it would seize unlicensed platforms [D-S6][D-S7].

**The 2026 marketing and advertising regulation.** On 1 May 2026 the new regulation took effect. It repealed the earlier advertising controls and platform-licensing standards. It requires a licence for each advertisement, obtained by a licensed broker. It covers "all means of real-estate marketing and advertising, including … electronic real-estate platforms" and social media. According to press (Okaz), anyone creating a real-estate platform must register it and link it technically with REGA [D-S12][D-S13][D-S14].

**Saudization.** MHRSD decisions in force since 1 October 2021 restrict brokerage professions (broker, sales/leasing agent, land/property broker, property marketer) to Saudis. Press describes persistent concealed brokering by expatriates [D-S15].

**Market numbers.** REGA reported 117,691 brokerage licences issued (individuals and firms) and 1.1 million brokerage contracts from the law's entry into force to end-June 2026 [D-S10]. In early 2024 the figure was about 46,000 active licences, 64% individuals and 36% establishments [D-S11]. A Riyadh-only count was NOT FOUND.

#### What it means for Muwakkil

- **Real estate is the one category where Muwakkil's core mechanic is, on its face, a licensed activity.** A "finder's reward" paid to someone who locates a property for a buyer is hard to distinguish from a brokerage commission. Every responder in the property category would need a valid Fal licence, and the platform itself very probably needs to be a licensed or registered real-estate platform.
- **Does an app that connects property seekers to brokers need a REGA licence? The evidence points to yes,** for four reasons: the law's definition covers electronic brokerage; REGA has a dedicated platform licence issued to brokers who have platforms; REGA has said publicly that it will act against unlicensed platforms; and the May 2026 regulation applies to electronic real-estate platforms and (per Okaz) requires registration and technical linkage [D-S6][D-S7][D-S12][D-S14].
- **Taking 10% of a property reward without a Fal licence is the clearest red flag in the model.** The law lets a broker contract with other brokers (Art. 8) and caps total commission across several brokerage contracts (Art. 14(3)), but **no** text was found that allows an unlicensed third party to share in a brokerage commission [D-S2][D-S5]. Since earning commission for mediating is itself the licensed act, a platform fee calculated as a percentage of that commission looks like participation in brokerage. How the law actually applies here is UNCERTAIN and needs a lawyer (Question L1).
- **The 2.5% figure clashes with a flat reward.** Whether 2.5% is a default or a ceiling, a buyer-posted flat reward is lawful only if it is papered as a written brokerage contract deposited on REGA's platform (Art. 7) [D-S5]. That is far heavier than "post a request in an app".
- **Open question on requests.** It is unclear whether a *buyer's request* ("wanted: villa in north Riyadh, budget X, reward Y") is a "real-estate advertisement" needing an advertising licence. The licence's data fields describe a specific property, which a request lacks. NOT FOUND in any source (Question L2).
- **Supply is plentiful and cheap to license, which helps supply but removes any moat.** A pilot could restrict the property category to Fal-holders at little cost to them, but those brokers already have Aqar, Bayut and 70+ licensed platforms.
- **Letting expatriates respond to property requests** would mean facilitating both unlicensed brokerage and a Saudization breach.
- **The bar for a solo founder rose in 2026.** The May 2026 regulation, and the five-tier classification due in 2027, make compliance a recurring cost [D-S12][D-S16].

#### Confidence and what to verify

- **Confidence:** High on the existence of the licensing rule; Medium on its application to Muwakkil's request-and-reward mechanic.
- **Verify against the official text:** the law, the Implementing Regulations and the May 2026 regulation on `rega.gov.sa` and `laws.boe.gov.sa`. None was read in full.
- **Verify with a lawyer:** L1 (sharing a commission), L2 (is a request an advertisement; is a request-only app a "platform"), L3 (is a flat reward a "commission" under Art. 14 and Art. 7).
- **Still unknown:** the fee and technical requirements of the platform licence; the nature of the December 2023 amendment; whether the SAR 5,000 class-A penalty applies to never-licensed activity.

---

### 4.2 Vehicles (used cars)

#### What the evidence says

**Live search for this topic did not run. Everything in this table is RECALL — UNVERIFIED.**

| Point | RECALL statement | Where to verify | Confidence |
|---|---|---|---|
| Brokerage licence | No dedicated "car broker" licence comparable to Fal is known to the analyst. Car showrooms (معارض السيارات) are licensed commercial/municipal activities, and showroom sales roles are subject to Saudization. | Ministry of Commerce (mc.gov.sa); MHRSD; Saudi Business Center ISIC-4 activity list | Low–Medium |
| Activity code for commission agents | ISIC-4 Group 461 ("wholesale on a fee or contract basis") is the class for commission agents and commodity brokers. The exact six-digit Saudi code for vehicle brokerage, or for an online marketplace, was NOT FOUND. | business.sa activity search | Low |
| Ownership transfer | Transfers are executed through Absher/Muroor. A "vehicle sale" (مبايعة المركبات) e-service lets buyer and seller agree in Absher, with the price paid into an intermediary account and released when the transfer completes after an inspection window. Valid periodic inspection (Fahas), insurance and cleared violations are preconditions. Fees NOT VERIFIED. | absher.sa; Muroor | Medium on existence; Low on details |
| History reports | "Mojaz" vehicle-history reports are a paid commercial service. Price NOT VERIFIED. | mojaz.sa | Medium |
| Odometer fraud | Treated as commercial fraud under the Anti-Commercial Fraud Law (نظام مكافحة الغش التجاري, Royal Decree M/19 of 23/4/1429H). Ministry statements cite up to 3 years' imprisonment and fines up to SAR 1 million. | mc.gov.sa; laws.boe.gov.sa | Medium |

#### What it means for Muwakkil

- **No car-broker licence was found. That is a NOT FOUND, not a confirmed "no".** The search budget ended before it could be tested.
- **If the Absher sale flow works as recalled, the state already solves "safe payment plus title transfer" for cars for a small fee** (analysis). Muwakkil's value must therefore be *search and vetting*, not transaction safety.
- **The reward or fee has to be paid for a search service.** That is harder to make conditional on "deal completed" unless Muwakkil can see the Absher transfer.
- **Regulatory risk is mainly generic** — commercial registration, anti-concealment, consumer protection, VAT — and is rated Low–Medium.

#### Confidence and what to verify

- **Confidence:** Low–Medium overall; nothing here was checked against a live source.
- **Verify with a lawyer:** L6 (any licence, activity code or prohibition for a person who finds a used car for a fee without taking title) and L8 (platform liability for tampered odometers).
- **Verify on official sites:** Absher sale mechanics and fees; Mojaz pricing; the activity code.

---

### 4.3 Car plates

#### What the evidence says

Live search did not run. **RECALL — UNVERIFIED:** distinctive plates are sold by the General Department of Traffic through electronic auctions on Absher. Plate ownership can be transferred between persons through Muroor/Absher services, subject to fees and conditions. Whether a private party may lawfully charge a finder's fee for introducing a plate seller, and the applicable transfer fees, were **NOT FOUND**.

#### What it means for Muwakkil

Because the asset is issued by the state and can change hands only through a state channel, the legality of private brokerage is unknown. The research rates this Medium–High uncertainty and recommends **excluding plates from any pilot until a lawyer confirms**.

#### Confidence and what to verify

- **Confidence:** Low; no source retrieved.
- **Verify with a lawyer:** L7 (is private brokerage of plate transfers lawful, and may a platform advertise "wanted" plates and take a fee).

---

### 4.4 Spare parts

#### What the evidence says

Live search did not run. **RECALL — UNVERIFIED:** parts are subject to SASO technical regulations and conformity checks (SABER) at import. Selling counterfeit or non-conforming parts falls under the Anti-Commercial Fraud Law (M/19 of 1429H), which penalises anyone who deceives, sells, or *possesses with intent to sell* adulterated goods.

No source was found on whether a platform that merely introduces a buyer to a parts sourcer shares that liability. One law-firm blog reads the E-Commerce Law as not expressly making a platform liable for sellers' obligations [D-S29].

#### What it means for Muwakkil

A platform that *curates*, *guarantees* or *takes payment for* the goods moves closer to being a seller. The research rates the risk Low–Medium for a pure introducer.

#### Confidence and what to verify

- **Confidence:** Low–Medium; RECALL plus one law-firm blog rated Low–Medium.
- **Verify with a lawyer:** L8 (liability for counterfeit or non-conforming parts, especially where the platform takes a success fee, and which terms and takedown practices reduce it).

---

### 4.5 Jewellery and gold

#### What the evidence says

Live search did not run. **RECALL — UNVERIFIED:**

- The Precious Metals and Gemstones Law (نظام المعادن الثمينة والأحجار الكريمة; original Royal Decree M/42 of 1403H) requires a Ministry of Commerce licence to trade in precious metals. Hallmarking and karat rules apply. A replacement law was reportedly approved in 2025 — NOT VERIFIED.
- Under the Anti-Money Laundering Law (Royal Decree M/20 of 1439H), dealers in precious metals and stones are "designated non-financial businesses" for cash transactions at or above a threshold (recalled as SAR 50,000), supervised by the Ministry of Commerce.
- Whether an online *introducer* counts as a "dealer" was NOT FOUND.

#### What it means for Muwakkil

Given the high ticket size, the exposure to fraud and how the activity would look from an AML point of view, the research rates the risk **High** for a reward-brokerage app and treats gold/jewellery as a poor fit for a pilot.

#### Confidence and what to verify

- **Confidence:** Low; High uncertainty until a lawyer confirms whether an introducer is caught.
- **Verify with a lawyer:** L12.

---

### 4.6 E-Commerce Law and platform duties

#### What the evidence says

| Item | Finding | Source | Label and confidence |
|---|---|---|---|
| The law | E-Commerce Law (نظام التجارة الإلكترونية), Royal Decree M/126 of 7/11/1440H (≈ 10 July 2019); 26 articles; supervised by the Ministry of Commerce; covers platforms that intermediate between a service provider and a consumer | [D-S26] | VERIFIED FACT, High |
| Implementing Regulations | Ministerial Decision 200 of 1441H, approved ≈ 31 January 2020; amended after a November–December 2020 consultation on refunds (refund by the same method the consumer paid) | [D-S27][D-S34] | VERIFIED FACT (issue); REPORTED (amendment), Medium |
| "Intermediary platform" | A website or app providing services that facilitate e-commerce: online advertising, promotion, accepting orders or payment, or any other enabling service | [D-S26][D-S28] | VERIFIED FACT (several secondary extracts), Medium |
| Platform duties | Publish terms of use, users' rights and obligations, data-protection methods, restrictions on use, and a complaints/dispute-handling policy. The Ministry may issue additional platform rules (Implementing Regulations Art. 16(b)) | [D-S26][D-S28] | REPORTED, Medium (the list in the extract was incomplete) |
| Penalties | Warning; fine up to SAR 1,000,000; suspension of e-commerce activity; blocking of the store (Arts 18–19) | [D-S28] | VERIFIED FACT (several secondary sources), Medium |
| Platform liability for sellers | Not expressly imposed by the E-Commerce Law or consumer-protection law, according to one law-firm blog | [D-S29] | REPORTED, Low–Medium |
| Store authentication | Since 29 March 2023 through the Saudi Business Center "Business Platform" (replacing Maroof); free; 5–7 working days. Secondary sources disagree on whether it is mandatory; payment gateways commonly require it | [D-S35][D-S28] | REPORTED, Medium |
| Change expected in 2027 | The E-Commerce Law is said to remain in force only until a new Consumer Protection Law takes effect around late May 2027 | [D-S30] | UNVERIFIED (single law-firm source dated December 2026; could not be corroborated) |
| Consumer cancellation right | RECALL: a consumer may cancel within 7 days of receiving goods, or of contracting for services not yet used, with listed exceptions | laws.boe.gov.sa | UNVERIFIED |
| 2024–26 platform or delivery-app rules | NOT FOUND (a search for 2025–26 amendments returned only 2019–2020 items) | [D-S34] | NOT FOUND |

#### What it means for Muwakkil

- **Muwakkil is an "intermediary platform" and carries direct duties.** It is not a classic online store (no goods, no cart), but it advertises, takes "orders" (requests) and may take payment — squarely within the description.
- **Individual brokers without a commercial registration** would be "practitioners" (ممارس) under the law's two-tier concept, with their own disclosure duties. This point is RECALL.
- **The helpful reading on liability is weak evidence.** The statement that a platform is not expressly liable for sellers comes from a law-firm blog, not a ruling. The same source warns that Ministry platform rules "may impose direct duties that seller terms cannot shift" [D-S29].
- **Check the 2027 change before drafting terms of service.** If the report is right, platform-liability rules could change within the first year of operation.

#### Confidence and what to verify

- **Confidence:** High that the law exists and covers platforms; Medium on the list of duties; Low on the liability reading and on the 2027 change.
- **Verify with a lawyer:** L13 (what the reported 2027 Consumer Protection Law changes) and L8 (liability).
- **Verify against the official text:** the platform article of the Implementing Regulations; the cancellation right.

---

### 4.7 Payments and holding customer money (SAMA)

#### What the evidence says

**The instruments.** The Law of Payments and Payment Services (نظام المدفوعات وخدماتها), Royal Decree M/26 (1443H). Its Implementing Regulations were issued by SAMA, are shown as in force from 13 June 2023 in the SAMA Rulebook, and were announced in July 2023. They replaced the January 2020 Payment Services Provider Regulations [D-S17][D-S18][D-S19][D-S20]. VERIFIED FACT, Medium–High.

**What could and could not be established.**

- The Implementing Regulations define "relevant payment services" (Art. 6) and list exclusions (Art. 7). A secondary compliance site reports 17 exclusions, including cash-only payments, commercial agents, technical service providers, limited-network instruments and intra-group payments [D-S20]. REPORTED, Medium.
- **The "commercial agent" wording**, as extracted from the SAMA Rulebook: payment "made from the Payer to the Payee through a commercial agent authorized via an agreement to negotiate or conclude the sale or purchase of goods or services on behalf of any person" [D-S17]. One search extract presented this clause as if it were in the list of *licensable* activities; another secondary source places it among the *exclusions*. The Rulebook could not be opened to settle which. **Unresolved.**
- "Limited network" providers must register with SAMA and notify it when volumes exceed a threshold [D-S17].
- **Penalties (Law Art. 12):** warning, temporary suspension, fine up to SAR 25 million, revocation, "without prejudice to any harsher penalty in another law" [D-S18].
- SAMA separately licenses "digital brokerage", but that means brokerage for *finance companies* under the Finance Companies Control Law, not goods marketplaces [D-S36]. The two should not be confused.
- No SAMA guidance on marketplaces or escrow was found. The only marketplace-specific analysis that surfaced concerns UK law [D-S37] and is not authority in Saudi Arabia.

**Payment products sold to marketplaces.** Moyasar and Tap both market sub-merchant onboarding, split payments, commission deduction and payouts for marketplaces in Saudi Arabia. Tap reportedly requires separate marketplace approval [D-S21][D-S22]. Whether these products support a conditional hold ("release on deal completion") for individual brokers without a commercial registration was NOT FOUND.

**Gateway fees.**

| Provider | mada | Cards | Fixed / monthly | Source quality |
|---|---|---|---|---|
| Telr | 1% | 2.60–3% + SAR 1 | Tiered plans | Official pricing page extract [D-S24] — Medium–High |
| Moyasar | Not published | Not published | — | Official FAQ says contact sales [D-S23]; third-party guesses of 2.5–2.9% + ~SAR 1 conflict and are UNVERIFIED |
| Tap | 1% (cap SAR 200) reported | ≈ 2.85% + SAR 0.30 (others say 2.9–3.94% + SAR 1–2) | — | Third-party blogs [D-S25] — Low |
| PayTabs | 1% reported | 2.25% + SAR 1 (or ≈ 2.85% + SAR 0.30) | SAR 49/month plan reported | Third-party [D-S25] — Low |
| HyperPay | Quote-based | 2.75% + SAR 1 reported | SAR 250/month reported | Third-party [D-S25] — Low |
| Al Rajhi POS (benchmark only) | 0.80%, cap SAR 160 | 2.5% + SAR 0.10 (international) | — | Bank schedule extract [D-S25] — Medium; not an online-gateway rate |

#### What it means for Muwakkil

**Why holding the reward in the app is a problem (analysis, not law).** Muwakkil's brokers are service providers being paid a reward by the buyer. If Muwakkil receives the reward into its own account and later pays the broker, it is executing a payment between two third parties and safeguarding client money in the meantime. That is the textbook picture of a payment service.

The commercial-agent wording resembles the equivalent European rule. Under that logic, the exclusion is strongest when the platform acts for *one* side only, with real authority to conclude the contract. A two-sided marketplace acting for both payer and payee is the classic case that falls *outside* it in other jurisdictions [D-S37]. Whether SAMA reads its "on behalf of any person" wording more generously is unknown. So whether a marketplace that takes a buyer's reward, holds it and pays a third-party broker fits any exclusion is **not** established by anything found. UNVERIFIED — Question L4.

**The compliant alternatives.**

| Option | How it works | Regulatory risk | Commercial drawback |
|---|---|---|---|
| **A. Commission-only (never touch principal)** | Buyer pays broker directly (cash or transfer). Muwakkil bills only its own fee through a gateway, to the broker or the buyer. | Lowest — the platform is the merchant for its own service (analysis) | Leakage: once buyer and broker are introduced, nothing forces the fee to be paid. No "money-back" trust feature. Hard to verify that the deal completed. |
| **B. Licensed PSP marketplace product** | Moyasar "Platforms & Marketplaces" (sub-merchants, split at checkout, per-merchant settlement, KYC onboarding) or Tap "Marketplaces" (onboarding, splits, commission deduction, payouts; separate approval) [D-S21][D-S22] | Low–Medium — the funds sit with the licensed PSP. Confirm in the contract that the PSP, not Muwakkil, is the holder. | Brokers must be onboarded and KYC-checked (likely needing a CR or freelance document plus IBAN). Support for a conditional hold or "escrow" NOT FOUND. Fees. |
| **C. Platform collects and pays out from its own bank account** | Muwakkil holds rewards. | High — probably an unlicensed payment service unless an exclusion is confirmed | — |
| **D. SAMA regulatory sandbox** | Test under supervision. | Not practical for a 30-day pilot (analysis); details not retrieved | Time and cost |
| **E. Bank escrow account (حساب ضمان)** | A bank holds the money per transaction. | NOT FOUND for small-ticket consumer marketplaces | — |

Both realistic designs (A and B) avoid Muwakkil touching principal. Option A is the lower-regulatory-risk option (ESTIMATE/analysis).

**Fees are material against an SAR 80 take (ESTIMATE).** If the whole SAR 800 reward flows through cards at about 2.75% + SAR 1, the fee is ≈ SAR 23, which is 29% of Muwakkil's SAR 80 revenue. Through mada at 1% it is ≈ SAR 8 (10%). If only the SAR 80 commission is charged, fees are ≈ SAR 0.8–3.2. Monthly minimums would dominate at pilot volumes.

#### Confidence and what to verify

- **Confidence:** Medium–High that the law and regulations exist and carry the stated penalty; the application to Muwakkil is UNVERIFIED.
- **Verify against the official text:** Arts 6–7 of the Implementing Regulations on `rulebook.sama.gov.sa`, in particular where the commercial-agent clause sits.
- **Verify with a lawyer:** L4 (does collect–hold–pay need a SAMA licence; does the commercial-agent exclusion apply where the platform acts for both sides) and L5 (how to structure a PSP marketplace product so Muwakkil is not deemed to hold or control client money).
- **Verify with PSPs:** written quotes and marketplace-product terms from two providers, including conditional holds and payees without a CR.

---

### 4.8 Commercial registration and licensing — platform and brokers

#### What the evidence says

Live search did not run for most of this topic. **RECALL — UNVERIFIED unless a source ID is shown.**

- **Platform.** It needs a commercial registration with an appropriate activity: online marketplace or e-commerce intermediary and, if property is included, real-estate brokerage/marketing so that a Fal licence can be obtained. A new Commercial Register Law and Trade Names Law took effect in April 2025 (single national CR, annual data confirmation) — RECALL. Store authentication with the Saudi Business Center is free [D-S35]. Exact activity codes and fees were NOT FOUND.
- **Brokers — real estate.** Fal licence (individual or establishment); Saudi nationals for brokerage roles [D-S8][D-S15].
- **Brokers — other categories.** RECALL: Saudis can operate under the MHRSD freelance document (وثيقة العمل الحر) for listed professions, or under a CR. Marketing and sales-type professions exist on the list; a specific "vehicle broker" profession was NOT FOUND. Non-Saudis cannot hold a freelance document and may work only for their sponsor or employer. An expatriate earning rewards on Muwakkil in his own name is likely working outside his permitted status.
- **Anti-Concealment Law** (نظام مكافحة التستر, Royal Decree M/4 of 1/1/1442H). RECALL: penalties of up to 5 years' imprisonment and SAR 5 million. The core offence is enabling a non-Saudi to carry on an economic activity he is not licensed for. The real-estate press explicitly links brokerage Saudization to concealed expatriate operators [D-S15].

#### What it means for Muwakkil

- **Non-Saudi individual brokers create anti-concealment and labour-law exposure for the platform** (RECALL).
- The realistic state of the used-car, parts and electronics trades is a supply side that is largely expatriate "samasra" (informal middlemen) working informally. A marketplace built on that supply would be built on non-compliant supply. This pattern is documented for real estate [D-S15]; elsewhere it is assumed, not evidenced.
- A compliance gate (Saudi nationals or CR-holding establishments only) may therefore exclude much of the supply that makes a marketplace liquid.

#### Confidence and what to verify

- **Confidence:** Low–Medium; almost entirely RECALL.
- **Verify with a lawyer:** L10 (can Saudi finders earn rewards under a freelance document and under which profession code; can expatriates participate at all; which onboarding checks protect the platform) and L6 (activity codes for vehicles).
- **Verify on official sites:** mc.gov.sa, hrsd.gov.sa / freelance.sa, business.sa.

---

### 4.9 VAT and tax (ZATCA)

#### What the evidence says

**Searched and found — the "deemed supplier" rule for electronic marketplaces (a 2025–2026 change)** [D-S38].

| Point | Finding | Label and confidence |
|---|---|---|
| Instrument | ZATCA Board decision amending the VAT Implementing Regulations (April 2025). Most amendments effective 18 April 2025. The changes to Art. 47(3) are effective **1 January 2026**. Related publication in the Official Gazette on 29 December 2025 | REPORTED by PwC, KPMG, DLA Piper, Alvarez & Marsal, Grant Thornton — Medium–High |
| Scope | Two deemed-supplier cases: (i) non-resident suppliers of electronic services; (ii) from 2026, platforms facilitating supplies of goods or services by **resident suppliers who are not registered for VAT** | REPORTED, Medium–High |
| Guidance | ZATCA "Guideline for Persons Liable to Pay Tax in Special Cases (Deemed Suppliers)", issued 25 December 2025. Operators must verify each supplier's VAT and residency status, keep records, and adjust contracts and invoicing | REPORTED (an official guideline exists on zatca.gov.sa), Medium–High |
| Carve-outs | A platform is generally not a deemed supplier where it only processes payments or provides advertising/listing services; or where the underlying supplier is clearly identified, contracts directly, and the marketplace does not control terms, pricing, payment or complaints | REPORTED (secondary summaries; the exact wording was not read), Medium |

"Deemed supplier" means the tax authority treats the marketplace as if it had supplied the broker's service itself, so the marketplace owes the VAT on the whole amount.

**Not searched — RECALL, UNVERIFIED:**

- VAT is 15% (since 1 July 2020). Registration is mandatory when annual taxable supplies exceed SAR 375,000, and voluntary from SAR 187,500.
- Muwakkil's commission is a taxable supply of services. Once registered, it must issue e-invoices (Fatoora). Phase 1 (generation) applies to all VAT-registered resident taxpayers. Phase 2 (integration) has been rolled out in revenue-threshold "waves" through 2025–2026, reaching progressively smaller taxpayers. Below the registration threshold, neither VAT nor e-invoicing applies.

#### What it means for Muwakkil

- **VAT is not a pilot issue.** The rule only bites on a VAT-registered marketplace. ESTIMATE: SAR 375,000 ÷ SAR 80 ≈ 4,690 completed paid deals a year before mandatory registration.
- **The design choice still matters now** (analysis). A pure introduction or listing board that never sets terms or touches payment sits near the carve-out. A platform that collects, holds and releases rewards and decides disputes sits near the centre of the rule. Muwakkil's planned features — collecting the reward, holding it, and deciding whether the deal completed — are precisely "control of payment and complaints".
- **At scale it could wreck the unit economics.** ESTIMATE: 15% of an SAR 800 reward is SAR 120 if the reward excludes VAT, or SAR 104 if the reward includes VAT (800 × 15/115). In both cases that is more than the SAR 80 fee.

#### Confidence and what to verify

- **Confidence:** Medium–High that the rule exists and took effect on 1 January 2026; its application to Muwakkil is uncertain. The thresholds and e-invoicing points are RECALL.
- **Verify against the official text:** amended Art. 47(3) and the ZATCA guideline on `zatca.gov.sa`. Neither was read.
- **Verify with a lawyer or tax adviser:** L9.

---

### 4.10 Personal data (PDPL) and marketing messages (WhatsApp/SMS)

#### What the evidence says

| Item | Finding | Source | Label and confidence |
|---|---|---|---|
| Regulator | SDAIA supervises the PDPL and its implementing regulations | [D-S32] | VERIFIED FACT, High |
| Enforcement | SDAIA has issued penalty decisions (fines and warnings) for: not notifying a breach within 72 hours of becoming aware of it; direct marketing without explicit consent; not appointing a DPO where the conditions apply | [D-S31][D-S32] | REPORTED (two national newspapers, 2025–2026), Medium–High |
| Fines | Up to SAR 5 million | [D-S33] | REPORTED (PwC), Medium |
| Breach definition | Any incident leading to disclosure, destruction or unlawful access to personal data, intentional or not (Implementing Regulations) | [D-S31] | REPORTED, Medium |
| Law reference and dates | RECALL: Royal Decree M/19 of 9/2/1443H, amended by M/148 of 5/9/1444H; in force 14 September 2023; compliance grace period ended 14 September 2024 | sdaia.gov.sa | UNVERIFIED |
| Cross-border transfer | RECALL: permitted only under the Regulation on Personal Data Transfer outside the Kingdom (adequacy, or safeguards such as standard contractual clauses, or narrow exceptions), with a transfer risk assessment in some cases. Hosting on a cloud region outside Saudi Arabia is a "transfer" | dgp.sdaia.gov.sa | UNVERIFIED |
| Controller registration | RECALL: registration in the National Register of Controllers (National Data Governance Platform) is mandatory for certain controllers (public entities; those whose main activity is personal-data processing; those processing sensitive data). Whether Muwakkil is caught is unclear | dgp.sdaia.gov.sa | UNVERIFIED |
| Marketing messages | RECALL: CST anti-spam rules require prior consent/opt-out and registered sender names for promotional SMS. The PDPL separately requires consent for direct marketing (enforced — see above) | cst.gov.sa | UNVERIFIED |

#### What it means for Muwakkil

- **Enforcement is real, not theoretical.**
- **Muwakkil's core flow is a disclosure of personal data to third parties.** The requester's phone number, location, budget and (for property and cars) financial capacity go to several outside brokers, who themselves become controllers of that data once they receive it.
- **Consent language, a privacy policy and a broker-side data-use undertaking are non-optional even for a pilot.** Specifically, Muwakkil needs:
  - explicit consent at the moment of the request, naming the category of recipients;
  - a privacy policy;
  - masked contact details or in-app chat until the requester accepts an offer;
  - broker terms that prohibit reusing the data or marketing to the customer;
  - a breach-response procedure built around the 72-hour clock;
  - a decision on hosting inside Saudi Arabia.
- **WhatsApp/SMS blasts to brokers or past users** fall into the category already being fined (direct marketing without explicit consent).

#### Confidence and what to verify

- **Confidence:** High on who the regulator is; Medium–High on enforcement; the law dates, transfer rules, registration rules and CST rules are RECALL.
- **Verify with a lawyer:** L11 (registration and DPO; lawful basis and consent wording for disclosure to several brokers; hosting outside the Kingdom).
- **Verify on official sites:** sdaia.gov.sa, dgp.sdaia.gov.sa, cst.gov.sa.

---

### 4.11 Consumer protection and disputes

#### What the evidence says

Live search did not run. **RECALL — UNVERIFIED:**

- Ministry of Commerce consumer complaints (the بلاغ تجاري app and call centre 1900) handle complaints against *commercial establishments*. They are a reputational and enforcement risk for the platform rather than a remedy between a requester and an individual broker.
- The Ministry of Justice service "Taradhi" (تراضي) offers free online conciliation; a signed conciliation record is enforceable.
- Commercial courts hear disputes between merchants. A consumer's claim against an individual who is not a merchant would normally go to the general courts. For SAR 500–5,000, the cost and time of litigation exceed the amount.
- The SCCA offers expedited and online procedures for small claims. Its fee schedule was NOT FOUND and is almost certainly uneconomic at SAR 500–5,000.

#### What it means for Muwakkil

**Practical conclusion (analysis).** For rewards of SAR 500–5,000, the only workable dispute mechanism is contractual and inside the platform: clear definitions of "success"; captured evidence (chat, Absher transfer confirmation, invoice); a platform decision rule; and a lever to refund or withhold money.

That lever works only if a licensed PSP holds the money (Option B). Under commission-only (Option A), the platform has no lever at all over the reward.

#### Confidence and what to verify

- **Confidence:** Low–Medium; entirely RECALL.
- **Verify with a lawyer:** L14 (which forum has jurisdiction over a SAR 500–5,000 dispute, and whether platform terms can validly impose an in-app binding decision or SCCA online arbitration on consumers).
- **Verify on official sites:** mc.gov.sa, moj.gov.sa (Taradhi), sadr.org (SCCA).

---

### 4.12 Liability and verification tools

#### What the evidence says

- **Terms.** Publish the E-Commerce Law disclosures (identity, CR, contact details, terms, complaints policy) [D-S26][D-S28]. Position the platform as an intermediary, not a party to the deal. Give no warranty of goods or title. Have the broker warrant his licences and lawful status. Gate each category on the licence it requires. **Limit:** [D-S29] warns that Ministry platform rules "may impose direct duties that seller terms cannot shift".
- **Fal verification.** REGA provides a public e-service to query the status and data of an advertising licence [D-S12]. REGA brokerage licences are issued through REGA e-services [D-S8]. A machine interface (API) for Fal verification was NOT FOUND. Manual lookup is feasible for a pilot.
- **Nafath and commercial-register verification.** RECALL — UNVERIFIED: Nafath (the national digital identity) is available to private entities through commercial integrators; pricing is not public. Commercial-register data is available through the Ministry of Commerce "Wathq" APIs in tiered packages. Costs NOT FOUND.

#### What it means for Muwakkil

- Terms of use can position Muwakkil as an intermediary, but they are not a complete shield.
- **Marketing Muwakkil as guaranteeing the item, the price or the broker** moves it from intermediary towards seller or guarantor. That undermines the liability position described in [D-S29] and invites Ministry of Commerce complaints.
- For a pilot, licence and identity checks can be done by hand.

#### Confidence and what to verify

- **Confidence:** Medium on the disclosure duties; Low–Medium on the liability position; verification-tool details are RECALL.
- **Verify with a lawyer:** L8.
- **Verify with providers:** Nafath integrator pricing; Wathq package pricing.

---

### 4.13 Advertising and influencers

#### What the evidence says

Live search did not run. **RECALL — UNVERIFIED:** individuals who advertise for payment on social media need a "Mawthooq" (موثوق) licence from the General Authority of Media Regulation (formerly GCAM). The recalled fee is SAR 15,000 for three years, mandatory since October 2022. Advertisers are expected to contract only with licensed individuals.

For property, any advertisement must additionally carry a REGA advertising licence held by a Fal-licensed broker [D-S12][D-S13].

#### What it means for Muwakkil

- Paid promotion through unlicensed individuals is a red flag (RECALL).
- Muwakkil's own social posts about specific properties would need a REGA advertising licence.
- The pilot design uses no paid influencers.

#### Confidence and what to verify

- **Confidence:** Low–Medium for Mawthooq (RECALL; fee NOT VERIFIED); Medium–High for the property advertising rule.
- **Verify on the official site:** gamr.gov.sa.

---

## 5. Red flags

These are the features that could make the **current** model unlawful or force a redesign. The list and its order are from the research file.

**About the severity column.** The research file did not rate each red flag separately. Where it rated the underlying sector or issue, that rating is used and named. Where it gave no rating, the entry says so and gives the editor's reading, marked as such; it is a judgement, not a finding.

| # | Red flag | Severity | Source and label |
|---|---|---|---|
| 1 | **Open real-estate requests answered by unlicensed finders** — unlicensed brokerage (Law Arts 18–19; up to SAR 200,000). | **High** (real-estate sector rating) | [D-S3] |
| 2 | **Platform share of a real-estate reward without a Fal licence or REGA platform registration** — likely participation in brokerage and operation of an unlicensed real-estate platform. | **High** (real-estate sector rating) | [D-S6][D-S7][D-S12] |
| 3 | **Real-estate rewards agreed in-app without a written brokerage contract deposited with REGA** — unenforceable (Art. 7) and a registration breach. | **High** (real-estate sector rating) | [D-S5] |
| 4 | **Any property advertising without a REGA advertising licence** — including broker replies that contain listings, and Muwakkil's own social posts about properties. May 2026 regulation. | **High** (real-estate sector rating) | [D-S12][D-S13] |
| 5 | **Non-Saudi responders.** In real estate: a Saudization breach. In all categories: anti-concealment and work-status risk. | **High** in real estate. Other categories: not rated in the research; the point is RECALL | [D-S15]; RECALL for other categories |
| 6 | **Holding the reward in Muwakkil's own account "until the deal completes"** — probably a regulated payment service; fine up to SAR 25 million. | **High** (payments rating "High if self-held") | [D-S17][D-S18] |
| 7 | **Paying out to brokers from the platform's own balance** (wallets, credits redeemable for cash) — the same issue; stored value can also raise e-money questions (analysis). | **High** (same issue as 6) | Analysis; same issue as flag 6 |
| 8 | **Broadcasting requesters' phone numbers to many brokers without explicit, specific consent; WhatsApp/SMS blasts to brokers or past users** — PDPL disclosure and direct-marketing violations that are already being fined. | **Medium** (personal-data rating), with active enforcement | [D-S31][D-S32] |
| 9 | **Hosting outside Saudi Arabia without a transfer basis** — PDPL cross-border rules. | **Medium** (personal-data rating) | RECALL |
| 10 | **Gold/jewellery requests** — licensing plus AML. **Car-plate requests** — legality of private brokerage unknown. | Gold/jewellery: **High**. Plates: **Medium–High (unknown)** | RECALL |
| 11 | **Marketing the platform as guaranteeing the item, the price or the broker** — moves the platform from intermediary towards seller/guarantor, undermining its liability position and inviting Ministry of Commerce complaints. | Not rated in the research. Editor's reading: **Medium** | [D-S29] |
| 12 | **Paid influencer promotion through unlicensed individuals** — Mawthooq. | Not rated in the research. Editor's reading: **Low–Medium**; easy to avoid | RECALL |
| 13 | **Relying on the E-Commerce Law framework beyond May 2027** without checking the reported new Consumer Protection Law. | Not rated in the research. Editor's reading: **Medium**; a timing risk resting on a single unverified source | [D-S30] UNVERIFIED |
| 14 | **VAT deemed-supplier exposure once registered.** From 1 January 2026 a marketplace facilitating services by unregistered resident suppliers can be liable for VAT on the whole supply, especially if it controls payment and complaints. | Not a pilot issue; described in the research as able to "wreck the scaled unit economics". Editor's reading: **Low for the pilot, High at scale** | [D-S38] |

---

## 6. Questions for a Saudi lawyer

The questions are reproduced from the research file with their original numbers. "Why it matters" and "Decision it blocks" are one-line summaries of the research's own reasoning.

**L1.** Under the Real Estate Brokerage Law (M/130) and its Implementing Regulations, may an entity that does not hold a Fal licence lawfully receive a fee calculated as a percentage of a licensed broker's commission/reward for introducing the client? If Muwakkil holds an establishment Fal licence, does that cure it (as co-brokerage under Art. 8)?
- *Why it matters:* no text was found allowing an unlicensed party to share a brokerage commission; this is the clearest red flag in the current model.
- *Decision it blocks:* whether Muwakkil can ever earn from real estate, and whether it must itself hold a Fal licence to do so.

**L2.** Is a *buyer's/tenant's request* published on an app a "real-estate advertisement" under the 2026 Marketing and Advertising Regulation (Board Decision 2/35/M/26) requiring an ad licence? Is the app an "electronic real-estate platform" that must register and link with REGA even if it shows no property listings?
- *Why it matters:* the advertising licence's data fields describe a specific property, which a request lacks; nothing found settles the point.
- *Decision it blocks:* whether a request-only property feature can exist without platform registration, technical linkage and per-advertisement licences.

**L3.** Is a flat finder's reward (e.g., SAR 2,000 for locating a rental) a "commission" subject to Art. 14 and to the written, REGA-deposited brokerage contract requirement of Art. 7? Can that contract be generated and deposited through an API on the user's behalf, and by whom?
- *Why it matters:* an undeposited brokerage contract cannot be relied on, and sources conflict on whether 2.5% is a default or a ceiling.
- *Decision it blocks:* the pricing and paperwork design of any future real-estate vertical.

**L4.** Under the Law of Payments and Payment Services (M/26) and SAMA's Implementing Regulations (Arts 6–7), does a marketplace that (i) collects a buyer's reward, (ii) holds it pending completion, and (iii) pays it to a third-party broker less commission need a SAMA licence? Does the commercial-agent exclusion apply where the platform acts for both sides?
- *Why it matters:* this is the second structural risk; the fine is up to SAR 25 million, and the research could not even establish whether the commercial-agent clause is an exclusion or a licensable activity.
- *Decision it blocks:* whether Muwakkil may ever receive money that is destined for someone else; the whole money-flow design.

**L5.** If a SAMA-licensed PSP's marketplace product (e.g., sub-merchant split settlement) is used, what contractual wording and fund-flow structure ensure Muwakkil is *not* deemed to hold or control client money? May the PSP delay settlement on Muwakkil's instruction (conditional release), and does that instruction itself amount to a payment service?
- *Why it matters:* Option B is the research's realistic route to a "money held until completion" feature, and support for conditional holds was NOT FOUND.
- *Decision it blocks:* whether to build on a PSP marketplace product at scale.

**L6.** For vehicles: is there any Ministry of Commerce / Transport General Authority / Muroor licence, activity code or prohibition applying to a person who, for a fee, finds a used car for a buyer without taking title? What ISIC-4 activity must the platform and the individual finder hold?
- *Why it matters:* "no car-broker licence" is an unverified recall, not a confirmed finding; the used-car sector was never searched.
- *Decision it blocks:* the launch of any used-car service, including the recommended pivot.

**L7.** For distinctive number plates: is private brokerage of plate transfers lawful, and may a platform advertise "wanted" plates and take a fee?
- *Why it matters:* plates are state-issued and transferable only through a state channel; the legality of private brokerage is unknown.
- *Decision it blocks:* whether plates can ever be a category. Until answered, plates stay out.

**L8.** Does the Anti-Commercial Fraud Law or the E-Commerce Law expose an intermediary platform to liability for counterfeit/non-conforming parts or tampered odometers supplied by a broker it introduced, particularly where the platform takes a success fee? What terms and takedown practices mitigate this?
- *Why it matters:* the only reassurance found is a law-firm blog, and curating, guaranteeing or taking payment moves the platform closer to being a seller.
- *Decision it blocks:* the wording of terms and marketing claims, and how much vetting Muwakkil can promise.

**L9.** VAT: is Muwakkil's supply (a) only its commission to the broker, or (b) under amended Art. 47(3) of the VAT Implementing Regulations (effective 1 Jan 2026) and ZATCA's Dec 2025 deemed-supplier guideline, the whole brokerage service to the buyer? Which specific features (collecting the reward, conditional release, dispute decisions, setting the commission) take the platform out of the listing/payment-processing carve-out? What must the invoice chain look like when the broker is an unregistered individual?
- *Why it matters:* if Muwakkil is a deemed supplier, VAT on the whole reward (≈ SAR 104–120 on SAR 800) exceeds its SAR 80 revenue.
- *Decision it blocks:* the scaled business model and which trust features to build; not the pilot, which is below the (recalled) registration threshold.

**L10.** Can individual Saudi finders lawfully earn rewards under a freelance document (which profession code?) and can expatriates lawfully participate at all? What onboarding checks protect the platform from Anti-Concealment Law liability?
- *Why it matters:* the recalled penalties are up to 5 years' imprisonment and SAR 5 million, and much informal supply may be expatriate.
- *Decision it blocks:* who may be on the supply side, and the onboarding checklist.

**L11.** PDPL: is Muwakkil required to register in the National Register of Controllers and/or appoint a DPO? What is the lawful basis and consent wording for disclosing a requester's contact data to multiple brokers? May the service be hosted outside KSA?
- *Why it matters:* SDAIA is already fining for marketing without explicit consent and for missing DPO appointments.
- *Decision it blocks:* the consent screen and privacy policy, the hosting choice, and whether registration or a DPO is needed before launch.

**L12.** Precious metals: does introducing buyers to gold/jewellery sellers for a fee require a precious-metals licence or trigger AML obligations for the platform?
- *Why it matters:* the sector is rated High risk on unverified recall.
- *Decision it blocks:* whether gold/jewellery can ever be a category. Until answered, it stays out.

**L13.** What changes will the reported new Consumer Protection Law (said to take effect ≈ May 2027) make to intermediary-platform obligations and liability, and should terms be drafted to it now?
- *Why it matters:* platform-liability rules could change within the first year of operation; the report rests on a single unverified source.
- *Decision it blocks:* when and how to draft the terms of service.

**L14.** Which forum has jurisdiction over a SAR 500–5,000 dispute between a consumer and an individual broker introduced by the platform, and can platform terms validly impose in-app binding determination or SCCA online arbitration on consumers?
- *Why it matters:* at these amounts litigation costs more than the claim, so the in-platform mechanism is the only practical one.
- *Decision it blocks:* the dispute and refund policy.

**Which questions to ask first.** The research file gives two different shortlists: the pilot stack names **L4, L6, L10 and L11** for one fixed-fee consultation before launch; the gaps list names a fixed-fee opinion on **L1–L4**. For a pilot that excludes real estate, L1–L3 do not block launch.

---

## 7. Minimum compliance stack

### 7.1 For a 30-day pilot

This design aims to avoid the red flags rather than license around them.

| Element | Choice | Official fee found |
|---|---|---|
| Categories | Used cars, spare parts, electronics only. **Exclude** real estate (unless responders are Fal-verified *and* L1–L3 are answered), gold/jewellery, and plates | — |
| Entity | Existing commercial registration with e-commerce activity; authenticate the app with the Saudi Business Center | Authentication free [D-S35]; CR fee NOT FOUND |
| Money flow | Option A: no principal through the platform. Charge only the platform fee through a standard gateway, or invoice brokers manually. No wallet, no stored balance | Gateway: Telr publishes mada 1%, cards 2.60–3% + SAR 1 [D-S24]; others unpublished |
| Brokers | Saudi nationals or CR-holding establishments only. Collect ID/CR and IBAN. Written broker terms: lawful status, no reuse of customer data, no counterfeit goods | — |
| Data | Explicit consent screen at request time; privacy policy; masked phone or in-app chat until the requester accepts an offer; hosting inside Saudi Arabia if feasible; breach log and 72-hour procedure | — |
| Disclosures | E-Commerce Law disclosures; "intermediary only" terms; complaints channel and decision rule | — |
| Marketing | No paid influencers; no unsolicited SMS/WhatsApp | — |
| VAT | Below thresholds: do not charge VAT; keep records | — |
| Legal | One fixed-fee consultation covering L4, L6, L10 and L11 before launch | NOT FOUND |

### 7.2 For a scaled business

| Element | Requirement | Official fee found |
|---|---|---|
| Real estate | Establishment Fal brokerage licence plus Fal platform licence; REGA technical linkage; Fal verification of every responder; brokerage contracts deposited on the REGA platform; advertising licences; Saudi-only brokerage staff | Fal establishment SAR 1,000/yr; individual SAR 300/yr [D-S8]; platform-licence fee NOT FOUND |
| Payments | Licensed PSP marketplace product with sub-merchant KYC and split settlement (Option B), documented so that the PSP holds the funds; or SAMA licensing if self-held (not realistic for this founder) | Fees by quote; fines for unlicensed activity up to SAR 25 million [D-S18] |
| Data | PDPL programme: registration/DPO if required, records of processing, transfer mechanism, processor contracts, breach response | Fines up to SAR 5 million [D-S33] |
| Tax | VAT registration at SAR 375,000 (RECALL); Fatoora e-invoicing integration; structure the platform to stay inside the deemed-supplier carve-out, or price in 15% on the full reward [D-S38]; verify and record each broker's VAT and residency status | Thresholds NOT VERIFIED |
| Identity / KYC | Nafath-based identity verification; Wathq CR checks; REGA licence checks | Costs NOT FOUND |
| Consumer law | Re-paper terms for the reported 2027 Consumer Protection Law | — |
| Advertising | Mawthooq-licensed influencers only; REGA advertising licences for property | Recalled SAR 15,000 / 3 years — NOT VERIFIED |

### 7.3 What this means for the recommended pivot (prepaid flat fee, used cars, Riyadh, WhatsApp-first)

**Important limit.** The research examined the *current* model: an open marketplace, a reward owed to an independent broker, and a 10% platform share. It did not examine a managed buying-agent service (وكيل شراء) with a prepaid flat fee. The points below are only the implications that follow from the research's findings. Where the research does not settle a point, it is marked as a question for the lawyer.

| Feature of the pivot | What follows from the research | What the research does not settle — ask the lawyer |
|---|---|---|
| **Prepaid flat fee paid to Muwakkil for its own service** | The payments problem identified in the research is specific: Muwakkil receiving a buyer's reward into its own account and later paying a third-party broker, which is "executing a payment between two third parties and safeguarding client money in the interim". The research's lowest-risk design (Option A) is Muwakkil charging only its own fee through an ordinary gateway as merchant for its own service (analysis, not law). A fee that is Muwakkil's own revenue for Muwakkil's own service is closer to Option A than to Option C. | The research did not analyse a *prepaid* fee. It does not say whether the position changes if (a) part of the prepaid fee is passed on to an outside finder, which would again mean customer money reaching a third party through Muwakkil; or (b) the fee is refundable depending on the outcome. Put both to the lawyer alongside L4. |
| **Refunds of the prepaid fee** | Two findings bear on refund terms: the recalled 7-day consumer right to cancel services not yet used (RECALL, UNVERIFIED), and the reported rule that refunds go back by the same method the consumer paid [D-S34] (REPORTED). | How these apply to a service that starts as soon as the fee is paid was not examined. No numbered question covers it; add it to the consultation. |
| **Never handling the car price** | The research's net assessment is that nothing found makes the non-real-estate model unlawful per se, "provided Muwakkil never holds principal and brokers are legally able to trade". If the Absher vehicle-sale flow works as recalled (RECALL), the price moves between buyer and seller through a state channel. The pivot should therefore not collect the car price or a deposit. | The commercial-agent clause describes an agent "authorized … to negotiate or conclude the sale or purchase of goods or services on behalf of any person" [D-S17], which is close to what a buying agent does. The research could not establish whether that clause is an exclusion or a licensable activity. It must not be relied on. It matters only if Muwakkil ever handles purchase money (L4). |
| **Used cars only** | No dedicated car-broker licence is known to the analyst (RECALL, Low–Medium); risk is rated Low–Medium (uncertain). L6 describes this service almost exactly: finding a used car for a buyer, for a fee, "without taking title". Trading in cars is a different matter: the sector table notes a CR/showroom licence "if trading". | **L6 is the blocking question for the pivot**: any licence, activity code or prohibition, and which activity the business must hold. Nothing about used cars was verified against a live source. |
| **Managed service instead of an open marketplace** | (1) **Data.** If requests are no longer broadcast to many brokers, the disclosure part of red flag 8 shrinks to whichever third parties actually receive the customer's details. Consent is still needed for those. (2) **Liability.** The research's protective position rests on "intermediary, not a party" terms. A buying agent is a party to a service contract with the customer, and the research warns that curating, guaranteeing or taking payment moves a platform closer to being a seller. The "intermediary only" terms in the pilot stack therefore do not fit the pivot as written. (3) **Complaints.** Ministry of Commerce complaint channels handle complaints against commercial establishments (RECALL); in a managed service Muwakkil is that establishment. (4) **Outside finders.** If any are used, the pilot rule still applies: Saudi nationals or CR-holding establishments only (anti-concealment point is RECALL). | Liability of a paid buying agent for a car later found to have a tampered odometer or hidden defect was not analysed; re-ask L8 for the managed model. Who may lawfully do the finding work, and under what document, is L10. Whether the VAT deemed-supplier rule is engaged at all when Muwakkil itself is the supplier of the service was not analysed (L9); in any case the rule bites only once Muwakkil is VAT-registered (threshold RECALL). |
| **Riyadh only** | The research contains no city-level rule. Everything in this document is national. The only Riyadh-specific item is a gap: the Riyadh-only count of Fal licences was NOT FOUND, which matters only for the later real-estate option. | — |
| **WhatsApp-first** | SDAIA is already penalising direct marketing without explicit consent [D-S31][D-S32]. The pilot rule "no unsolicited SMS/WhatsApp" applies in full. Consent wording, a privacy policy and a breach procedure are still needed even without an app. The research's "masked phone or in-app chat" safeguard is not available in the same form on WhatsApp, so consent has to be obtained before a customer's number is passed to anyone. | The research's e-commerce analysis is written for a "site/app". Whether a service run over WhatsApp is an "intermediary platform" or an e-commerce service provider, and which disclosures it must publish and where, was not examined. Whether keeping customer conversations in WhatsApp counts as a transfer of personal data outside the Kingdom was not examined either; the only related point is the recall that hosting on a non-Saudi cloud region is a "transfer". Add both to L11. |
| **Promising a result** | Red flag 11 applies directly: marketing Muwakkil as guaranteeing the item, the price or the seller undermines its liability position and invites complaints. Odometer tampering is prosecuted as commercial fraud (RECALL). | What a buying agent may safely promise is part of L8. |
| **Solo founder, part-time, SAR 3,000 test budget** | Costs the research could and could not price: store authentication is free [D-S35]; the CR fee was NOT FOUND; the lawyer's fixed fee was NOT FOUND; Telr publishes mada 1% and cards 2.60–3% + SAR 1 [D-S24]; monthly gateway plans are reported at SAR 49 (PayTabs) and SAR 250 (HyperPay) by low-confidence third-party sources [D-S25]; the research expects monthly minimums to dominate at pilot volumes. The pilot stack assumes an **existing** commercial registration. | Whether the founder has a suitable CR, or could operate under a freelance document (RECALL; no "vehicle broker" profession was found), is not established (L6, L10). The legal consultation is the largest unpriced item against the budget. |
| **Real estate as a later, licence-gated option** | Everything in section 7.2 under "Real estate" applies, plus L1–L3. The five-tier classification of brokerage establishments (results to be announced February 2027) [D-S16] and the May 2026 advertising regulation mean the requirements may move again before Muwakkil gets there. | L1, L2, L3. |

**Lawyer questions in order of relevance to the pivot.** Blocking the pilot: L6, L10, L11, and L4 as adapted above. Shaping terms and promises: L8, L14. Later: L9 and L13. Only if a PSP marketplace product is used: L5. Only for the real-estate option: L1–L3. Excluded categories: L7, L12.

---

## 8. Evidence that cuts the other way

These points come from the research file's "disconfirming / negative evidence" section. They argue against the current model, or against assuming compliance is cheap.

1. **The highest-value category is the most closed.** Real estate offers the largest rewards, yet it is the category with a licensing wall, a platform-licensing regime, 100% Saudization, mandatory registered contracts and, since May 2026, per-advertisement licensing. 70+ licensed platforms and 117,000+ licensed brokers already operate inside that regime [D-S7][D-S10]. A solo founder at 8 hours a week entering it compliantly is implausible in the short term.
2. **The "reward held until completion" trust feature is exactly the feature that triggers payments regulation.** It is arguably the model's main difference from a classifieds "wanted" post. Removing it (Option A) leaves a lead-generation board with voluntary fee payment. Keeping it requires PSP integration and broker KYC that informal brokers may refuse.
3. **The state already supplies trust infrastructure for the big-ticket categories:** REGA-registered brokerage contracts and licence look-ups for property [D-S2][D-S12], and Absher's vehicle-sale flow for cars (RECALL). This narrows the problem Muwakkil can charge for.
4. **Compliant supply may be thin outside real estate.** If informal sourcers in cars, parts and electronics are disproportionately expatriates working outside their status (documented for real estate [D-S15]; assumed, not evidenced, elsewhere), a compliance-gated platform excludes much of the supply that makes the marketplace liquid.
5. **Enforcement is active.** REGA has stated it seizes unlicensed platforms and publicises fines up to SAR 200,000 [D-S3][D-S7]. SDAIA is publishing PDPL penalties [D-S31][D-S32]. "Launch first, license later" is riskier in late 2026 than it was in 2022.
6. **Regulatory churn.** REGA rewrote the advertising and platform rules in 2026 and is introducing five-tier classification in 2027 [D-S12][D-S16]. A new Consumer Protection Law is reported for 2027 [D-S30]. Compliance is a recurring cost, not a one-off.
7. **Tax law now penalises the "full-service" version of the model.** Under the 2026 VAT deemed-supplier rule, the more Muwakkil controls payment, terms and complaints, the more likely it is to be taxed as if it supplied the broker's service itself [D-S38]. The features that create trust are the same features that create VAT and payments-law exposure.
8. **Unit economics leave little room for compliance cost.** At ≈ SAR 80 revenue per deal, a single SAR 5,000-class REGA fine [D-S14] equals about 60 deals of revenue. One SAR 200,000 maximum fine equals 2,500 deals.

**Counter-points — evidence that the model is not blocked.**

- No source found prohibits charging a finder's fee for sourcing cars, parts, electronics or clothing. (This is an absence of a finding in sectors that were mostly not searched, not a confirmation.)
- Licensed PSPs openly sell marketplace split-payment products in Saudi Arabia [D-S21][D-S22].
- E-store authentication is free [D-S35].
- Fal licensing for individuals is cheap [D-S8], so a Fal-only property vertical is at least conceivable at a later stage.

**The research's net assessment.** Nothing found makes the *non-real-estate* model unlawful per se, provided Muwakkil never holds principal and brokers are legally able to trade. The real-estate category as currently conceived (open responders, platform share of the reward, no REGA registration) appears non-compliant. The "hold the reward in the app until the deal completes" feature is the second structural risk. Both are fixable by design, but each fix — Fal-only supply plus REGA registration; PSP-held funds or commission-only billing — erodes either solo-founder feasibility or the certainty of getting paid.

---

## 9. What we could not find

**Primary texts not read.** REGA's law and regulations; the May 2026 advertising regulation; SAMA Implementing Regulations Arts 6–7 (the wording of the exclusions); and the platform article of the E-Commerce Implementing Regulations. All need direct reading once `rega.gov.sa`, `rulebook.sama.gov.sa`, `laws.boe.gov.sa`, `mc.gov.sa`, `sdaia.gov.sa` and `zatca.gov.sa` can be reached.

**Not searched (the search budget ran out) — every RECALL item in this document:**

- vehicle brokerage licensing and activity codes;
- Absher vehicle-sale mechanics and fees; Mojaz;
- plates: legality of private trading, transfer fees, auctions;
- SASO and anti-fraud liability for parts;
- the Precious Metals Law (and whether a 2025 replacement exists) and AML thresholds;
- freelance-document professions;
- Anti-Concealment Law details;
- the new Commercial Register Law;
- VAT thresholds and e-invoicing waves (the marketplace deemed-supplier rule *was* found [D-S38], but its exact wording and ZATCA's guideline were not read);
- PDPL transfer and registration rules;
- CST anti-spam rules;
- Balagh Tijari, Taradhi and SCCA small-claims procedures and fees;
- Nafath and Wathq commercial pricing;
- Mawthooq licence terms.

**NOT FOUND even where searched:**

- a Riyadh-only count of Fal licences;
- the fee and technical requirements of the Fal platform licence;
- any text on sharing a commission with unlicensed parties;
- whether a buyer's request is an "advertisement";
- SAMA guidance on marketplaces or escrow;
- whether PSP marketplace products support conditional holds and individual payees without a CR;
- official Moyasar, Tap or HyperPay rate cards;
- 2024–2026 amendments to the E-Commerce regulations;
- confirmation of the 2027 Consumer Protection Law.

**Primary research still needed:**

1. Written quotes and marketplace-product terms from two PSPs.
2. A call to REGA's 199011 line, or a written enquiry, on whether a request-only app is a "real-estate platform".
3. Interviews with 10–15 informal car/parts sourcers on nationality, CR or freelance status, and willingness to go through KYC.
4. A fixed-fee Saudi counsel opinion on L1–L4.

---

## Appendix — source key

Every source was read as a **snippet** only. Full details and web addresses are in `11_Source_Database.xlsx`.

| ID | What it supports | Publisher | Type | Confidence |
|---|---|---|---|---|
| D-S1 | Brokerage definition incl. electronic; licence conditions; 2.5% and 5% deposit; Implementing Regulations dates | REGA | official | Medium–High |
| D-S2 | Art. 14 commission wording; licence requirement; registration of contracts | REGA (English law text) | official | High |
| D-S3 | Arts 18–19 violations and penalties | Bureau of Experts | official | High |
| D-S4 | 2.5% / 5% / SAR 200,000; doubling on repetition; 180-day transition | Okaz; Sabq; Al-Jazirah | press | Medium–High |
| D-S5 | Arts 7, 8, 14 details; equal-split rule | Al-Eqtisadiah; Argaam; mustasher.com | press / legal site | Medium–High |
| D-S6 | Fal licence family; platform licence | REGA; Al-Watan; Al-Riyadh | official / press | Medium–High |
| D-S7 | 71 platforms licensed; action against unlicensed platforms | Al-Eqtisadiah; REGA | press / official | High |
| D-S8 | Fal fees SAR 300 / SAR 1,000 per year | REGA e-services | official | Medium–High |
| D-S9 | Training course costs (conflicting) | sena3.com; Aqar help centre | company / blog | Low–Medium |
| D-S10 | 117,691 licences; 1.1 million contracts to end-June 2026 | SPA; Al-Bilad | official news agency / press | High |
| D-S11 | ~46,000 active licences early 2024; 64% individuals | Argaam | press | Medium |
| D-S12 | 2026 Marketing and Advertising Regulation: issue, scope, ad licence | SPA; Al-Jazirah | official news agency / press | High |
| D-S13 | Board Decision 2/35/M/26; regulation text; "no ad without Fal" | decreesa.com (gazette mirror); Slaati | gazette mirror / press | Medium–High |
| D-S14 | Platform registration and linkage; Arts 16–17; violations table | Okaz; Umm Al-Qura | press / official gazette | Medium |
| D-S15 | 100% Saudization of brokerage professions; concealed brokers | MHRSD; Sabq | official / press | Medium–High |
| D-S16 | Five-tier classification; results February 2027 | Okaz; REGA | press / official | Medium |
| D-S17 | Commercial-agent and limited-network wording; in-force date | SAMA Rulebook | official | Medium |
| D-S18 | Payments Law Art. 12 penalties; fine up to SAR 25 million | SAMA Rulebook; MISA; Saudipedia | official / reference | Medium–High |
| D-S19 | SAMA issued the Implementing Regulations | SPA; Argaam | official news agency / press | High |
| D-S20 | Art. 7 lists 17 exclusions; 2023 regulations replaced 2020 rules | saudicompliance.com | consultancy | Low–Medium |
| D-S21 | Marketplace sub-merchants, split payments, KYC | Moyasar | company | Medium |
| D-S22 | Marketplace onboarding, splits, payouts | Tap Payments | company | Medium |
| D-S23 | Moyasar pricing not public | Moyasar | company | Medium |
| D-S24 | mada 1%; cards 2.60–3% + SAR 1 | Telr | company (official pricing) | Medium–High |
| D-S25 | Third-party fee estimates; Al Rajhi POS schedule | startupik.com; nowpayments.io; Al Rajhi Bank | blog / bank | Low (blogs); Medium (bank) |
| D-S26 | E-Commerce Law M/126; platform coverage | Bureau of Experts; Ministry of Commerce | official | High |
| D-S27 | Implementing Regulations approved | Al-Eqtisadiah; tashree.app | press / legal database | Medium–High |
| D-S28 | Intermediary-platform definition and duties; penalties; Business Platform | magist.io; Global Compliance News (Baker McKenzie) | law firm / company | Medium |
| D-S29 | Platform not expressly liable for sellers; Ministry rules may impose direct duties | hindlaws.com | law firm blog | Low–Medium |
| D-S30 | E-Commerce Law in force until new Consumer Protection Law ≈ May 2027 | lawyersiddiqui.com | law firm blog | Low (single source) |
| D-S31 | SDAIA penalty decisions; 72-hour breach notice | Sabq | press | Medium–High |
| D-S32 | SDAIA is the competent authority; same penalty decisions | Okaz | press | Medium–High |
| D-S33 | PDPL fines up to SAR 5 million | PwC Middle East | professional firm | Medium |
| D-S34 | 2020 refund-method amendment; no 2025–26 amendment found | my.gov.sa e-participation; Al-Watan | official / press | Medium |
| D-S35 | E-store authentication moved to Saudi Business Center; free | several blogs | blogs | Medium |
| D-S36 | SAMA "digital brokerage" concerns finance companies | Argaam; Al Arabiya | press | Medium |
| D-S37 | Commercial-agent exclusion analysis (UK law, comparative only) | MEMA Consultants | consultancy | Low (not Saudi authority) |
| D-S38 | Marketplace deemed-supplier VAT rule; carve-outs | PwC; KPMG; Grant Thornton; DLA Piper; ZATCA | professional firms / official | Medium–High |
| D-R* | All items marked RECALL | none retrieved | analyst recall | Low–Medium; UNVERIFIED |

---

*This document is a research summary prepared on 20 December 2026. It is not legal advice. Confirm every point with a licensed Saudi lawyer and against the official text before relying on it.*
