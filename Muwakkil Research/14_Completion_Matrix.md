# 14 — Completion matrix: what the brief asked for and what was delivered

Date: 20 December 2026 · Workbook version with filters and live counts: `14_Completion_Matrix.xlsx`

This file checks every requirement of the original brief and of the follow-up message against the files in this folder. It does not repeat findings. It says where each requirement is answered, how deep the evidence goes, and what is missing.

**Status codes**
- **DONE**: addressed as fully as public evidence allows.
- **DONE (DESK ONLY)**: addressed with desk evidence, but only interviews, Muwakkil data or a paid test can settle it (named in the row).
- **PARTIAL**: part of the requirement is missing (named).
- **BLOCKED**: could not be done here (missing data, blocked host or missing key).

## 1. Totals

| Status | Original brief | Follow-up request |
|---|---|---|
| DONE | 89 | 10 |
| DONE (DESK ONLY) | 8 | 0 |
| PARTIAL | 11 | 0 |
| BLOCKED | 2 | 1 |
| NOT DONE | 0 | 0 |
| **Total** | **110** | **11** |

**Requirements that are not fully done**, and the reason in one line each:

- **P1.2 · PARTIAL**: Install the relevant skills, plugins and research tools. Missing: Firecrawl plugin, Firecrawl workflows, Last30Days, GPT Researcher and Tavily not installed: each needs an API key and paid credits, a blocked host, or (Last30Days) an unreviewed Stop hook. To close: Supply API keys and allow the hosts (cost table in file 00); approve any paid credits.
- **P1.3 · PARTIAL**: Prioritise competitive-landscape, market-sizing-analysis, startup-financial-modeling, startup-metrics-framework. Missing: The skills' own templates and checklists were not run. To close: Run each skill against files 03, 06 and 07 as an independent cross-check.
- **P1.4 · BLOCKED**: Use Find Skills to discover additional skills. Missing: No catalogue search was run. To close: Allow skills.sh, or search the catalogue from another machine.
- **P1.7 · PARTIAL**: Verify installed tools work through actual test searches. Missing: Tools that were not installed could not be tested. To close: Test them after keys and hosts are provided.
- **P2.2 · BLOCKED**: Read the available project documents. Missing: Historical traction (">100 brokers, ~20 operations") is unverified. To close: Fill in file 17 (Operations, Brokers, App_Capabilities) or attach the Muwakkil repository.
- **C1 · DONE (DESK ONLY)**: Identify genuine problems of Saudi consumers. Missing: No interviews; online complaints over-represent bad experiences. To close: 10 buyer interviews (file 10 §9.1).
- **C2 · DONE (DESK ONLY)**: Will customers pay someone to find cars, parts, property and other products? Missing: No Saudi evidence of paying for a car or parts finder. To close: Paid test: Offer A (file 10).
- **C3 · DONE (DESK ONLY)**: Analyse real public discussions, reviews, complaints and comments. Missing: Small, unsystematic samples; Reddit/X/TikTok blocked. To close: Manual 14-day sampling of Haraj "مطلوب" posts (file 18 gap 1).
- **C4 · PARTIAL**: Frequency, severity and financial impact of the problems. Missing: No measured frequency or loss figures. To close: Interviews + test log.
- **CA2 · PARTIAL**: Compare models, pricing, target customers, acquisition, strengths, weaknesses, reviews, advantages, traction. Missing: Traction and revenue mostly undisclosed ("NF"); acquisition channels inferred. To close: Ask competitors' brokers in interviews (Desk_vs_Primary Q18–19).
- **E3 · DONE (DESK ONLY)**: Customer acquisition cost. Missing: No Saudi marketplace discloses CAC. To close: Measure cost per enquiry in the 30-day test.
- **E4 · DONE (DESK ONLY)**: Broker acquisition cost. Missing: Founder time not costed. To close: Log hours and cost per onboarded broker in the test.
- **E7 · DONE (DESK ONLY)**: Transaction conversion rates. Missing: No Saudi request-to-deal rate. To close: Paid test.
- **L2 · PARTIAL**: Broker availability. Missing: No count of active car or parts brokers in Riyadh. To close: Broker interviews; recruitment log in the test.
- **L3 · DONE (DESK ONLY)**: Time to first qualified offer. Missing: Not measurable without operating. To close: Record in the test.
- **L4 · DONE (DESK ONLY)**: Request fulfilment rate. Missing: —. To close: Record in the test.
- **L6 · PARTIAL**: Broker incentives and retention. Missing: No Saudi broker retention data. To close: Own data (file 17 Brokers sheet).
- **L7 · PARTIAL**: Customer retention. Missing: —. To close: Own data.
- **R1 · PARTIAL**: Use current official sources. Missing: No regulation read in full; most citations at snippet level. To close: Saudi lawyer review (file 09 §6).
- **R5 · PARTIAL**: Handling customer funds. Missing: Not confirmed in the rulebook. To close: Lawyer question (Desk_vs_Primary Q12).
- **K1 · PARTIAL**: As detailed as the evidence warrants, no arbitrary limits. Missing: Round-2 search budget (200 searches) ran out partway through threads I and J; planned searches are listed as gaps. To close: More searches with a second search index (Tavily or Firecrawl).

