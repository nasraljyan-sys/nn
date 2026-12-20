# Phase 1 — Research environment report

Date: 2026-12-20

This file records what was inspected, what was installed, what was not, and why — so the limits of the research tooling are visible.

## Summary

| # | Tool / repository | Reviewed | Installed | Works here | Why |
|---|---|---|---|---|---|
| 1 | Find Skills — `vercel-labs/skills` | Yes | Already present (`find-skills` skill was already enabled on the account) | Partly | The skill is active. Its `npx skills find` catalogue lookup calls `skills.sh`, which this environment's network policy blocks, so no catalogue search could be run. |
| 2 | Firecrawl plugin — `firecrawl/firecrawl-claude-plugin` | Yes | No | No | Needs a Firecrawl account/API key (none configured) and the hosts `mcp.firecrawl.dev` / `api.firecrawl.dev`, which are blocked. Paid credits beyond the free tier — not used without approval. |
| 3 | Firecrawl Deep Research — `firecrawl/firecrawl-workflows` | Yes | No | No | The skill declares `FIRECRAWL_API_KEY` as *required*. Same blockers as #2. Redundant with the built-in deep-research capability. |
| 4 | Startup Business Analyst — `wshobson/agents` | Yes | **Yes** (4 skills) | **Yes** | Pure instruction files, no code, no hooks, no network calls. Installed: `competitive-landscape`, `market-sizing-analysis`, `startup-financial-modeling`, `startup-metrics-framework`. |
| 5 | Last30Days — `mvanhorn/last30days-skill` | Yes | No | No | Zero-key mode needs `reddit.com`, `hn.algolia.com` etc., all blocked here. It also registers a `Stop` hook that runs a Python script at the end of every turn; not appropriate to add unreviewed to this repo. Its extra sources (X, TikTok, Instagram) need paid/third-party keys. |
| 6 | GPT Researcher — `assafelovic/gpt-researcher` | Yes | No | No | Requires `OPENAI_API_KEY` **and** `TAVILY_API_KEY`; every run consumes paid credits. Not used without approval. |
| 7 | Startup Idea Validator — `usamadoescode/startup-idea-validator` | Yes | **Yes** | **Yes** | One instruction file, three reference files, one PDF-building script (`reportlab` only; no network, no shell, no `eval`). Its 7-category scoring rubric is applied in the executive summary. |
| 8 | Tavily CLI — `tavily-ai/cli` | Yes | No | No | Needs a Tavily API key or browser OAuth login, and `api.tavily.com` is blocked. |
| — | Existing **Muwakkil** skill | Yes | Preserved, loaded first | Yes | Read before any research; its "do not simply agree with me / separate facts from assumptions" rules govern this study. |

## What the research actually ran on

- **Built-in web search** — verified with live test queries in English and Arabic before the research started.
- **Built-in page fetching — did not work.** Every attempt to open a source page was refused by this environment's network policy, including the official Saudi sites (REGA, SAMA, ZATCA, GASTAT, Ministry of Commerce), Haraj, the app stores and the press. **All 393 sources were therefore read at search-result level only** — the title and the short extract a search engine returns — never as full pages. Each research thread also reached a cap on the number of searches it could run.
- **Seven parallel research threads plus one follow-up round by the lead analyst**: customer pain and willingness to pay; international business-model case studies; Saudi/GCC competitors; Saudi regulation; market-sizing data; marketplace economics and liquidity; AI-sourcing and B2B alternatives.
- **Spreadsheets** built with `openpyxl` and recalculated with LibreOffice to confirm zero formula errors.

## Round two (20 December 2026)

| Item | What happened |
|---|---|
| Research threads | Five more subagent threads: I goods categories, J real estate/B2B/vehicle import, K global cases, L financial benchmarks, M AI and lean operations. They shared a budget of 200 web searches, which ran out partway through threads I and J; the searches that could not run are listed as gaps in those notes. |
| Page reading | Worked for some hosts after the founder's approval. 49 round-two sources were read as full pages (haraj.com.sa, apps.apple.com, rega.gov.sa, zatca.gov.sa and a few official price pages). The Bureau of Experts, SAMA rulebook, Ministry of Commerce and GASTAT hosts did not serve pages. |
| Sources | 302 new sources; 695 in total (`11_Source_Database.xlsx` and `.csv`). |
| Skills actually invoked | Only the Muwakkil skill and the spreadsheet (xlsx) skill. The four wshobson startup skills and the startup-idea-validator stayed installed but were **not run**; their methods were applied by hand (details in `14_Completion_Matrix.md` §3). |
| Still not installed | Firecrawl (×2), Last30Days, GPT Researcher, Tavily: same reasons as above. No paid credits were used. |

## Security review notes

- All eight repositories were cloned read-only into isolated directories outside the project and inspected before anything was copied in.
- Nothing with install scripts, hooks, MCP servers or outbound network calls was installed.
- No API keys were created, requested, or stored. No subscriptions or paid credits were used.

## What you would gain by enabling the blocked tools

| If you add… | You get… | Cost |
|---|---|---|
| A Firecrawl key + allow its hosts | Bulk scraping of app-store reviews and Haraj "wanted" posts for larger, countable samples | Free tier is limited; paid beyond it |
| A Tavily key + allow its host | A second search index for cross-checking | Free tier ~1,000 credits/month |
| Reddit access (Last30Days) | Recent r/saudiarabia threads at volume | Free, but needs the hook reviewed |

## What the search-only limit means for you

- Figures quoted from official bodies are as reported in press extracts. Re-read each on the original page before using it in a pitch or a legal decision.
- No law or regulation was read in full. The regulatory assessment is a map of questions for a Saudi lawyer, not legal advice.
- App-store ratings, pricing pages and competitor traction are as shown in search extracts and may be out of date.
- No customer or broker was interviewed and the Muwakkil app's own data was not seen.
- At the end of the study you approved access to eight hosts (REGA, the Bureau of Experts, the SAMA rulebook, ZATCA, the Ministry of Commerce, GASTAT, Haraj and the App Store). Four of them served pages; the claims checked are listed in `13_Verification_Log.md`.

Enabling the blocked tools would increase the *sample size* and the *depth* of public evidence; on what was found, it is unlikely to reverse the direction of the verdict. The decisive missing evidence is primary — real paid transactions in Riyadh — which no tool can supply. See the 30-day validation plan.
