# Module 5 — where the build stopped and the exact next steps

Written at the pause the owner asked for on 23 December 2026. Nothing is running. Every finished
stage is verified, committed and pushed; the working tree is clean.

## Done (each: `npm run verify` exit 0, committed, pushed)

| Stage | What | Commit |
|---|---|---|
| D0a | database, first half: clip addresses, the duplicate rule, submission, social accounts | `a2fe17d` |
| D0b | database, second half: review, client opinion, expiry, readers | `76879f0` |
| F1a | server layer, pure part: refusals, input rules, link hints, vocabulary | `029fc52` |
| F1b ‖ F2 | server actions and loaders ‖ shared clip components | `fa3c73d` |
| — | security read of the database: **3 findings, open** (`security-db-findings.md`) | not fixed |

## Next, in this order

1. **S-db ‖ U1–U4** — one launch of `pipeline/module-build.js` with `launch/args-m5-sdb-u.json`.
   S-db (the session's own model) fixes the three database findings, each with a test that fails
   first; U1–U4 build the screens (the clipper's clips, the agency's review queue and clip page,
   social accounts on both sides, the client's clips). They touch disjoint files. S-db must not
   reset the shared local stack while the screens are being looked at.
   A safer, slower alternative: run S-db alone first (take its slice out of the file), then U1–U4.
2. **The lead, after that stage:** `npx supabase db reset`, `npm run db:types` (expect no change),
   `npm run verify`, `npm run test:stack`; read the fixes' diffs; regenerate `built-so-far.md`
   (`pipeline/reports-to-md.py`); commit; push.
3. **IT ‖ R1 ‖ the application security reader** — `module-build.js` with `launch/args-m5-it-r1.json`
   (IT is alone in the tree as far as code goes: integration, the gate journey
   `tests/e2e/clips.spec.ts`, the quality checks of the new pages, one small stack file, and both
   gates once; R1 writes `docs/reports/MODULE-05-REPORT.md` and the documents) and, beside it,
   `module-review.js` with `launch/args-m5-review-secapp.json` (review only, its own database).
4. **Fix once** what the application reader finds (each fix with a test that fails first), then both
   gates: `npm run verify` and `LC_ALL=C.UTF-8 npm run verify:stack`.
5. **Close:** fill the report's two placeholders (gate results, security pass), update `PROGRESS.md`
   and `CLAUDE.md` §7, `git rm -r docs/build/m5`, commit, push, check CI.

## To carry into the report and into Module 6

- The gate of this module (roadmap §3): BR-3 tests, among them duplicate links in all their forms.
  The database tests carry them (`clip-submission.test.ts`, `clip-review.test.ts`, the shared list
  `clip-links.ts`); the browser journey is one file with four tests (lead-notes, "Lean build").
- Accepted address forms were written from knowledge of the platforms, not checked online; the
  least certain ones are listed in `built-so-far.md` (D0a). Finding 3 adds the YouTube rule.
- Module 6 inherits: the single internal transition function of clips (where reserving, releasing
  and accruing attach); suspend and reinstate review rows, which no reader shows to a clipper or a
  client; `view_snapshots.recorded_by` must be hidden from clippers and clients when the table
  comes into use; a completed campaign with a freshly accepted clip stays blocked from settlement
  by the earning window.

## Launch files

`launch/*.json` are the exact arguments prepared for the orchestration scripts in `pipeline/`.
Before a launch: replace `<scratch>` by the scratch folder of the machine (copy `docs/build/m5`
and `docs/build/pipeline` there first), and set `defaultModel` (stored here as `SET_BY_LEAD`) to
the lighter model used for ordinary slices; `"model": "session"` means the session's own model.