## 2. Original brief, requirement by requirement


### Phase 1 · Research environment

| ID | Requirement | Status | Where | Evidence depth | Missing |
|---|---|---|---|---|---|
| P1.1 | Inspect the eight listed GitHub repositories | DONE | 00 | All eight cloned read-only into isolated folders and reviewed | — |
| P1.2 | Install the relevant skills, plugins and research tools | PARTIAL | 00 | Installed: 4 wshobson skills + startup-idea-validator; find-skills already present | Firecrawl plugin, Firecrawl workflows, Last30Days, GPT Researcher and Tavily not installed: each needs an API key and paid credits, a blocked host, or (Last30Days) an unreviewed Stop hook |
| P1.3 | Prioritise competitive-landscape, market-sizing-analysis, startup-financial-modeling, startup-metrics-framework | PARTIAL | 00, 03, 06, 07, 12 | Installed, but none was invoked as a skill. Their frameworks were applied by hand: five forces (03), top-down and bottom-up sizing (06), 3-year model (07), LTV:CAC and contribution metrics (07) | The skills' own templates and checklists were not run |
| P1.4 | Use Find Skills to discover additional skills | BLOCKED | 00 | find-skills was active, but its catalogue host (skills.sh) is blocked by the network policy | No catalogue search was run |
| P1.5 | Review security, source code, dependencies, compatibility and API requirements before installing | DONE | 00 (security review notes) | Code, hooks, network calls and keys checked for all eight repositories | — |
| P1.6 | Preserve and activate the existing Muwakkil skill | DONE | 00 | Loaded before any research; its rules (challenge assumptions, separate facts from assumptions) govern every file | — |
| P1.7 | Verify installed tools work through actual test searches | PARTIAL | 00 | Built-in web search tested live in English and Arabic. The installed skills are instruction files with no search function | Tools that were not installed could not be tested |
| P1.8 | Avoid redundant tools | DONE | 00 | Firecrawl workflows skipped as redundant (and blocked) | — |
| P1.9 | Get approval before subscriptions or paid credits | DONE | 00 | No paid credits or subscriptions used. Host access was requested from the founder (8 hosts approved in round 1) | — |
| P1.10 | Proceed to research without waiting for further approval | DONE | — | Research started immediately after setup | — |

### Phase 2 · Understand Muwakkil

| ID | Requirement | Status | Where | Evidence depth | Missing |
|---|---|---|---|---|---|
| P2.1 | Read the Muwakkil skill | DONE | — | Read in full | — |
| P2.2 | Read the available project documents | BLOCKED | 17 | No Muwakkil documents, code or data in this session. The attached repository (nasraljyan-sys/nn) is a different project | Historical traction (">100 brokers, ~20 operations") is unverified |
| P2.3 | Challenge the 10% assumption | DONE | 07 (RevenueModels, scenarios 1–6), 12, 15, 19 | Seven revenue models on one funnel; six 3-year scenarios; every input justified | Real reward levels and collection rates are unknown (see P2.2) |

