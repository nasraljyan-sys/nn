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
| The launch asked for a new project's keys only once, waited ten minutes on a project that had failed (`INIT_FAILED`), and could not correct a wrong owner's address | `scripts/launch.mjs`. The address is corrected only while nobody has signed in with the first one. Rehearsed in full against stand-ins of both hosts, over a database with data at version 32 |
| Every action in a panel emptied the homepage's remembered covers (about two seconds for the next visitor) | `revalidatePath('/[locale]/(panel)', 'layout')` in twelve places |
| "Reserve for clips in review" was required in the terms form and did nothing | Gone from the form, the list and the guide. The column stays, at 0 |
| The copy command of the operations guide could not work against Supabase as written | `platform/docs/OPERATIONS-GUIDE.md` §5. Not tried on a real Supabase account |

## Fixed in migration 0033, approved by the owner on 1 January 2027

Tests: `platform/supabase/tests/review-fixes.test.ts`, 13 of them.

1. **Privacy:** nobody reads a name beside "submissions closed" in a campaign's history. It is the system's act.
2. **A campaign that closed on money only set aside** opens again within five minutes of that money coming back, while it is active or paused. The history says so, and the texts and BR-2.13 say "spent or set aside".
3. **A cover can be removed after settlement** (BR-8.6). Nothing else on a settled campaign can change.
4. **Erasure** waits for the settlement of a campaign cancelled half-way. Found while writing it: an accepted appeal that the campaign paid later would have held the person back for ever. It no longer does.
5. **Cancelling before the start** gives back what was paid above the amount due, and answers the invoice with a credit note of the same lines and VAT.
6. **Accepted clips the budget could not pay** are paid, oldest first, when money returns to it: by the five-minute task, and by the settlement before the rest goes to the client. This replaces provisional decision 81.

**Left as it is:** money paid above the amount due for a campaign that did run stays as the client's balance for a next campaign. Finance has no command that pays it out. To decide before real money.

## Settled only by the real accounts

`/ar.rsc` and `/ar/campaigns.rsc` show the door; the first letter from Gmail arrives; `select jobname from cron.job` lists four jobs; one campaign picture and one views proof upload.
