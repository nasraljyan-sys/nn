# D — Saudi regulatory terrain for Muwakkil (request-driven brokerage marketplace)

Prepared 2026-12-20. This is a terrain map with citations, **not legal advice**.

## Read this first — evidence quality and access limits

- **Page reading was not possible in this session.** The page-fetch tool could not resolve `rega.gov.sa` or `rulebook.sama.gov.sa` (hosts outside the session's allowed network). Per the tool's instruction, no further sites were fetched. Those two hosts (and, by extension, the other `.gov.sa` primary sources) would need to be allowed in the session's network settings for the primary texts to be read directly.
- **The shared web-search budget ran out part-way through.** Topics 1 (real estate), 6 (e-commerce), 7 (payments) and part of 10 (PDPL) were searched; topics 2–5, 8, 9, 11–13 were **not** reached (or only partly reached) by live search. See "Gaps".
- Consequently every source in the table is marked **"snippet"** (a search-engine extract of the page, often quoting the official text, but I did not read the full document). Where the extract quotes an official REGA / Bureau of Experts / SAMA text and press corroborates it, I label it VERIFIED FACT with Medium–High confidence; otherwise REPORTED or UNVERIFIED.
- **Attribution caveat.** A search extract summarises several result pages at once. Where a source row lists more than one URL, the claim was supported by that group of results; I could not always tell which single page carried a given sentence.
- Items marked **"RECALL"** are analyst background knowledge that could **not** be re-checked against a live source in this session. They carry no retrieved URL, are labelled UNVERIFIED, and name the official body where they must be checked. They are included because leaving the cell blank would hide a known risk; they must not be cited in the final report as verified facts.

---

## Key findings

1. **Real estate is the one category where Muwakkil's core mechanic is, on its face, a licensed activity.** The Real Estate Brokerage Law (نظام الوساطة العقارية, Royal Decree M/130 of 30/11/1443H ≈ 29 June 2022) defines brokerage as mediating a real-estate deal for a commission, expressly including electronic brokerage via websites and social media, and states that brokerage and real-estate services may not be practised without a REGA licence [S1][S2][S3]. A "finder's reward" paid to someone who locates a property for a buyer is hard to distinguish from a brokerage commission. Every responder in the property category would need a valid Fal licence, and the platform itself very probably needs to be a licensed/registered real-estate platform. VERIFIED FACT (law text via extract), High confidence on the rule; Medium on its application to Muwakkil.

2. **The platform cannot simply "host" real estate: REGA licenses platforms, and the regime was tightened in May 2026.** REGA's "Fal licence for brokerage and marketing for real-estate platforms" is granted to *brokers* who operate electronic platforms; 71 platforms had been licensed by April 2025, and REGA said it would seize unlicensed platforms [S6][S7]. On 1 May 2026 a new Regulation on Real-Estate Marketing and Advertising (REGA Board Decision 2/35/M/26) took effect, repealing the earlier advertising controls and platform-licensing standards; it requires a per-advertisement licence obtained by a licensed broker, covers social media and electronic platforms, and (per press) requires anyone creating a real-estate platform to register it and link it technically with REGA [S12][S13][S14]. This is a **2026 change** and raises the bar for a solo founder.

3. **Taking 10% of a real-estate finder's reward without a Fal licence is the single clearest "red flag" in the model.** The law lets a broker contract with other brokers on the same property (Art. 8) and caps total commission across multiple brokerage contracts (Art. 14(3)), but I found **no** text allowing an unlicensed third party to share in a brokerage commission [S2][S5]. Since earning commission for mediating is itself the licensed act, a platform fee calculated as a percentage of that commission looks like participation in brokerage. Penalties under Art. 19: warning, suspension up to one year, cancellation, and a fine up to SAR 200,000, reportedly doubled on repetition within three years [S3][S4]. UNCERTAIN application — needs a lawyer (Question L1).

4. **The 2.5% figure is a default, not (on the law's text) an absolute cap — but the economics still clash with Muwakkil's reward model.** Art. 14(1): commission is 2.5% of sale value (or of first-year rent) "unless the parties to the brokerage contract agree otherwise in writing"; it is paid by whichever party signed the brokerage contract [S2][S5]. REGA's own report language says exceeding 2.5% is prohibited [S1], so sources conflict on whether a higher agreed figure is tolerated in practice. Either way, a buyer-posted flat reward is lawful only if papered as a written brokerage contract deposited on REGA's platform (Art. 7; unregistered contracts cannot be relied on) [S5]. That is far heavier than "post a request in an app".

5. **Licensed supply is abundant and cheap to license — which helps supply but removes any moat.** REGA reported 117,691 brokerage licences issued (individuals and firms) and 1.1 million brokerage contracts by end-June 2026 [S10]; in early 2024 the figure was ~46,000 active licences, 64% individuals [S11]. The individual Fal fee is reported as SAR 300/year and SAR 1,000/year for establishments [S8], plus mandatory training (reported ~SAR 700–1,900; sources conflict) [S9]. So a pilot could restrict the property category to Fal-holders at little cost to them — but those brokers already have Aqar, Bayut and 70+ licensed platforms.

6. **Real-estate brokerage roles are 100% Saudized.** MHRSD decisions in force since 1 Oct 2021 restrict brokerage professions (broker, sales/leasing agent, land/property broker, property marketer) to Saudis; press describes persistent concealed expatriate brokering [S15]. A platform that lets expatriates respond to property requests would be facilitating both unlicensed brokerage and a Saudization breach.

7. **Holding customers' reward money until the deal closes is a payments-law question, and I could not confirm any exemption that safely covers it.** The Law of Payments and Payment Services (Royal Decree M/26, 1443H) and its Implementing Regulations (in force June/July 2023, replacing the January 2020 PSP Regulations) require a SAMA licence for "relevant payment services"; the general penalty article allows fines up to SAR 25 million [S17][S18][S19]. The Implementing Regulations contain a "commercial agent" provision (payment via an agent authorised to negotiate or conclude a sale/purchase on someone's behalf) and a "limited network" provision; a secondary guide says Art. 7 lists 17 exclusions including commercial agents and technical service providers [S17][S20]. Whether a marketplace that takes a buyer's reward, holds it, and pays a third-party broker fits that exclusion is **not** established by anything I found. UNVERIFIED — lawyer question L4.

8. **There are two realistic compliant payment designs; both avoid Muwakkil touching principal.** (a) *Commission-only*: buyer pays the broker directly (cash/transfer); Muwakkil charges only its own SAR ~80 fee through an ordinary gateway as merchant of record for its own service. (b) *Licensed-PSP marketplace product*: Moyasar and Tap both market sub-merchant onboarding, split payments, commission deduction and payouts for marketplaces in KSA; Tap reportedly requires separate marketplace approval [S21][S22]. Whether these products support a conditional hold ("release on deal completion") for individual, non-CR brokers was NOT FOUND. Design (a) is the lower-regulatory-risk option (ESTIMATE/analysis) but exposes the platform to disintermediation: once buyer and broker are introduced, nothing forces the fee to be paid.

9. **Gateway fees are material against an SAR 80 take.** No official Moyasar rate card exists publicly (its FAQ refers to sales) [S23]. Telr publishes mada 1% and cards 2.60–3% + SAR 1 [S24]; third-party sources report Tap mada 1% (cap SAR 200), cards ≈2.85% + SAR 0.30, PayTabs ≈2.25–2.85% + SAR 0.30–1, HyperPay quote-based with a reported SAR 250 monthly fee [S25]. ESTIMATE: if the whole SAR 800 reward flows through cards at ~2.75% + SAR 1, the fee is ≈SAR 23 — 29% of Muwakkil's SAR 80 revenue; via mada at 1% it is ≈SAR 8 (10%). If only the SAR 80 commission is charged, fees are ≈SAR 0.8–3.2. Monthly minimums would dominate at pilot volumes.

10. **Muwakkil is an "intermediary platform" under the E-Commerce Law and carries direct duties.** The E-Commerce Law (نظام التجارة الإلكترونية, Royal Decree M/126 of 7/11/1440H ≈ 10 July 2019; Implementing Regulations, Ministerial Decision 200 of 1441H) treats any site/app that facilitates e-commerce (ads, taking orders or payment) as an intermediary platform; platforms must publish terms of use, user rights/obligations, data-protection practices and a complaints/dispute policy, and the Ministry may issue further platform rules [S26][S27][S28]. Penalties: warning, fine up to SAR 1,000,000, suspension, or blocking of the store [S28]. One secondary source says neither that law nor consumer-protection law expressly makes the platform liable for sellers' obligations [S29] — helpful, but it is a law-firm blog, not a ruling.

11. **A regime change may be coming in 2027.** One law-firm source (dated Dec 2026) states the E-Commerce Law remains in force only until a new Consumer Protection Law takes effect around late May 2027 [S30]. I could not corroborate this (search budget exhausted). UNVERIFIED, but it must be checked before any terms of service are drafted, because platform-liability rules could change within the first year of operation.

12. **PDPL enforcement is real, not theoretical, and Muwakkil's core flow (sending a requester's need and phone number to multiple brokers) is a disclosure of personal data to third parties.** SDAIA is the competent authority; press in 2025–2026 reports SDAIA penalty decisions for (i) failing to notify a breach within 72 hours, (ii) direct marketing without explicit consent, and (iii) failing to appoint a DPO where required [S31][S32]. Fines reach SAR 5 million per PwC's summary [S33]. Consent language, a privacy policy, and a broker-side data-use undertaking are non-optional even for a pilot.