### 3.1 Customer research

| ID | Requirement | Status | Where | Evidence depth | Missing |
|---|---|---|---|---|---|
| C1 | Identify genuine problems of Saudi consumers | DONE (DESK ONLY) | 04, 16 | 49 pain/complaint rows; category-by-category behaviour in 16 | No interviews; online complaints over-represent bad experiences |
| C2 | Will customers pay someone to find cars, parts, property and other products? | DONE (DESK ONLY) | 04 (Demonstrated WTP), 16, 15 (Desk_vs_Primary Q2) | 11 rows of demonstrated payment; no buyer-offered finder reward seen in ~20 Haraj wanted posts; Saudis pay brokers in property (2.5%) and plates (السعي) | No Saudi evidence of paying for a car or parts finder |
| C3 | Analyse real public discussions, reviews, complaints and comments | DONE (DESK ONLY) | 04, 16, 03 (Updates sheet) | Haraj posts and App Store reviews read as pages in round 2 (Deal, Speero, Soum, Aqar, Wasalt); round-1 forums seen as snippets | Small, unsystematic samples; Reddit/X/TikTok blocked |
| C4 | Frequency, severity and financial impact of the problems | PARTIAL | 04 (Frequency-severity, est.) | Analyst estimates from transaction volumes and complaint themes | No measured frequency or loss figures |
| C5 | Separate demonstrated willingness to pay from hypothetical interest | DONE | 04, 15, 16 | Separate "Demonstrated WTP" sheet; evidence classes DESK-V/DESK-E/NONE in 15 | — |

### 3.2 Global models

| ID | Requirement | Status | Where | Evidence depth | Missing |
|---|---|---|---|---|---|
| G1 | Saudi, regional and international businesses with similar models | DONE | 02 (25 cases), 18 (39 new; 64 in total), 03 | Round 2 cases (K) are search snippets only | High-stakes figures not re-checked against primary filings |
| G2 | Search the ten listed concepts (reverse marketplace … AI procurement) | DONE | 02, 18, Research_Notes B, G, K | All ten concepts used as search terms across threads B, G and K | — |
| G3 | Successes and failures: revenue models, growth, funding, challenges, documented reasons | DONE | 02 §3, §5–6; 18 §1–4 | Payer, fee, outcome and reason recorded per case; base rates over 64 cases | Revenue rarely disclosed for private companies |
| G4 | Why the model is less widespread than classifieds | DONE | 02 §4, 18 §4 | Seven design dimensions separating survivors from failures | — |

### 3.3 Competition

| ID | Requirement | Status | Where | Evidence depth | Missing |
|---|---|---|---|---|---|
| CA1 | Direct and indirect competitors incl. marketplaces, brokers, sourcing services and AI | DONE | 03 (46 rows + 4 new in Updates sheet) | Request apps, classifieds, car, parts, property, plates, B2B, AI assistants and informal channels | — |
| CA2 | Compare models, pricing, target customers, acquisition, strengths, weaknesses, reviews, advantages, traction | PARTIAL | 03 | Most cells filled; App Store ratings read as pages in round 2 | Traction and revenue mostly undisclosed ("NF"); acquisition channels inferred |
| CA3 | Does Muwakkil have a defensible advantage? | DONE | 03 (five forces), 12, 18 §4 | Answer: none yet; Wasalt and Deal already run the mechanic in property | — |

### 3.4 Economics

