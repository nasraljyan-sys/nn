# The review before the first launch (29 December 2026, commit 40c1dab)

Four independent reviews: the launch tool, the trial's door, the database and the money, the real hosting. Every finding of "door" and "money" was repeated and confirmed by a second reviewer. The second look at "launch tool" and "hosting" was cut off; what is below from them rests on official pages or on an experiment, as marked. Nothing was hosted, and all money was simulated.

## Fixed

| What | Where |
|---|---|
| The entry code could be walked around: addresses with a dot, the `.rsc` twin of every page on Vercel, and forms posted to `/api…`, `/_next…`. No private data was exposed | `proxy.ts` names exactly what may pass; `tests/unit/door-matcher.test.ts` |
| The launch's outside check said the door held while it did not | `scripts/check-site.mjs` asks those addresses too |
| A crafted sign-in link could end on another site | `lib/auth/safe-next.ts`; `tests/unit/safe-next-prefix.test.ts` |
| The guide: Vercel's own sign-up page starts the trial, day 14 stops the periodic work, what going back brings back, closing at once, ending the payment, a counting period that lets a campaign be settled | `platform/docs/LAUNCH-GUIDE.md` |
| A failed settings step could print an earlier mail address in the public log | `conceal` in `scripts/launch-parts.mjs` |

## To fix, no database change

1. **Launch:** the new project's two keys are asked for only once; `INIT_FAILED` waits ten minutes for nothing; a wrong `OWNER_EMAIL` cannot be corrected by launching again.
2. **Speed:** `revalidatePath('/', 'layout')` in twelve places empties the homepage's remembered covers, about two seconds for the next visitor. `revalidatePath('/[locale]/(panel)', 'layout')` does not (measured).
3. **Terms form:** "reserve for clips in review" is required and does nothing. Take it out of the form, the list and the guide.
4. **Operations guide §5:** the copy command needs a reset database password, the Session pooler address and `pg_dump` 17; expect about 139 harmless messages.

## Needs the owner's approval: a new migration (only four changes were approved in D16)

1. **Privacy:** the client can read the real name of the clipper whose clip closed a campaign, in `campaign_timeline`. Answer no name and side `system` for `submissions_closed`.
2. **A campaign closes for good on money only set aside.** In `campaign_close_submissions_if_due`, also clear `submissions_closed_at` when the share falls below the limit while active or paused. Do not count only spent money: accepted clips then earn nothing. Texts and BR-2.13 say "spent".
3. **A cover cannot be removed after settlement,** against BR-8.6. `campaigns_guard` should let pass an update that only empties the two cover columns.
4. **Erasure:** `erasure_blocks` skips cancelled campaigns that are not settled, for clippers (0031:220) and for clients (0031:227).
5. **Before real money:** what a client paid above the amount due cannot be refunded (`campaign_refund_funding`); a paid campaign cancelled before its start keeps its invoice without a credit note (`cmd_campaign_cancel`).
6. **To decide (provisional decision 81):** an accepted clip the budget could not cover stays unpaid when money comes back. Recommended before real money: recompute those clips, oldest first.

## Settled only by the real accounts

`/ar.rsc` and `/ar/campaigns.rsc` show the door; the first letter from Gmail arrives; `select jobname from cron.job` lists four jobs; one campaign picture and one views proof upload.