13. **Vehicles, spare parts, electronics and clothing appear to carry no *brokerage-specific* licence — but this is a NOT FOUND, not a confirmed "no".** I found no "car broker" licence analogous to Fal; the search budget ended before this could be tested. RECALL (unverified): the state already provides an escrow-like vehicle sale flow inside Absher (مبايعة المركبات), which removes most of the payment-trust problem Muwakkil might otherwise solve for cars, and odometer tampering is prosecuted as commercial fraud. Regulatory risk for these categories is mainly generic (commercial registration, anti-concealment, consumer protection, VAT), i.e. Low–Medium.

14. **Gold/jewellery and car plates are poor fits for a pilot on regulatory grounds alone.** RECALL (unverified): dealing in precious metals requires a Ministry of Commerce licence under the Precious Metals and Gemstones Law, and dealers are AML-obligated "designated non-financial businesses"; plates are state-issued and transferred only through Muroor/Absher channels and auctions. Neither was verified this session; both should be treated as High-uncertainty until a lawyer confirms whether an *introducer* is caught.

15. **Individual brokers who are not Saudi create Anti-Concealment and labour-law exposure for the platform.** RECALL (unverified this session): the Anti-Concealment Law (Royal Decree M/4 of 1442H) carries penalties up to 5 years' imprisonment and SAR 5 million; the MHRSD freelance document (وثيقة العمل الحر) is available to Saudis only. A marketplace whose supply side is largely expatriate "samasra" working informally — the realistic state of the used-car, parts and electronics trades — would be building on non-compliant supply. Real-estate press already documents this concealed-broker pattern [S15].

16. **VAT is not a pilot issue, but a 2026 rule change could wreck the scaled unit economics.** From **1 January 2026**, amended Art. 47(3) of the VAT Implementing Regulations makes an electronic marketplace the "deemed supplier" where it facilitates supplies of goods *or services* by **resident suppliers who are not VAT-registered**; ZATCA issued a guideline on 25 Dec 2025 [S38]. Platforms that only process payments or provide advertising/listing services are reportedly outside the rule, as are cases where the supplier is clearly identified, contracts directly, and the marketplace does not control terms, pricing, payment or complaints [S38]. Muwakkil's planned features — collecting the reward, holding it, and adjudicating completion — are precisely "control of payment and complaints". If caught, a VAT-registered Muwakkil would owe 15% on the whole reward (≈SAR 104–120 on SAR 800) against SAR 80 of revenue. REPORTED by several professional firms, Medium–High; application to Muwakkil uncertain (Question L9). RECALL (unverified): thresholds are SAR 375,000 mandatory / SAR 187,500 voluntary, i.e. ~4,700 paid deals a year before registration bites.

17. **Net assessment.** Nothing found makes the *non-real-estate* model unlawful per se, provided Muwakkil never holds principal and brokers are legally able to trade. The real-estate category as currently conceived (open responders, platform share of reward, no REGA registration) appears non-compliant. The "hold the reward in the app until the deal completes" feature is the second structural risk. Both are fixable by design, but each fix (Fal-only supply + REGA registration; PSP-held funds or commission-only billing) erodes either the solo-founder feasibility or the monetisation certainty.

---

## Detailed evidence

### 1. Real-estate brokerage

**Instruments**

| Instrument | Arabic | Reference | Status / date | Label |
|---|---|---|---|---|
| Real Estate Brokerage Law | نظام الوساطة العقارية | Royal Decree M/130, 30/11/1443H (≈29 Jun 2022); 180-day transition to come into force and for incumbents to regularise | In force (≈Jan 2023) [S2][S3][S4] | VERIFIED FACT, High |
| Implementing Regulations | اللائحة التنفيذية لنظام الوساطة العقارية | Issued 27/06/1444H (≈20 Jan 2023); a compiled text refers to a later REGA Board decision dated 19/05/1445H (≈3 Dec 2023) — nature of amendment not retrieved [S1] | In force | VERIFIED FACT (date), Medium |
| Regulation on Real-Estate Marketing and Advertising | اللائحة التنظيمية للتسويق والإعلانات العقارية | REGA Board Decision (2/35/M/26); published in Umm Al-Qura 1 May 2026, effective on publication; consulted on "Istitlaa" Nov 2025 [S12][S13][S14] | **New 2026** | VERIFIED FACT (SPA + gazette mirror), Medium–High |
| Classification guide for licensed brokerage establishments | دليل تصنيف المنشآت المرخصة لنشاط الوساطة والتسويق العقاري | Draft; five tiers; results to be announced Feb 2027 [S16] | **Pending 2026–27** | REPORTED, Medium |
| MHRSD Saudization of real-estate professions | قرارات توطين الأنشطة والمهن العقارية | In force 1 Oct 2021; 100% for brokerage professions, 70% for other real-estate activities [S15] | In force | VERIFIED FACT (MHRSD page extract + press), Medium–High |

**Key provisions (from extracts of the official text and press reproductions)**

- *Scope/definition.* Brokerage = mediating a real-estate transaction for a commission; includes electronic brokerage through websites and social-media platforms [S1][S2].
- *Licence.* "Real estate brokerage and providing real estate services are not allowed unless a license is obtained from the authority" [S2]. Individuals: 18+, full capacity, no conviction for a crime of dishonour/breach of trust (unless rehabilitated), and passing the qualifying programme for each activity; practitioners are registered on REGA's platform [S1].
- *Brokerage contract (Art. 7).* Must be written; the broker must deposit a copy with REGA; it cannot be relied upon without that deposit; fixed term, defaulting to 90 days [S5].
- *Co-brokerage (Art. 8).* A broker may contract with one or more other brokers for the same property unless the contract says otherwise [S5].
- *Commission (Art. 14).* 2.5% of the transaction value on a sale and 2.5% of first-year rent on a lease "unless the parties to the brokerage contract agree otherwise in writing"; borne by the party who concluded the brokerage contract; where the broker has contracts with several parties to the same deal the total may not exceed the stated percentage [S2][S5]. The Implementing Regulations add that where one brokerage contract has several parties, the commission is shared equally unless agreed otherwise [S5]. *Conflict:* REGA's brokerage report describes 2.5% as a ceiling that may not be exceeded [S1].
- *Earnest money.* Capped at 5% of the transaction value; any excess counts as part-payment [S1].
- *Registration.* Brokers must register all brokerage contracts and completed transactions on REGA's electronic platform (Impl. Regs Arts 16–17) [S2][S14].
- *Violations and penalties (Arts 18–19).* Listed violations include practising brokerage/real-estate services without a licence, giving false information to obtain a licence, and concealing material information about the property. Penalties: warning; suspension up to one year; cancellation; fine up to SAR 200,000; press reports doubling on repetition within three years and possible closure [S3][S4]. One extract of the violations table lists "practising without a valid licence — class A — SAR 5,000, doubled on repetition" [S14]; this may refer to a lapsed licence rather than never-licensed activity. UNVERIFIED detail.

**Fal licence family** (REGA "دليل رخص نظام الوساطة العقارية" and press) [S6][S8]:

| Licence | Who | Reported fee | Notes |
|---|---|---|---|
| Fal — brokerage & marketing | Individuals and establishments | SAR 300/yr individual; SAR 1,000/yr establishment [S8] | Qualifying courses at the Saudi Real Estate Institute; course costs reported inconsistently (SAR 700–750 per course; or ≈SAR 1,897.50 total + SAR 150 exam) [S9] — REPORTED, Low–Medium |
| Fal — brokerage & marketing **for real-estate platforms** | Brokers who operate an electronic platform | NOT FOUND | Requires technical linkage with REGA; 28 platforms licensed at an earlier date, 71 by April 2025 [S6][S7] |
| Fal — property management; facilities management | Establishments | NOT FOUND | — |
| Fal — auctions; consultancy/analysis | — | NOT FOUND | Auction platforms must also link to REGA's platform [S14] |
| Advertising licence (sixth licence) | Licensed broker/establishment, per advertisement | NOT FOUND | Mandatory data: property description, location, advertiser name, licence number; QR code acceptable; ad must be removed when purpose/licence ends [S12][S13] |