| ID | Requirement | Status | Where | Evidence depth | Missing |
|---|---|---|---|---|---|
| E1 | Is 10% commercially sustainable? | DONE | 07, 12, 19 | No: SAR 2.40 revenue per request on the evidence-adjusted funnel | — |
| E2 | Revenue per transaction | DONE | 07 UnitEconomics | Per deal, per paid deal and per request | — |
| E3 | Customer acquisition cost | DONE (DESK ONLY) | 07 Assumptions (cpr), 15 | ESTIMATE: Saudi Google CPC → SAR 73–220 per qualified request; social SAR 15–60 [L-S30–S32] | No Saudi marketplace discloses CAC |
| E4 | Broker acquisition cost | DONE (DESK ONLY) | 07 Assumptions (brk_cac), 15 | ASSUMPTION SAR 20–100 per broker; no disclosed benchmark found | Founder time not costed |
| E5 | Customer lifetime value | DONE | 07 UnitEconomics (v1 and v2 methods) | v2 includes operating cost per request | Repeat and referral rates are assumptions |
| E6 | Contribution margin | DONE | 07 UnitEconomics, ScenarioComparison, LeanScenarios | Per request, per deal and per operating mode | — |
| E7 | Transaction conversion rates | DONE (DESK ONLY) | 07, 15 | Foreign proxies only: US dealer leads 6–9%; Airtasker ≈36% booked; property leads 0.4–1.2% | No Saudi request-to-deal rate |
| E8 | Operating expenses | DONE | 07 Assumptions (people, tech, admin), 15 | Salaries, GOSI ≈12.75%, Nitaqat thresholds, CR and legal fees sourced [L] | Salary aggregators disagree |
| E9 | Break-even point | DONE | 07 UnitEconomics, Annual, ScenarioComparison, 19 §4.4 | Break-even requests/deals and break-even conversion by acquisition cost | — |
| E10 | Required monthly transaction volume | DONE | 07 RevenueModels (requests to cover SAR 15k/60k/150k), UnitEconomics | — | — |
| E11 | Compare subscriptions, lead fees, fixed fees and other commission structures | DONE | 07 RevenueModels (A–G), scenarios 3–5, 19 §2–5 | Seven models; three alternative full scenarios | — |
| E12 | Separate transaction value, broker reward and Muwakkil revenue | DONE | 07 UnitEconomics, 12 finding 1 | — | — |

### 3.5 Liquidity

| ID | Requirement | Status | Where | Evidence depth | Missing |
|---|---|---|---|---|---|
| L1 | Chicken-and-egg problem | DONE | 08 §2 | — | — |
| L2 | Broker availability | PARTIAL | 08, 15 (Q19) | Property: 86k+ licensed brokers (REGA). Cars, parts, plates: NOT FOUND | No count of active car or parts brokers in Riyadh |
| L3 | Time to first qualified offer | DONE (DESK ONLY) | 08 §4.6 | Targets set; no published benchmark | Not measurable without operating |
| L4 | Request fulfilment rate | DONE (DESK ONLY) | 07 (fill), 08, 15 | No marketplace publishes fill rates; Airtasker proxy only | — |
| L5 | Customer-to-broker ratios | DONE | 08 §4.3 | Sizing rule from the three-offers target (ESTIMATE) | — |
| L6 | Broker incentives and retention | PARTIAL | 08, 07 (brk_churn) | Angi pro churn 6–6.5%/month as a benchmark [L-S52] | No Saudi broker retention data |
| L7 | Customer retention | PARTIAL | 07 (repeat), 16 | Low-frequency categories; repeat 0.3–0.6% a month (ASSUMPTION) | — |
| L8 | Disintermediation | DONE | 08 §4.8, 18 §6, 19 §2 | Zhubajie, Haraj honour fee, survivors' charge-before-outcome rule | Muwakkil's own leakage unknown |
| L9 | Methods to keep supply and demand in balance | DONE | 08 §4 | — | — |
| L10 | Practical Riyadh-first operating model before national expansion | DONE | 08 §4–6, 10, 19 §7 | Expansion gate with numeric thresholds | — |

### 3.6 Trust & regulation

