# Muwakkil — Verification Log

**Date:** 20 December 2026

During the research, no source page could be opened. After the deliverables were written, the founder approved access to eight hosts: `rega.gov.sa`, `laws.boe.gov.sa`, `www.rulebook.sama.gov.sa`, `zatca.gov.sa`, `mc.gov.sa`, `www.stats.gov.sa`, `haraj.com.sa` and `apps.apple.com`. This log records which claims the study relies on were then checked on the original page, and what was found.

## Pages that could be read

| Source | Page | Read on |
|---|---|---|
| REGA | Real Estate Brokerage Law, official English translation (PDF) | 20 Dec 2026 |
| REGA | News release "هيئة العقار تُرخص (71) منصة عقارية إلكترونية", published 14 April 2025 | 20 Dec 2026 |
| ZATCA | Guideline for Persons Liable to Pay Tax in Special Cases — Deemed Suppliers (PDF) | 20 Dec 2026 |
| Haraj | FAQ on fees | 20 Dec 2026 |
| Apple App Store (Saudi and Kuwaiti storefronts) | Listings for Deal, Speero, Yabeek and وسطاء | 20 Dec 2026 |

## Pages that still could not be read

| Host | Result |
|---|---|
| `laws.boe.gov.sa` (Bureau of Experts) | Connection reset by the site |
| `www.rulebook.sama.gov.sa` (SAMA rulebook) | Site returned an error (502) |
| `mc.gov.sa` (Ministry of Commerce) | The site's own bot protection refused the request |
| `www.stats.gov.sa` (GASTAT) | The document address used in the source database no longer exists (404) |

The claims that rest on these sources — SAMA payment-licensing penalties, the E-Commerce Law text, the Ministry's 2025 complaint and counterfeit figures, and GASTAT household income — remain at search-result level, as labelled in the documents.

## Results

| # | Claim in the study | Source ID | Result | What the original says |
|---|---|---|---|---|
| 1 | Real-estate brokerage, including brokerage "through electronic means", needs a REGA licence | D-S1, D-S2, C-S47 | **Confirmed** | Art. 1 defines real-estate brokerage to "include brokerage conducted through electronic means, such as websites, social media platforms, and the like". Art. 4(1): brokerage "shall not be permissible without obtaining a license from REGA". |
| 2 | Commission is 2.5% by default, and the parties may agree otherwise in writing | D-S2, A-S42, A-S63 | **Confirmed — it is a default, not a ceiling** | Art. 14(1): 2.5% of a sale, 2.5% of first-year rent, "unless the parties to the brokerage contract agree otherwise in writing". Art. 14(3): where one broker contracts with several parties to the same transaction, his total may not exceed that percentage. This resolves the "default or ceiling" question raised in `09_Saudi_Regulatory_Assessment.md`: a default, with a cap only on a broker paid by several parties to one deal. |
| 3 | The party who requests the service pays | A-S36 | **Confirmed in substance** | Art. 14(2): "The commission shall be borne by the party contracting with the real estate broker in the brokerage contract." |
| 4 | Fine up to SAR 200,000 for unlicensed brokerage | D-S3 | **Confirmed** | Art. 18(1) lists practising without a licence as a violation; Art. 19(1)(d): "a fine not exceeding 200,000 riyals", alongside warning, suspension up to one year and revocation. |
| 5 | 71 electronic real-estate platforms licensed; unlicensed platforms face action | D-S7, E-S54 | **Confirmed** | Release of 14 April 2025: 71 platforms licensed "برخصة فال للوساطة والتسويق العقاري للمنصات العقارية" after technical linkage with REGA; "المنصات غير المرخصة سيتم ضبطها واتخاذ الإجراءات النظامية بحقها". The count is as of April 2025 and may be higher now. |
| 6 | VAT deemed-supplier rule for marketplaces with resident, VAT-unregistered suppliers takes effect 1 January 2026 | D-S38 | **Confirmed** | The guideline: an electronic marketplace is deemed the supplier when it facilitates supplies "by resident suppliers who are not registered in the VAT system"; "47(3) of the Regulations will come into effect from 1 January 2026". |
| 7 | Muwakkil's current design may fall inside that rule | D-S38 | **Strengthened** | The exclusion (section 7.3 of the guideline) requires, among other conditions, that the marketplace does **not** determine the consideration or set binding rules for it, and does **not** claim the consideration from customers. A platform that publishes the reward amount and collects it, or deducts its share from it, would struggle to meet those conditions. A Saudi tax adviser should confirm. |
| 8 | Haraj charges 1% of every transaction, on the seller's honour | C-S1, A-S28, F-S26 | **Confirmed, with one correction** | 1% applies to sales, rentals, exchanges with money, and car ownership transfers for consideration; members pay "if Haraj was instrumental in the sale". **Correction:** the FAQ states "There are no fees for real estate." |
| 9 | Yabeek: self-described reverse market, few ratings | C-S57 | **Confirmed** | "Your request reaches providers"; 5.0 from 4 ratings; version 1.6.4. |
| 10 | وسطاء: one rating | C-S20 | **Updated** | 4.5 from 2 ratings on the Saudi storefront. Updated in the summary and Arabic report. |
| 11 | Speero: 3.6 from 718 ratings | C-S58, A-S44 | **Updated — the earlier figure came from a different storefront** | 3.8 from about 5,500 ratings on the Saudi storefront; version 4.14.3. Updated in the Arabic report. |
| 12 | Deal: request-first property app | C-S15, C-S19 | **Confirmed and strengthened** | "تطبيق ديل \| اطلب عقارك"; 4.2 from about 2,000 ratings on the Saudi storefront; ranked No. 35 in Lifestyle when checked; version 7.4.33. Deal has more real usage than the research found at search level, which strengthens the conclusion that request-first property is already taken. Updated in the summary and Arabic report. |

## Effect on the verdict

None of the checks contradicts a finding the verdict rests on. Three make it firmer: property brokerage through apps is clearly licence-gated (items 1, 4, 5); the tax rule is in force and the current reward design looks exposed to it (items 6, 7); and the closest request-first competitor in property has real traction (item 12). The Haraj correction (item 8) does not change any calculation in the study; the market-sizing workbook uses Haraj's 1% only for used cars.

## Not changed

The spreadsheets were not edited after verification. The figures that changed (app ratings) appear only as text in `03_Competitor_Database.xlsx`; the values there are the search-level figures, and this log supersedes them.