**Does an app that connects property seekers to brokers need a REGA licence?** Evidence points to yes: (i) the law's definition covers electronic brokerage; (ii) REGA has a dedicated platform licence that is issued to *brokers* who have platforms; (iii) REGA has publicly said it will act against unlicensed platforms; (iv) the May 2026 regulation applies to "all means of real-estate marketing and advertising, including … electronic real-estate platforms" and (per Okaz) requires platform registration and technical linkage [S6][S7][S12][S14]. **Unclear:** whether a *buyer's request* ("wanted: villa in north Riyadh, budget X, reward Y") is a "real-estate advertisement" needing an ad licence — the ad-licence data fields describe a specific property, which a request lacks. NOT FOUND in any source; lawyer question L2.

**Market numbers.** 117,691 licences (individuals + firms) and 1.1 million brokerage contracts from the law's entry into force to end-June 2026 [S10]; ~46,000 active licences in early 2024, 64% individuals / 36% establishments [S11]. Riyadh-only count: NOT FOUND.

### 2. Vehicles (used cars)

Live search for this topic did not run. Everything below is RECALL — UNVERIFIED this session.

| Point | RECALL statement | Where to verify | Confidence |
|---|---|---|---|
| Brokerage licence | No dedicated "car broker" licence analogous to Fal is known to the analyst; car showrooms (معارض السيارات) are licensed commercial/municipal activities and showroom sales roles are subject to Saudization. | Ministry of Commerce (mc.gov.sa); MHRSD; Saudi Business Center ISIC-4 activity list | Low–Medium |
| ISIC activity for commission agents | ISIC-4 Group 461 ("wholesale on a fee or contract basis") is the class for commission agents/commodity brokers; the exact six-digit Saudi code for vehicle brokerage or for an online marketplace was NOT FOUND. | business.sa activity search | Low |
| Ownership transfer | Transfers are executed through Absher/Muroor; a "vehicle sale" (مبايعة المركبات) e-service lets buyer and seller agree in Absher, with the price paid into an intermediary account and released when the transfer completes after an inspection window. Valid periodic inspection (Fahas), insurance and cleared violations are preconditions. Fees NOT VERIFIED. | absher.sa; Muroor (General Department of Traffic) | Medium on existence; Low on details |
| History reports | "Mojaz" vehicle-history reports are a paid commercial service. Price NOT VERIFIED. | mojaz.sa | Medium |
| Odometer fraud | Treated as commercial fraud under the Anti-Commercial Fraud Law (نظام مكافحة الغش التجاري, Royal Decree M/19 of 23/4/1429H); Ministry statements cite up to 3 years' imprisonment and fines up to SAR 1 million. | mc.gov.sa; laws.boe.gov.sa | Medium |

*Implication (analysis).* If the Absher escrow-like sale flow works as recalled, the state already solves "safe payment + title transfer" for cars for a small fee. Muwakkil's value must therefore be *search and vetting*, not transaction safety — and the reward must be paid for a search service, which is harder to make conditional on "deal completed" without the platform seeing the Absher transfer.

### 3. Car plates

Live search did not run. RECALL — UNVERIFIED: distinctive plates are sold by the General Department of Traffic through electronic auctions on Absher; plate ownership can be transferred between persons through Muroor/Absher services subject to fees and conditions. Whether a private party may lawfully charge a finder's fee for introducing a plate seller, and the applicable transfer fees, were **NOT FOUND**. Because the asset is state-issued and transferable only through a state channel, treat as Medium–High uncertainty and exclude from any pilot until confirmed (lawyer question L7).

### 4. Spare parts

Live search did not run. RECALL — UNVERIFIED: parts are subject to SASO technical regulations/conformity (SABER) at import; selling counterfeit or non-conforming parts falls under the Anti-Commercial Fraud Law (M/19 of 1429H), which penalises anyone who deceives, sells or *possesses with intent to sell* adulterated goods. No source was found on whether a platform that merely introduces a buyer to a parts sourcer shares that liability. Under the E-Commerce Law reading in [S29], platform liability for sellers' obligations is not express — but a platform that *curates*, *guarantees* or *takes payment for* the goods moves closer to being a seller. Risk: Low–Medium for an introducer; lawyer question L8.

### 5. Jewellery / gold

Live search did not run. RECALL — UNVERIFIED: the Precious Metals and Gemstones Law (نظام المعادن الثمينة والأحجار الكريمة; original Royal Decree M/42 of 1403H; a replacement law was reportedly approved in 2025 — NOT VERIFIED) requires a Ministry of Commerce licence to trade in precious metals; hallmarking/karat rules apply. Under the Anti-Money Laundering Law (Royal Decree M/20 of 1439H) dealers in precious metals and stones are designated non-financial businesses for cash transactions at or above a threshold (recalled as SAR 50,000), supervised by the Ministry of Commerce. Whether an online *introducer* is a "dealer" is NOT FOUND. Given high ticket size, fraud exposure and AML optics, risk is rated High for a reward-brokerage app.

### 6. E-Commerce Law and platform obligations

| Item | Finding | Source | Label |
|---|---|---|---|
| Law | نظام التجارة الإلكترونية, Royal Decree M/126 of 7/11/1440H; 26 articles; supervised by the Ministry of Commerce; covers platforms intermediating between service provider and consumer | [S26] | VERIFIED FACT, High |
| Implementing Regulations | Ministerial Decision 200 of 1441H, approved ≈31 Jan 2020; amended after a Nov–Dec 2020 consultation on refunds (refund by the same method the consumer paid) | [S27][S34] | VERIFIED FACT (issue); REPORTED (amendment), Medium |
| "Intermediary platform" | A website or app providing services that facilitate e-commerce — online advertising, promotion, accepting orders or payment, or any other enabling service | [S26][S28] | VERIFIED FACT (multiple secondary extracts), Medium |
| Platform duties | Publish terms of use, users' rights and obligations, data-protection methods, restrictions on use, and complaints/dispute-handling policy; Ministry may issue additional platform rules (Impl. Regs Art. 16(b)) | [S26][S28] | REPORTED, Medium (list incomplete in extract) |
| Penalties | Warning; fine up to SAR 1,000,000; suspension of e-commerce activity; blocking of the store (Arts 18–19) | [S28] | VERIFIED FACT (multiple secondary), Medium |
| Platform liability for sellers | Not expressly imposed by the E-Commerce Law or consumer-protection law, per one law-firm blog | [S29] | REPORTED, Low–Medium |
| Store authentication | Since 29 Mar 2023 via the Saudi Business Center "Business Platform" (replacing Maroof); free; 5–7 working days. Whether mandatory is disputed between secondary sources; gateways commonly require it | [S35][S28] | REPORTED, Medium |
| 2027 change | E-Commerce Law said to remain in force until a new Consumer Protection Law takes effect ≈ late May 2027 | [S30] | UNVERIFIED (single source) |
| Consumer cancellation right | RECALL: consumer may cancel within 7 days of receiving goods / contracting for services not yet used, with listed exceptions | laws.boe.gov.sa | UNVERIFIED this session |
| Delivery-app / 2024–26 platform rules | NOT FOUND (search for 2025–26 amendments returned only 2019–2020 items) | [S34] | NOT FOUND |

*Implication.* Muwakkil is not a classic e-store (no goods, no cart), but it advertises, takes "orders" (requests) and may take payment — squarely within the intermediary-platform description. Individual brokers without a commercial register would be "practitioners" (ممارس) under the law's two-tier concept (RECALL), with their own disclosure duties.

### 7. Payments and customer funds

**Instruments.** Law of Payments and Payment Services (نظام المدفوعات وخدماتها), Royal Decree M/26 (1443H); Implementing Regulations issued by SAMA, shown as in force 13 June 2023 in the SAMA Rulebook and announced July 2023; they superseded the January 2020 Payment Services Provider Regulations (PSPR) [S17][S18][S19][S20]. VERIFIED FACT, Medium–High.

**What I could and could not establish.**

- The Implementing Regulations define "relevant payment services" (Art. 6) and list exclusions (Art. 7, reported as 17 items incl. cash-only payments, commercial agents, technical service providers, limited-network instruments, intra-group payments) [S20]. REPORTED (secondary compliance site), Medium.
- Commercial-agent wording, as extracted from the SAMA Rulebook: payment "made from the Payer to the Payee through a commercial agent authorized via an agreement to negotiate or conclude the sale or purchase of goods or services on behalf of any person" [S17]. One search extract presented this clause as if it were in the list of licensable activities; another secondary source places it among the exclusions. I could not open the Rulebook to settle which. **Unresolved.**
- Limited-network providers must register with SAMA and notify when volumes exceed a threshold [S17].
- Penalties (Law Art. 12): warning, temporary suspension, fine up to SAR 25 million, revocation, "without prejudice to any harsher penalty in another law" [S18].
- SAMA separately licenses "digital brokerage" — but that is brokerage for *finance companies* under the Finance Companies Control Law, not goods marketplaces [S36]. Do not confuse the terms.
- No SAMA guidance on marketplaces/escrow was found. The only marketplace-specific analysis surfaced concerns UK law [S37] and is not authority in KSA.