| ID | Requirement | Status | Where | Evidence depth | Missing |
|---|---|---|---|---|---|
| R1 | Use current official sources | PARTIAL | 09, 13, Research_Notes D and J | REGA and ZATCA pages read. Of the eight hosts approved, the Bureau of Experts, SAMA rulebook, Ministry of Commerce and GASTAT did not serve pages | No regulation read in full; most citations at snippet level |
| R2 | Brokerage licensing | DONE | 09 §4.1, §4.8 | Brokerage Law Art. 4 and Art. 19 verified on official pages | — |
| R3 | Electronic commerce | DONE | 09 §4.6 | — | — |
| R4 | Payment processing | DONE | 09 §4.7 | SAMA licensing reported; gateway fees sourced | Rulebook pages not read |
| R5 | Handling customer funds | PARTIAL | 09 §4.7 | Holding funds likely needs SAMA licensing (reported) | Not confirmed in the rulebook |
| R6 | Consumer protection | DONE | 09 §4.11 | — | — |
| R7 | Dispute resolution | DONE | 09 §4.11 | — | — |
| R8 | Personal data protection | DONE | 09 §4.10, 19 §6.4 | PDPL and SDAIA transfer rules; October 2026 draft amendments | — |
| R9 | Sector-specific rules | DONE | 09 §4.1–4.5, 16 | Property (REGA platform rules from 1 May 2026), vehicles, plates, parts, gold (AML) | Plate finder-fee legality unknown |
| R10 | Build trust and reduce off-platform completion | DONE | 08 §4.8, 09 §4.12, 18 §7, 19 §5 | — | — |
| R11 | Identify issues needing professional legal review | DONE | 09 §6 (14 questions, L1–L14) | — | — |

### 3.7 Sectors

| ID | Requirement | Status | Where | Evidence depth | Missing |
|---|---|---|---|---|---|
| S1 | Used cars | DONE | 05, 16 §2.1 | — | — |
| S2 | Car spare parts | DONE | 16 §2.2 | Part of thread I ran after the search budget was exhausted | Speero's current fee policy NOT FOUND |
| S3 | Car plates | DONE | 16 §2.3 | 19 plate requests in 42 Haraj results (page-level) | Legality of private finder fees unknown |
| S4 | Real estate | DONE | 16 §2.4–2.5, 09 §4.1 | Deal, Aqar, Wasalt, Bayut read as pages; REGA rules verified | — |
| S5 | Electronics | DONE | 16 | — | — |
| S6 | Clothing | DONE | 16 | — | Personal-shopper fee searches did not run (budget) |
| S7 | Jewellery | DONE | 16 | — | Gold-broker practice searches did not run (budget) |
| S8 | B2B procurement | DONE | 16 §2.11 | — | No Saudi intermediary commission rate found |
| S9 | Other promising categories found during research | DONE | 16 §2.12, 2.9 | Vehicle import and other intermediaries Saudis already pay | — |
| S10 | Rank sectors on demand, WTP, profitability, frequency, competition, complexity, scalability | DONE | 05 Scoring, 16 Table 2, 07 CategoryEconomics | Round-2 evidence shown moving each ranking | — |
| S11 | Name the strongest initial sector | DONE | 16 §3, 20 | — | — |

### 3.8 Market sizing

| ID | Requirement | Status | Where | Evidence depth | Missing |
|---|---|---|---|---|---|
| M1 | Defensible TAM, SAM, SOM | DONE | 06, 15 Sizing_Assumptions | Rentals reward found contradicted (≈SAR 500, not 900); rentals were outside SAM/SOM | Most sizing inputs are estimates (DESK-V 3, DESK-E 12, NONE 28) |
| M2 | Both bottom-up and top-down | DONE | 06 BottomUp, TopDown | — | — |
| M3 | Show every calculation, source, assumption and uncertainty | DONE | 06 Inputs, 15 | — | — |

### 3.9 Validation

| ID | Requirement | Status | Where | Evidence depth | Missing |
|---|---|---|---|---|---|
| V1 | 30-day Riyadh validation experiment | DONE | 10 | — | — |
| V2 | SAR 3,000 budget, 8 h/week, paid transactions not sign-ups | DONE | 10 §2, §5 | — | — |
| V3 | Success metrics, failure thresholds, channels, interview questions, decision criteria | DONE | 10 §6, §8, §9; 19 §4.4, §8; 20 §3, §5 | Round two found that Offer A as written cannot pay for its own enquiries even at its pass lines; three corrections and an economic pass rule were added (20 §3) and flagged at the top of 10 | — |

### 3.10 Alternatives

| ID | Requirement | Status | Where | Evidence depth | Missing |
|---|---|---|---|---|---|
| A1 | Existing multi-category marketplace | DONE | 07 scenario 6, 16, 12 | — | — |
| A2 | Specialised single-sector marketplace | DONE | 07 scenarios 3–5, 16, 19 | — | — |
| A3 | AI-powered personal sourcing platform | DONE | 12, 19 §6.5, Research_Notes G and M | — | No Saudi willingness-to-pay data for AI shopping help |
| A4 | AI-powered B2B procurement marketplace | DONE | 12, 16 §2.11, Research_Notes G | — | — |
| A5 | Preserve, specialise or change direction? | DONE | 20 | — | — |

### Phase 4 · Standards

| ID | Requirement | Status | Where | Evidence depth | Missing |
|---|---|---|---|---|---|
| ST1 | Search extensively in Arabic and English | DONE | 11 | 178 of 695 sources carry Arabic-script titles or claims | — |
| ST2 | Prioritise official statistics, authorities, competitor sites, app reviews, consumer discussions, founder interviews, academic and industry reports, case studies | DONE | 11 (Source type column) | 97 sources typed official (63 with a government web address), 29 app-store, 53 forum, classifieds or social, 29 academic | Founder interviews only as press-reported quotes |
| ST3 | Use authorised sources only | DONE | 11 | Public pages and search results only; no logins, paywalls or bulk scraping | — |
| ST4 | Analyse the evidence rather than collect links | DONE | All reports | — | — |
| ST5 | Original source, publication date and confidence for every important claim | DONE | 11, IDs in every file | Snippet-level for 646 of 695 sources | Pages not opened for most sources |
| ST6 | Distinguish facts, estimates, assumptions, unverified claims, missing information, primary-research questions | DONE | 15 (evidence classes, Desk_vs_Primary), labels in every file | — | — |
| ST7 | Never fabricate statistics, interviews, competitor revenues or demand | DONE | 13 (verification log) | No interviews claimed; NOT FOUND used where nothing was found; corrections logged | — |
| ST8 | Do not treat online engagement as proof of willingness to pay | DONE | 04, 16 | — | — |

### Phase 5 · Critical evaluation

| ID | Requirement | Status | Where | Evidence depth | Missing |
|---|---|---|---|---|---|
| CE1 | No flattery; skeptical-investor view | DONE | 12, 20 | — | — |
| CE2 | Strongest reasons it could succeed | DONE | 12, 18 §5 | — | — |
| CE3 | Strongest reasons it could fail | DONE | 12, 18 §6 | — | — |
| CE4 | Fundamental weaknesses of the model | DONE | 12 | — | — |
| CE5 | Risks that could make it unviable | DONE | 12, 19 §3–4 | — | — |
| CE6 | Overlooked opportunities | DONE | 12, 16, 19 §5 | — | — |
| CE7 | Most important assumptions to test | DONE | 12, 15, 20 | — | — |

### Deliverables