**Analysis (not law).** Muwakkil's brokers are *service providers* being paid a reward by the buyer. If Muwakkil receives the reward into its own account and later pays the broker, it is executing a payment between two third parties and safeguarding client money in the interim — the paradigm of a payment service. Under the PSD2-style commercial-agent logic (which the Saudi text resembles), the exclusion is strongest when the platform acts for *one* side only with real authority to conclude the contract; a two-sided marketplace acting for both payer and payee is the classic case that falls *outside* it in other jurisdictions [S37]. Whether SAMA reads its "on behalf of any person" wording more generously is unknown.

**Compliant options**

| Option | How it works | Regulatory risk | Commercial drawback |
|---|---|---|---|
| A. Commission-only (never touch principal) | Buyer pays broker directly; Muwakkil bills only its own fee via gateway (to broker or buyer) | Lowest — platform is merchant for its own service (analysis) | Leakage/disintermediation; no "money-back" trust feature; hard to verify deal completion |
| B. Licensed PSP marketplace product | Moyasar "Platforms & Marketplaces" (sub-merchants, split at checkout, per-merchant settlement, KYC onboarding) or Tap "Marketplaces" (onboarding, splits, commission deduction, payouts; separate approval) [S21][S22] | Low–Medium — funds sit with the licensed PSP; confirm contractually that the PSP, not Muwakkil, is the holder | Brokers must be onboarded/KYC'd (likely needing CR or freelance document + IBAN); conditional hold/"escrow" support NOT FOUND; fees |
| C. Platform collects and pays out from its own bank account | Muwakkil holds rewards | High — probable unlicensed payment service unless an exclusion is confirmed | — |
| D. SAMA regulatory sandbox | Test under supervision | Not practical for a 30-day pilot (analysis); details not retrieved | Time and cost |
| E. Bank escrow account (حساب ضمان) | Bank-held escrow per transaction | NOT FOUND for small-ticket consumer marketplaces | — |

**Fees (official pages where available)**

| Provider | mada | Cards | Fixed / monthly | Source quality |
|---|---|---|---|---|
| Telr | 1% | 2.60–3% + SAR 1 | Tiered plans | Official pricing page extract [S24] — Medium–High |
| Moyasar | Not published | Not published | — | Official FAQ says contact sales [S23]; third-party guesses 2.5–2.9% + ~SAR 1 conflict and are UNVERIFIED |
| Tap | 1% (cap SAR 200) reported | ≈2.85% + SAR 0.30 (others say 2.9–3.94% + SAR 1–2) | — | Third-party blogs [S25] — Low |
| PayTabs | 1% reported | 2.25% + SAR 1 (or ≈2.85% + SAR 0.30) | SAR 49/month plan reported | Third-party [S25] — Low |
| HyperPay | Quote-based | 2.75% + SAR 1 reported | SAR 250/month reported | Third-party [S25] — Low |
| Al Rajhi POS (benchmark only) | 0.80%, cap SAR 160 | 2.5% + SAR 0.10 (international) | — | Bank schedule extract [S25] — Medium; not an online-gateway rate |

### 8. Commercial licensing — platform and brokers

Live search did not run for most of this topic. RECALL — UNVERIFIED unless a source ID is shown.

- **Platform.** Needs a commercial registration with an appropriate activity (online marketplace/e-commerce intermediary; if property is included, real-estate brokerage/marketing so that Fal can be obtained). A new Commercial Register Law and Trade Names Law took effect in April 2025 (single national CR, annual data confirmation) — RECALL. Store authentication with the Saudi Business Center is free [S35]. Exact ISIC codes and fees: NOT FOUND.
- **Brokers — real estate.** Fal licence (individual or establishment), Saudi nationals for brokerage roles [S8][S15].
- **Brokers — other categories.** RECALL: Saudis can operate under the MHRSD freelance document (وثيقة العمل الحر) for listed professions (marketing/sales-type professions exist; a specific "vehicle broker" profession was NOT FOUND) or under a CR. Non-Saudis cannot hold a freelance document and may work only for their sponsor/employer; an expatriate earning rewards on Muwakkil in his own name is likely working outside his permitted status.
- **Anti-Concealment Law** (نظام مكافحة التستر, Royal Decree M/4 of 1/1/1442H): RECALL — penalties up to 5 years and SAR 5 million; enabling a non-Saudi to carry on an economic activity he is not licensed for is the core offence. The real-estate press explicitly links brokerage Saudization to concealed expatriate operators [S15].

### 9. Tax (ZATCA)

**Searched and found — electronic-marketplace "deemed supplier" rule (2025–2026 change)** [S38]:

| Point | Finding | Label |
|---|---|---|
| Instrument | ZATCA Board decision amending the VAT Implementing Regulations (April 2025); most amendments effective 18 Apr 2025; Art. 47(3) changes effective **1 Jan 2026**; related publication in the Official Gazette 29 Dec 2025 | REPORTED by PwC, KPMG, DLA Piper, Alvarez & Marsal, Grant Thornton — Medium–High |
| Scope | Two deemed-supplier cases: (i) non-resident suppliers of electronic services; (ii) from 2026, platforms facilitating supplies of goods or services by **resident suppliers not registered for VAT** | REPORTED, Medium–High |
| Guidance | ZATCA "Guideline for Persons Liable to Pay Tax in Special Cases (Deemed Suppliers)", issued 25 Dec 2025; operators must verify supplier VAT/residency status, keep records, adjust contracts and invoicing | REPORTED (official guideline exists on zatca.gov.sa), Medium–High |
| Carve-outs | Generally not a deemed supplier where the platform only processes payments or provides advertising/listing services; or where the underlying supplier is clearly identified, contracts directly, and the marketplace does not control terms, pricing, payment or complaints | REPORTED (secondary summaries; exact wording not read), Medium |

*Implication (analysis).* The rule only bites on a VAT-registered marketplace. But the design choice matters now: a pure introduction/listing board that never sets terms or touches payment sits near the carve-out; a platform that collects, holds and releases rewards and decides disputes sits near the centre of the rule. ESTIMATE: 15% of an SAR 800 reward is SAR 120 if VAT-exclusive, or SAR 104 if the reward is VAT-inclusive (800 × 15/115) — in both cases more than the SAR 80 fee.

**Not searched — RECALL, UNVERIFIED this session:**

- VAT 15% (since 1 July 2020). Mandatory registration when annual taxable supplies exceed SAR 375,000; voluntary from SAR 187,500.
- Muwakkil's commission is a taxable supply of services; once registered it must issue e-invoices (Fatoora). Phase 1 (generation) applies to all VAT-registered resident taxpayers; Phase 2 (integration) has been rolled out in revenue-threshold "waves" through 2025–2026 reaching progressively smaller taxpayers. Below the registration threshold neither VAT nor e-invoicing applies.
- ESTIMATE: SAR 375,000 ÷ SAR 80 ≈ 4,690 completed paid deals per year before mandatory registration.

### 10. Personal data (PDPL) and marketing messages

| Item | Finding | Source | Label |
|---|---|---|---|
| Regulator | SDAIA supervises the PDPL and its implementing regulations | [S32] | VERIFIED FACT, High |
| Enforcement | SDAIA has issued penalty decisions (fines and warnings) for: not notifying a breach within 72 hours of becoming aware; direct marketing without explicit consent; not appointing a DPO where conditions apply | [S31][S32] | REPORTED (two national newspapers), Medium–High |
| Fines | Up to SAR 5 million | [S33] | REPORTED (PwC), Medium |
| Breach definition | Any incident leading to disclosure, destruction or unlawful access to personal data, intentional or not (Impl. Regs) | [S31] | REPORTED, Medium |
| Law reference, dates | RECALL: Royal Decree M/19 of 9/2/1443H, amended by M/148 of 5/9/1444H; in force 14 Sep 2023; compliance grace period ended 14 Sep 2024 | sdaia.gov.sa | UNVERIFIED this session (consistent with the task brief) |
| Cross-border transfer | RECALL: permitted only under the Regulation on Personal Data Transfer outside the Kingdom (adequacy, or safeguards such as standard contractual clauses, or narrow exceptions) with a transfer risk assessment in some cases. Hosting on a non-KSA cloud region is a "transfer" | dgp.sdaia.gov.sa | UNVERIFIED this session |
| Controller registration | RECALL: registration in the National Register of Controllers (National Data Governance Platform) is mandatory for certain controllers (public entities; those whose main activity is personal-data processing; those processing sensitive data). Whether Muwakkil is caught: unclear | dgp.sdaia.gov.sa | UNVERIFIED this session |
| Marketing messages | RECALL: CST anti-spam rules require prior consent/opt-out and registered sender names for promotional SMS; PDPL separately requires consent for direct marketing (enforced — see above) | cst.gov.sa | UNVERIFIED this session |