| ID | Requirement | Status | Where | Evidence depth | Missing |
|---|---|---|---|---|---|
| D1 | 1. Comprehensive market research report in Arabic | DONE | 01 | Round-one report plus an Arabic summary of round two (section 16) | Section 6 still shows version-1 model figures; a note at the top points to version 2 |
| D2 | 2. International case studies | DONE | 02, 18 | 64 cases | — |
| D3 | 3. Excel competitor database | DONE | 03 | 46 rows + 4 new (Updates 2026-12-20 sheet) | — |
| D4 | 4. Customer pain-point evidence database | DONE | 04 | — | — |
| D5 | 5. Sector opportunity ranking | DONE | 05, 16 | — | — |
| D6 | 6. TAM, SAM, SOM calculations | DONE | 06, 15 | — | — |
| D7 | 7. Editable three-year financial model | DONE | 07 | 1,803 formulas, 0 errors; six scenarios selected by one cell | — |
| D8 | 8. Marketplace liquidity strategy | DONE | 08 | — | — |
| D9 | 9. Saudi regulatory assessment | DONE | 09 | — | — |
| D10 | 10. Thirty-day validation plan | DONE | 10 | — | — |
| D11 | 11. Complete source database | DONE | 11 (xlsx + csv), Research_Notes | 695 sources; raw notes for all 13 threads | — |
| D12 | 12. Executive summary and final GO/PIVOT/STOP verdict | DONE | 12, 20 | 20 reassesses the verdict on the round-2 evidence | — |

### Closing instructions

| ID | Requirement | Status | Where | Evidence depth | Missing |
|---|---|---|---|---|---|
| K1 | As detailed as the evidence warrants, no arbitrary limits | PARTIAL | All | — | Round-2 search budget (200 searches) ran out partway through threads I and J; planned searches are listed as gaps |
| K2 | Do not stop after installation, planning or an outline | DONE | — | — | — |
| K3 | Do not develop features or modify the existing application | DONE | — | No application code touched (the app was not in this session) | — |

## 3. Skills and tools actually used

**Only two skills were invoked during the research:** the founder's Muwakkil skill and the spreadsheet skill. The five startup skills installed in Phase 1 were **not run as skills**. Their methods were applied by hand, as shown below. This is stated plainly because the brief asked for them to be prioritised.