*Implication.* The requester's phone number, location, budget and (for property/cars) financial capacity are disclosed to several third-party brokers who are themselves controllers once they receive it. Muwakkil needs: explicit consent at request time naming the category of recipients; a privacy policy; masked contact or in-app chat until the requester accepts an offer; broker terms prohibiting reuse/marketing; a breach-response procedure with the 72-hour clock; and a decision on KSA-region hosting.

### 11. Consumer protection and dispute resolution

Live search did not run. RECALL — UNVERIFIED this session:

- Ministry of Commerce consumer complaints (بلاغ تجاري app / call centre 1900) handle complaints against *commercial establishments*; they are a reputational and enforcement risk for the platform rather than a remedy between a requester and an individual broker.
- Ministry of Justice "Taradhi" (تراضي) offers free online conciliation; a signed conciliation record is enforceable.
- Commercial courts hear disputes between merchants; a consumer's claim against a non-merchant individual would normally go to the general courts. For SAR 500–5,000 the cost/time of litigation exceeds the amount.
- SCCA offers expedited/online procedures for small claims; fee schedule NOT FOUND and almost certainly uneconomic at SAR 500–5,000.

*Practical conclusion (analysis).* For rewards of SAR 500–5,000 the only workable dispute mechanism is contractual and in-platform: clear "success" definitions, evidence capture (chat, Absher transfer confirmation, invoice), a platform decision rule, and a refund/withhold lever — which in turn works only if a licensed PSP holds the money (Option B). Under commission-only (Option A) the platform has no lever at all.

### 12. Liability / trust design and verification tools

- **Terms.** Publish the E-Commerce Law disclosures (identity, CR, contact, terms, complaints policy) [S26][S28]; position the platform as an intermediary, not a party; no warranty of goods/title; broker warrants licences and lawful status; category-specific licence gates. Note the limits: [S29] warns that Ministry platform rules "may impose direct duties that seller terms cannot shift".
- **Fal verification.** REGA provides a public e-service to query advertising-licence status and data [S12]; REGA brokerage licences are issued through REGA e-services [S8]. A machine API for Fal verification: NOT FOUND. Manual lookup is feasible for a pilot.
- **Nafath / CR verification.** RECALL — UNVERIFIED: Nafath (national digital identity) is available to private entities through commercial integrators; pricing is not public. Commercial-register data is available via the Ministry of Commerce "Wathq" APIs with tiered packages. Costs NOT FOUND.

### 13. Advertising / influencers

Live search did not run. RECALL — UNVERIFIED: individuals who advertise for payment on social media need a "Mawthooq" (موثوق) licence from the General Authority of Media Regulation (formerly GCAM); recalled fee SAR 15,000 for three years, mandatory since October 2022; advertisers are expected to contract only with licensed individuals. For property, any advertisement must additionally carry a REGA ad licence held by a Fal-licensed broker [S12][S13].

---

### (a) Per-sector table

| Sector | Licence needed by BROKER | Licence / obligation for PLATFORM | Commission rules | Regulatory risk | Key source |
|---|---|---|---|---|---|
| Real estate (sale/rent) | Fal brokerage & marketing licence (individual SAR 300/yr; establishment SAR 1,000/yr) + training; Saudi nationals only for brokerage roles | Fal platform licence (issued to brokers operating platforms); registration + technical linkage with REGA under May 2026 regulation; per-ad licence for any property advertisement | 2.5% default of price / first-year rent unless agreed otherwise in writing; written contract deposited with REGA; earnest money ≤5%; fine up to SAR 200,000 | **High** | [S2][S3][S6][S8][S12][S15] |
| Used cars | None specific FOUND (CR / showroom licence if trading; freelance or CR if merely sourcing) — unverified | E-commerce intermediary duties; no vehicle-specific platform licence FOUND | No statutory rate found; transfer via Absher | **Low–Medium** (uncertain) | RECALL; [S26] |
| Spare parts | CR for traders; none specific for finders FOUND | Intermediary duties; avoid curating/guaranteeing goods (anti-fraud exposure) | None found | **Low–Medium** | RECALL; [S29] |
| Car plates | None FOUND; transfers only via Muroor/Absher | Unknown whether brokerage is permitted | None found | **Medium–High (unknown)** | RECALL |
| Electronics | CR for traders; none for finders FOUND | Intermediary duties | None found | **Low** | [S26] |
| Clothing | Same as electronics | Same | None found | **Low** | [S26] |
| Jewellery / gold | Ministry of Commerce precious-metals licence for dealers (recall); AML obligations for dealers | Unknown whether an introducer is a "dealer"; AML optics | None found | **High** | RECALL |
| B2B procurement | CR; sector licences where the goods are regulated | Intermediary duties; VAT invoicing matters more (B2B tax invoices) | None found | **Low–Medium** | RECALL; [S26] |
| *Cross-cutting: payments* | IBAN + KYC with PSP if paid through platform | SAMA licence if platform itself holds/transfers rewards; otherwise use licensed PSP | Fine up to SAR 25m (Payments Law Art. 12) | **High if self-held; Low if commission-only** | [S17][S18][S21] |
| *Cross-cutting: data* | Broker becomes a recipient/controller | PDPL consent, policy, 72h breach notice; fines up to SAR 5m | — | **Medium** | [S31][S32][S33] |

### (b) Red flags — features that could make the current model unlawful or force redesign