| Kind | Skill / tool | Status | What it did, or why not |
|---|---|---|---|
| Skill | muwakal:muwakal (the founder's Muwakkil skill) | Invoked | Loaded first; its rules govern every file |
| Skill | anthropic-skills:xlsx | Invoked | Built and recalculated every workbook (zero formula errors) |
| Skill | competitive-landscape (wshobson) | Installed, not invoked | Five-forces method applied by hand in 03 |
| Skill | market-sizing-analysis (wshobson) | Installed, not invoked | Top-down and bottom-up method applied by hand in 06 |
| Skill | startup-financial-modeling (wshobson) | Installed, not invoked | 3-year model structure applied by hand in 07 |
| Skill | startup-metrics-framework (wshobson) | Installed, not invoked | LTV:CAC and contribution metrics applied by hand in 07 |
| Skill | startup-idea-validator | Installed, not invoked | Its 7-category rubric applied by hand to the scorecard in 12 and 20 |
| Skill | find-skills (vercel-labs) | Present, blocked | Catalogue host skills.sh blocked |
| Plugin / tool | Firecrawl plugin; Firecrawl workflows | Not installed | API key and paid credits; hosts blocked |
| Plugin / tool | Last30Days | Not installed | Reddit/HN hosts blocked; adds an unreviewed Stop hook |
| Plugin / tool | GPT Researcher | Not installed | Needs OpenAI and Tavily keys; paid per run |
| Plugin / tool | Tavily CLI | Not installed | API key; host blocked |
| Built-in tool | Web search | Used | Round 1: 7 research threads + lead-analyst follow-ups, each hitting its search cap. Round 2: 5 threads sharing 200 searches, exhausted partway through threads I and J |
| Built-in tool | Web page fetch | Used in round 2 only | Blocked in round 1. After host approvals, pages on haraj.com.sa, apps.apple.com, rega.gov.sa, zatca.gov.sa and a few official price pages were read: 49 sources |
| Built-in tool | Research subagents | Used | Round 1: 7 research + 2 writing subagents. Round 2: 5 research subagents (threads I–M) |
| Built-in tool | Python (openpyxl) + LibreOffice recalc | Used | All workbooks; scenario runs for the six-scenario comparison |
| Built-in tool | curl | Used | Re-checking claims on the four hosts that served pages (13) |

## 4. Evidence depth by research thread

| Thread | Topic | Round | Sources | Read as pages | Snippets only |
|---|---|---|---|---|---|
| A | Customer pain & willingness to pay | 1 | 61 | 0 | 61 |
| B | International business models | 1 | 56 | 0 | 56 |
| C | Saudi/GCC competitors | 1 | 63 | 0 | 63 |
| D | Saudi regulation | 1 | 39 | 0 | 39 |
| E | Market data & sizing | 1 | 55 | 0 | 55 |
| F | Marketplace economics & liquidity | 1 | 38 | 0 | 38 |
| G | AI sourcing & B2B alternatives | 1 | 61 | 0 | 61 |
| H | Lead analyst follow-up searches | 1 | 20 | 0 | 20 |
| I | Goods categories (parts, plates, electronics, fashion, gold) | 2 | 63 | 27 | 36 |
| J | Real estate, B2B, vehicle import | 2 | 36 | 19 | 17 |
| K | Global request marketplaces, round 2 | 2 | 85 | 0 | 85 |
| L | Financial-assumption benchmarks | 2 | 64 | 2 | 62 |
| M | AI automation and lean operations | 2 | 54 | 1 | 53 |
| **Total** | | | **695** | **49** | **646** |

Only 49 of 695 sources (7%) were read as full pages. The rest are search-engine summaries with title, publisher, date and URL. Each can be opened from `11_Source_Database.xlsx` or `11_Source_Database.csv`. Raw notes for every thread are in `Research_Notes/`. Claims re-checked on live pages are logged in `13_Verification_Log.md`.

## 5. Follow-up request, point by point

| ID | Request | Status | Where | Remaining limitation |
|---|---|---|---|---|
| N1 | Completion matrix comparing every requirement with the work done | DONE | 14 (this file) | — |
| N2 | Which research skills and tools were actually used | DONE | 14 §3 | — |
| N3 | All original sources and supporting evidence | DONE | 11 (xlsx + csv), Research_Notes (A–M), 13 | 646 of 695 sources are search snippets, not read pages |
| N4 | Expand beyond used cars to all relevant categories | DONE | 16, 07 CategoryEconomics, 15 Category_Assumptions, 03 Updates | Thread I ran out of search budget for fashion, gold and plate-dealer fees |
| N5 | Deeper global investigation of successful and failed request marketplaces | DONE | 18, Research_Notes K | Round-2 cases are snippet-level |
| N6 | Justify every financial assumption: opex, conversion, CAC, leakage | DONE | 15 Model_Assumptions (45 inputs × 6 scenarios), 07 Assumptions source column | 19 of 45 inputs have no direct evidence (NONE) and must be tested |
| N7 | Alternative business models, AI automation, lean operating scenarios | DONE | 19, 07 RevenueModels, LeanScenarios, AI_Automation | — |
| N8 | Muwakkil's historical transactions, broker activity, app capabilities | BLOCKED | 17 (template with automatic metrics) | No Muwakkil records or code were available in this session |
| N9 | Separate desk research from assumptions needing interviews or paid experiments | DONE | 15 Desk_vs_Primary (27 questions), Model_Assumptions "Decided by" | — |
| N10 | Full report, Excel files, sources, competitor database, editable model | DONE | 14–20 plus updated 03, 07, 11 | — |
| N11 | Reassess the GO / PIVOT / STOP verdict | DONE | 20 | — |

## 6. What no amount of desk research can supply

- **Muwakkil's own history.** Transactions, rewards, broker activity, leakage and app capabilities could not be examined: the code and data were not in this session. `17_Historical_Data_and_App_Review.xlsx` computes fill rate, close rate, collected take and broker activity automatically once filled in.
- **Customer and broker willingness to pay in Riyadh.** No interviews were run and none are claimed. File 10 has the guides; file 15 lists the 27 questions that decide the verdict and who can answer each one.
- **Legal answers.** File 09 §6 lists 14 questions for a Saudi lawyer.