1. **Open real-estate requests answered by unlicensed finders** — unlicensed brokerage (Law Arts 18–19; up to SAR 200,000) [S3].
2. **Platform share of a real-estate reward without Fal / REGA platform registration** — likely participation in brokerage and operation of an unlicensed real-estate platform [S6][S7][S12].
3. **Real-estate rewards agreed in-app without a written brokerage contract deposited with REGA** — unenforceable (Art. 7) and a registration breach [S5].
4. **Any property advertising (including broker replies containing listings, or Muwakkil's own social posts about properties) without a REGA ad licence** — May 2026 regulation [S12][S13].
5. **Non-Saudi responders in real estate** — Saudization breach [S15]; in all categories, anti-concealment / work-status risk (RECALL).
6. **Holding the reward in Muwakkil's own account "until the deal completes"** — probable regulated payment service; fine up to SAR 25m [S17][S18].
7. **Paying out to brokers from the platform's own balance** (wallets, credits redeemable for cash) — same issue; stored value can also raise e-money questions (analysis).
8. **Broadcasting requesters' phone numbers to many brokers without explicit, specific consent; WhatsApp/SMS blasts to brokers or past users** — PDPL direct-marketing and disclosure violations already being fined [S31][S32].
9. **Offshore hosting without a transfer basis** — PDPL cross-border rules (RECALL).
10. **Gold/jewellery requests** — licensing + AML (RECALL); **car-plate requests** — legality of private brokerage unknown.
11. **Marketing the platform as guaranteeing the item, the price or the broker** — moves the platform from intermediary towards seller/guarantor, undermining the liability position in [S29] and inviting Ministry of Commerce complaints.
12. **Paid influencer promotion via unlicensed individuals** — Mawthooq (RECALL).
13. **Reliance on the E-Commerce Law framework beyond May 2027** without checking the reported new Consumer Protection Law [S30].
14. **VAT deemed-supplier exposure** once registered: from 1 Jan 2026 a marketplace facilitating services by unregistered resident suppliers can be liable for VAT on the whole supply, especially if it controls payment and complaints [S38].

### (c) Issues requiring professional Saudi legal review (questions for a lawyer)

- **L1.** Under the Real Estate Brokerage Law (M/130) and its Implementing Regulations, may an entity that does not hold a Fal licence lawfully receive a fee calculated as a percentage of a licensed broker's commission/reward for introducing the client? If Muwakkil holds an establishment Fal licence, does that cure it (as co-brokerage under Art. 8)?
- **L2.** Is a *buyer's/tenant's request* published on an app a "real-estate advertisement" under the 2026 Marketing and Advertising Regulation (Board Decision 2/35/M/26) requiring an ad licence? Is the app an "electronic real-estate platform" that must register and link with REGA even if it shows no property listings?
- **L3.** Is a flat finder's reward (e.g., SAR 2,000 for locating a rental) a "commission" subject to Art. 14 and to the written, REGA-deposited brokerage contract requirement of Art. 7? Can that contract be generated and deposited through an API on the user's behalf, and by whom?
- **L4.** Under the Law of Payments and Payment Services (M/26) and SAMA's Implementing Regulations (Arts 6–7), does a marketplace that (i) collects a buyer's reward, (ii) holds it pending completion, and (iii) pays it to a third-party broker less commission need a SAMA licence? Does the commercial-agent exclusion apply where the platform acts for both sides?
- **L5.** If a SAMA-licensed PSP's marketplace product (e.g., sub-merchant split settlement) is used, what contractual wording and fund-flow structure ensure Muwakkil is *not* deemed to hold or control client money? May the PSP delay settlement on Muwakkil's instruction (conditional release), and does that instruction itself amount to a payment service?
- **L6.** For vehicles: is there any Ministry of Commerce / Transport General Authority / Muroor licence, activity code or prohibition applying to a person who, for a fee, finds a used car for a buyer without taking title? What ISIC-4 activity must the platform and the individual finder hold?
- **L7.** For distinctive number plates: is private brokerage of plate transfers lawful, and may a platform advertise "wanted" plates and take a fee?
- **L8.** Does the Anti-Commercial Fraud Law or the E-Commerce Law expose an intermediary platform to liability for counterfeit/non-conforming parts or tampered odometers supplied by a broker it introduced, particularly where the platform takes a success fee? What terms and takedown practices mitigate this?
- **L9.** VAT: is Muwakkil's supply (a) only its commission to the broker, or (b) under amended Art. 47(3) of the VAT Implementing Regulations (effective 1 Jan 2026) and ZATCA's Dec 2025 deemed-supplier guideline, the whole brokerage service to the buyer? Which specific features (collecting the reward, conditional release, dispute decisions, setting the commission) take the platform out of the listing/payment-processing carve-out? What must the invoice chain look like when the broker is an unregistered individual?
- **L10.** Can individual Saudi finders lawfully earn rewards under a freelance document (which profession code?) and can expatriates lawfully participate at all? What onboarding checks protect the platform from Anti-Concealment Law liability?
- **L11.** PDPL: is Muwakkil required to register in the National Register of Controllers and/or appoint a DPO? What is the lawful basis and consent wording for disclosing a requester's contact data to multiple brokers? May the service be hosted outside KSA?
- **L12.** Precious metals: does introducing buyers to gold/jewellery sellers for a fee require a precious-metals licence or trigger AML obligations for the platform?
- **L13.** What changes will the reported new Consumer Protection Law (said to take effect ≈ May 2027) make to intermediary-platform obligations and liability, and should terms be drafted to it now?
- **L14.** Which forum has jurisdiction over a SAR 500–5,000 dispute between a consumer and an individual broker introduced by the platform, and can platform terms validly impose in-app binding determination or SCCA online arbitration on consumers?

### (d) Minimum compliance stack

**30-day pilot (designed to avoid the red flags rather than license around them)**

| Element | Choice | Official fee found |
|---|---|---|
| Categories | Used cars, spare parts, electronics only. **Exclude** real estate (unless responders are Fal-verified *and* L1–L3 answered), gold/jewellery, plates | — |
| Entity | Existing commercial registration with e-commerce activity; authenticate the app with Saudi Business Center | Authentication free [S35]; CR fee NOT FOUND |
| Money flow | Option A: no principal through the platform. Charge only the platform fee via a standard gateway, or invoice brokers manually. No wallet, no stored balance | Gateway: Telr publishes mada 1%, cards 2.60–3% + SAR 1 [S24]; others unpublished |
| Brokers | Saudi nationals or CR-holding establishments only; collect ID/CR and IBAN; written broker terms (lawful status, no reuse of customer data, no counterfeit goods) | — |
| Data | Explicit consent screen at request time; privacy policy; masked phone/in-app chat until the requester accepts an offer; KSA-region hosting if feasible; breach log and 72-hour procedure | — |
| Disclosures | E-Commerce Law disclosures; "intermediary only" terms; complaints channel and decision rule | — |
| Marketing | No paid influencers; no unsolicited SMS/WhatsApp | — |
| VAT | Below thresholds: do not charge VAT; keep records | — |
| Legal | One fixed-fee consultation covering L4, L6, L10, L11 before launch | NOT FOUND |

**Scaled business**

| Element | Requirement | Official fee found |
|---|---|---|
| Real estate | Establishment Fal brokerage licence + Fal platform licence; REGA technical linkage; Fal verification of every responder; brokerage contracts deposited on REGA platform; ad licences; Saudi-only brokerage staff | Fal establishment SAR 1,000/yr; individual SAR 300/yr [S8]; platform-licence fee NOT FOUND |
| Payments | Licensed PSP marketplace product with sub-merchant KYC and split settlement (Option B), documented so the PSP holds funds; or SAMA licensing if self-held (not realistic for this founder) | Fees by quote; fines for unlicensed activity up to SAR 25m [S18] |
| Data | PDPL programme: registration/DPO if required, records of processing, transfer mechanism, processor contracts, breach response | Fines up to SAR 5m [S33] |
| Tax | VAT registration at SAR 375,000 (RECALL), Fatoora e-invoicing integration; structure the platform to stay inside the deemed-supplier carve-out or price in 15% on the full reward [S38]; verify and record each broker's VAT/residency status | Thresholds NOT VERIFIED this session |
| Identity / KYC | Nafath-based identity verification; Wathq CR checks; REGA licence checks | Costs NOT FOUND |
| Consumer law | Re-paper terms for the reported 2027 Consumer Protection Law | — |
| Advertising | Mawthooq-licensed influencers only; REGA ad licences for property | Recalled SAR 15,000 / 3 yrs — NOT VERIFIED |

---

## Disconfirming / negative evidence

1. **The highest-value category is the most closed.** Real estate offers the largest rewards, yet it is the category with a licensing wall, a platform-licensing regime, 100% Saudization, mandatory registered contracts and — since May 2026 — per-ad licensing. 70+ licensed platforms and 117,000+ licensed brokers already operate inside that regime [S7][S10]. A solo founder at 8 hours/week entering it compliantly is implausible in the short term.
2. **The "reward held until completion" trust feature — arguably the model's main differentiator from a classifieds "wanted" post — is exactly the feature that triggers payments regulation.** Removing it (Option A) leaves a lead-generation board with voluntary fee payment; keeping it requires PSP integration and broker KYC that informal brokers may refuse.
3. **The state already supplies trust infrastructure for the big-ticket categories** (REGA-registered brokerage contracts and licence look-ups for property [S2][S12]; Absher's vehicle-sale flow for cars — RECALL). This narrows the problem Muwakkil can charge for.
4. **Compliant supply may be thin outside real estate.** If informal sourcers in cars/parts/electronics are disproportionately expatriates working outside their status (documented for real estate [S15]; assumed, not evidenced, elsewhere), a compliance-gated platform excludes much of the supply that makes the marketplace liquid.
5. **Enforcement is active.** REGA has stated it seizes unlicensed platforms and publicises fines up to SAR 200,000 [S3][S7]; SDAIA is publishing PDPL penalties [S31][S32]. "Launch first, license later" is riskier in late 2026 than it was in 2022.
6. **Regulatory churn.** REGA rewrote the advertising/platform rules in 2026 and is introducing five-tier classification in 2027 [S12][S16]; a new Consumer Protection Law is reported for 2027 [S30]. Compliance is a recurring cost, not a one-off.
7. **Tax law now penalises the "full-service" version of the model.** The 2026 VAT deemed-supplier rule means that the more Muwakkil controls payment, terms and complaints, the more likely it is to be taxed as if it supplied the broker's service itself [S38]. The features that create trust are the same features that create VAT and payments-law exposure.
8. **Unit economics leave little room for compliance cost.** At ≈SAR 80 revenue per deal, a single SAR 5,000-class REGA fine [S14] equals ~60 deals of revenue; one SAR 200,000 maximum fine equals 2,500 deals.

**Counter-points (evidence that the model is not blocked):** no source found prohibits charging a finder's fee for sourcing cars, parts, electronics or clothing; licensed PSPs openly sell marketplace split-payment products in KSA [S21][S22]; e-store authentication is free [S35]; and Fal licensing for individuals is cheap [S8], so a Fal-only property vertical is at least conceivable at a later stage.

## Gaps

- **Primary texts not read.** REGA law/regulations, the May 2026 advertising regulation, SAMA Implementing Regulations Arts 6–7 (exclusions wording), the E-Commerce Implementing Regulations' platform article — all need direct reading once `rega.gov.sa`, `rulebook.sama.gov.sa`, `laws.boe.gov.sa`, `mc.gov.sa`, `sdaia.gov.sa`, `zatca.gov.sa` are reachable.
- **Not searched (budget exhausted) — all RECALL items above:** vehicle brokerage licensing and ISIC codes; Absher vehicle-sale mechanics and fees; Mojaz; plates (legality of private trading, transfer fees, auctions); SASO/anti-fraud liability for parts; Precious Metals Law (and whether a 2025 replacement exists) and AML thresholds; freelance-document professions; Anti-Concealment Law details; new Commercial Register Law; VAT thresholds and e-invoicing waves (the marketplace deemed-supplier rule *was* found — [S38] — but its exact wording and ZATCA's guideline were not read); PDPL transfer/registration rules; CST anti-spam; Balagh Tijari/Taradhi/SCCA small-claims procedures and fees; Nafath/Wathq commercial pricing; Mawthooq licence terms.
- **NOT FOUND even where searched:** Riyadh-only Fal licence count; Fal platform-licence fee and technical requirements; any text on sharing commission with unlicensed parties; whether a buyer request is an "advertisement"; SAMA guidance on marketplaces/escrow; whether PSP marketplace products support conditional holds and non-CR individual payees; official Moyasar/Tap/HyperPay rate cards; 2024–2026 amendments to the E-Commerce regulations; confirmation of the 2027 Consumer Protection Law.
- **Primary research needed:** (i) written quotes and marketplace-product terms from two PSPs; (ii) a call to REGA's 199011 line / written enquiry on whether a request-only app is a "real-estate platform"; (iii) interviews with 10–15 informal car/parts sourcers on nationality, CR/freelance status and willingness to be KYC'd; (iv) a fixed-fee Saudi counsel opinion on L1–L4.

## Sources

All entries: Read = **snippet** (search-engine extract; full page not opened — see access limits).

| ID | Claim supported | Title | Publisher | URL | Published | Read | Type | Confidence |
|---|---|---|---|---|---|---|---|---|
| S1 | Definition incl. electronic brokerage; licence conditions; 2.5% and 5% deposit; Impl. Regs date 27/06/1444H; later board decision 19/05/1445H | Real Estate Brokerage Report; Implementing Regulations PDF; law pages | REGA | https://rega.gov.sa/media/wkfdtv3y/تقرير-الوساطة-العقارية.pdf ; https://rega.gov.sa/media/bjolfph0/اللائحة-التنفيذية-لنظام-الوساطة.pdf | undated / 1444H | snippet | official | Medium–High |
| S2 | Art. 14 commission wording; licence requirement; registration of contracts | Real Estate Brokerage Law (English) | REGA | https://rega.gov.sa/media/epbftwqe/real-estate-brokerage-law.pdf | 2022 | snippet | official | High |
| S3 | Arts 18–19 violations and penalties (≤SAR 200,000; suspension ≤1 yr) | نظام الوساطة العقارية | Bureau of Experts (laws.boe.gov.sa) | https://laws.boe.gov.sa/BoeLaws/Laws/LawDetails/f1bfd1f1-0c50-468e-b9a5-aeee008e493a/1 | 2022 | snippet | official | High |
| S4 | 2.5% / 5% / SAR 200,000; doubling on repetition; 180-day transition | نظام الوساطة العقارية: 2.5% عمولة… ; 200 ألف ريال عقوبة… | Okaz; Sabq; Al-Jazirah | https://www.okaz.com.sa/ampArticle/2110786 ; https://sabq.org/article/EW7QfUb ; https://www.al-jazirah.com/2022/20220725/ec8.htm | Jul 2022 | snippet | press | Medium–High |
| S5 | Arts 7, 8, 14 details; equal split rule | تعرف على 24 مادة في نظام الوساطة العقارية; المادة 14 | Al-Eqtisadiah; Argaam; mustasher.com | https://www.aleqt.com/2022/07/22/article_2358466.html ; https://www.argaam.com/ar/article/articledetail/id/1575715 ; https://mustasher.com/library/real-estate-brokerage-law-1443/article-14 | 22 Jul 2022 | snippet | press / legal site | Medium–High |
| S6 | Fal licence family; platform licence granted to brokers with platforms; re-licensing | دليل رخص نظام الوساطة العقارية; press | REGA; Al-Watan; Al-Riyadh | https://rega.gov.sa/media/oi5bn4d4/دليل-رخص-نظام-الوساطة-العقارية.pdf ; https://www.alwatan.com.sa/article/1128471 ; https://www.alriyadh.com/2051469 | 2023–2024 | snippet | official / press | Medium–High |
| S7 | 71 platforms licensed; action against unlicensed platforms; 199011 | السعودية ترخص 71 منصة عقارية…; هيئة العقار ترخص 71 منصة | Al-Eqtisadiah; REGA | https://www.aleqt.com/2025/04/14/article_2759769.html ; https://rega.gov.sa/media-center/الأخبار-والإعلانات/هيئة-العقار-ت-رخص-71-منصة-عقارية-إلكترونية/ | 14 Apr 2025 | snippet | press / official | High |
| S8 | Fal fees SAR 300 (individual) / SAR 1,000 (establishment) per year | Issuance of a Fal licence for brokerage… | REGA e-services | https://eservicesredp.rega.gov.sa/e-services/issuance-of-real-estate-licenses/issuance-of-a-fal-license-for-brokerage-and-ad-licensing-for-brokers | undated | snippet | official | Medium–High |
| S9 | Training course costs (conflicting) | رسوم رخصة فال 2026…; خطوات إصدار رخصة فال | sena3.com; Aqar help centre | https://sena3.com/articles/fal-license-fees-2026 ; https://help.aqar.fm/ar/articles/8034174 | 2024–2026 | snippet | company / blog | Low–Medium |
| S10 | 117,691 licences; 1.1m contracts to end-Jun 2026 | هيئة العقار تختتم ملتقى الوساطة العقارية الثالث…; 1.1 مليون عقد | SPA; Al-Bilad | https://www.spa.gov.sa/N2637044 ; https://albiladdaily.com/2026/07/20/1-1-مليون-عقد-عبر-الوساطة-العقارية/ | Jul 2026 | snippet | official news agency / press | High |
| S11 | ~46k active licences early 2024; 64% individuals | هيئة العقار توضح أعداد رخص وعقود الوساطة… | Argaam | https://www.argaam.com/ar/article/articledetail/id/1677206 | early 2024 | snippet | press | Medium |
| S12 | 2026 Marketing & Advertising Regulation: issue, scope, ad licence, repeal of earlier standards | هيئة العقار تُصدر لائحة التسويق والإعلانات العقارية… | SPA; Al-Jazirah | https://www.spa.gov.sa/N2575449 ; https://www.al-jazirah.com/2026/20260503/ec1.htm | 1–3 May 2026 | snippet | official news agency / press | High |
| S13 | Board Decision 2/35/M/26; text of regulation; "no ad without Fal" | قرار رقم (٢/٣٥/م/٢٦)…; اللائحة التنظيمية…; هيئة العقار: لا إعلان عقاري دون رخصة فال | decreesa.com (gazette mirror); Slaati | https://arabic.decreesa.com/p/515707/ ; https://arabic.decreesa.com/p/515708/ ; https://slaati.com/2026/07/19/p2852444.html | May–Jul 2026 | snippet | gazette mirror / press | Medium–High |
| S14 | Platform registration + technical linkage; Impl. Regs Arts 16–17; violations table (SAR 5,000 class A) | بقرار هيئة العقار: إطلاق اللائحة التنظيمية…; اللائحة التنفيذية | Okaz; Umm Al-Qura | https://www.okaz.com.sa/economy/saudi/2246646 ; https://www.uqn.gov.sa/details?p=21268 | 2023; 2026 | snippet | press / official gazette | Medium |
| S15 | 100% Saudization of brokerage professions from 1 Oct 2021; concealed expatriate brokers | قرارات توطين الأنشطة والمهن العقارية…; توطين مكاتب العقار… | MHRSD; Sabq | https://www.hrsd.gov.sa/en/node/899551 ; https://sabq.org/saudia/2ajvgtmf2c | Oct 2021 | snippet | official / press | Medium–High |
| S16 | Five-tier classification; results Feb 2027 | (Okaz economy item); REGA consultation notice | Okaz; REGA | https://www.okaz.com.sa/economy/na/2257633 ; https://rega.gov.sa/media-center/الأخبار-والإعلانات/الهيئة-العامة-للعقار-تطرح-مسودتي-دليل-تصنيف-المنشآت-المرخصة-لنشاط-الوساطة-والتسويق-العقاري-و-دليل-تصنيف-المنشآت-المرخصة-لنشاط-المزادات-العقارية-عبر-منصة-استطلاع/ | 2026 | snippet | press / official | Medium |
| S17 | Commercial-agent and limited-network wording; in-force date 13/6/2023 | Implementing Regulations of Payments and Payment Services Law | SAMA Rulebook | https://rulebook.sama.gov.sa/en/implementing-regulations-payments-and-payment-services-law ; https://www.sama.gov.sa/en-US/LawsRegulations/DocLib/Implementing_Regulations_for_Law_of_Payments_and_Payment_Services-EN.pdf | Jun 2023 | snippet | official | Medium |
| S18 | Law Art. 12 penalties; fine ≤ SAR 25m | Law of Payments and Payment Services | SAMA Rulebook; MISA; Saudipedia | https://www.rulebook.sama.gov.sa/en/node/1195 ; https://misa.gov.sa/app/uploads/2025/08/Law-of-Payments-and-Payment-Services.pdf ; https://saudipedia.com/en/law-of-payments-and-payment-services-in-saudi-arabia | 2021 (law) | snippet | official / reference | Medium–High |
| S19 | SAMA issued Implementing Regulations (announcement) | البنك المركزي السعودي يصدر اللائحة التنفيذية… | SPA; Argaam | https://www.spa.gov.sa/w1933152 ; https://www.argaam.com/ar/article/articledetail/id/1655295 | Jul 2023 | snippet | official news agency / press | High |
| S20 | Art. 7 lists 17 exclusions; 2023 regs replaced Jan 2020 PSPR; micro vs major licence | SAMA Payment Licence: Micro vs Major (2026 Guide) | saudicompliance.com | https://saudicompliance.com/en/licensing/payment-institution-licence/ | 2026 | snippet | company (consultancy) | Low–Medium |
| S21 | Marketplace sub-merchants, split payments, KYC onboarding | Payment Solutions for Platforms & Marketplaces | Moyasar | https://moyasar.com/en/solutions/platforms-and-marketplaces/ | undated | snippet | company | Medium |
| S22 | Marketplace onboarding, splits, commission deduction, payouts | Power your marketplace in Saudi Arabia | Tap Payments | https://www.tap.company/en-sa/products/marketplaces | undated | snippet | company | Medium |
| S23 | Moyasar pricing not public; refund timings | FAQs | Moyasar | https://www.moyasar.com/en/resources/faqs | undated | snippet | company | Medium |
| S24 | mada 1%; cards 2.60–3% + SAR 1 | Tiered pricing plans | Telr | https://telr.com/sa-en/pricing/ | undated | snippet | company (official pricing) | Medium–High |
| S25 | Third-party fee estimates (Tap, PayTabs, HyperPay, Moyasar); Al Rajhi POS schedule | Saudi payment gateway fees for startups 2026; Payment gateway Saudi Arabia; Reprice Debit and Credit for POS | startupik.com; nowpayments.io; Al Rajhi Bank | https://startupik.com/saudi-payment-gateway-fees-startups-2026/ ; https://nowpayments.io/blog/payment-gateway-saudi-arabia ; https://www.alrajhibank.com.sa/-/media/Project/AlrajhiPWS/Shared/Home/Business/Products/Reprice-Debit-and-Credit-for-POS-1.pdf | 2026 | snippet | blog / bank | Low (blogs); Medium (bank) |
| S26 | E-Commerce Law M/126 of 7/11/1440H; 26 articles; platform coverage | نظام التجارة الإلكترونية | Bureau of Experts; Ministry of Commerce | https://laws.boe.gov.sa/BoeLaws/Laws/LawDetails/360de590-0286-4fa5-a243-aa9100c31979/1 ; https://mc.gov.sa/ar/ECC/pages/default.aspx | 2019 | snippet | official | High |
| S27 | Implementing Regulations approved (Decision 200, 1441H) | وزير التجارة والاستثمار يوافق على اللائحة التنفيذية… | Al-Eqtisadiah; tashree.app | https://www.aleqt.com/2020/01/31/article_1755251.html ; https://tashree.app/ncar/regulations/2252 | 31 Jan 2020 | snippet | press / legal database | Medium–High |
| S28 | Intermediary-platform definition and duties; penalties ≤ SAR 1m; Business Platform since Mar 2023 | E-Commerce Law requirements for apps in Saudi Arabia, 2026; Saudi Arabia Regulates E-commerce | magist.io; Global Compliance News (Baker McKenzie) | https://magist.io/regulations/saudi-ecommerce ; https://www.globalcompliancenews.com/2020/03/16/saudi-arabia-regulates-e-commerce/ | 2020; 2026 | snippet | law firm / company | Medium |
| S29 | Platform not expressly liable for sellers' obligations; Ministry platform rules may impose direct duties | Digital Platform Terms in Saudi Arabia | hindlaws.com | https://hindlaws.com/en/blog/saudi-digital-platform-terms.html | undated (2026?) | snippet | law firm blog | Low–Medium |
| S30 | E-Commerce Law in force until new Consumer Protection Law ≈ May 2027 | E-Commerce Law in Saudi Arabia: Store Duties Until May 2027 | lawyersiddiqui.com | https://lawyersiddiqui.com/en/insights/e-commerce-law-saudi-arabia | Dec 2026 | snippet | law firm blog | Low (single source) |
| S31 | SDAIA penalty decisions; 72-hour breach notice; breach definition | «سدايا» تُصدر قرارات عقوبات بحق جهات خالفت نظام حماية البيانات الشخصية | Sabq | https://sabq.org/article/svp4tmt | 2025–2026 (exact date not captured) | snippet | press | Medium–High |
| S32 | SDAIA competent authority; same penalty decisions | (Okaz local item) | Okaz | https://www.okaz.com.sa/local/na/2254837 | 2026 (exact date not captured) | snippet | press | Medium–High |
| S33 | Fines up to SAR 5 million | PDPL series part 1 (Arabic) | PwC Middle East | https://pwc.com/m1/en/blogs/pdf/pdpl-series-part-1-ar.pdf | undated | snippet | professional firm | Medium |
| S34 | 2019 draft and 2020 amendment consultation (refund method); no 2025–26 amendment found | تعديل اللائحة التنفيذية لنظام التجارة الإلكترونية | my.gov.sa e-participation; Al-Watan | https://eparticipation.my.gov.sa/e-consultations/consultations/legal/legal-consultation-18/ ; https://www.alwatan.com.sa/article/1062116 | Nov–Dec 2020 | snippet | official / press | Medium |
| S35 | E-store authentication moved to Saudi Business Center 29 Mar 2023; free | توثيق المتجر الإلكتروني… (several guides) | adnovamarketing.com; mujabai.com; sbyp.sa | https://adnovamarketing.com/ar/blog/ecommerce-authentication-saudi-arabia/ ; https://mujabai.com/ecommerce-store-verification-saudi/ | 2025–2026 | snippet | blogs | Medium (consistent across several) |
| S36 | SAMA "digital brokerage" licence concerns finance companies | عزم تُعلن حصول منصة وصل على ترخيص…; موافقة مبدئية من ساما لوصل | Argaam; Al Arabiya | https://www.argaam.com/ar/article/articledetail/id/1927291 ; https://www.alarabiya.net/aswaq/companies/2025/08/04/موافقة-مبدئية-من-ساما-لـوصل-لمزاولة-الوساطة-الرقمية | Aug 2025 | snippet | press | Medium |
| S37 | Commercial-agent exclusion analysis (UK law — comparative only) | Marketplace payment services authorisation guide | MEMA Consultants | https://memaconsultants.com/resources/guides/marketplace-payment-services-authorisation | undated | snippet | consultancy | Low (not KSA authority) |
| S38 | Marketplace deemed-supplier rule: Art. 47(3) effective 1 Jan 2026; resident non-registered suppliers; ZATCA guideline 25 Dec 2025; carve-outs | Approved amendments to the VAT Implementing Regulations; Updated VAT on deemed suppliers guidelines; VAT and Electronic Marketplaces in Saudi Arabia; Saudi Arabia amends the VAT Implementing Regulations; Guideline for Persons Liable to Pay Tax in Special Cases (Deemed Suppliers) | PwC; KPMG; Grant Thornton; DLA Piper; ZATCA | https://www.pwc.com/m1/en/services/tax/me-tax-legal-news/2025/approved-amendments-to-the-vat-implementing-regulations.html ; https://kpmg.com/us/en/taxnewsflash/news/2026/01/tnf-saudi-arabia-updated-vat-on-deemed-suppliers-guidelines-amendments-to-excise-tax-on-sweetened-beverages.html ; https://www.grantthornton.sa/insights/articles-and-publications/vat_and_electronic_marketplace_in_saudi_arabia/ ; https://www.dlapiper.com/insights/publications/gulf-tax-insights/2025/gulf-tax-insights-may-2025/saudi-arabia-amends-the-vat-implementing-regulations ; https://zatca.gov.sa/en/HelpCenter/guidelines/Documents/Guideline-for-Persons-Liable-to-Pay-Tax-in-Special-Cases-Deemed-Suppliers.pdf | Apr 2025 – Feb 2026 | snippet | professional firms / official | Medium–High |
| R* | All items marked RECALL | — (no source retrieved) | Verify at: mc.gov.sa, laws.boe.gov.sa, absher.sa, zatca.gov.sa, sdaia.gov.sa / dgp.sdaia.gov.sa, cst.gov.sa, hrsd.gov.sa / freelance.sa, moj.gov.sa (Taradhi), sadr.org (SCCA), gamr.gov.sa | — | — | not read | analyst recall | Low–Medium; UNVERIFIED |
