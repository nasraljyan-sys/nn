# Module 6 (views and rewards) — lead notes

**State: a draft plan only. No code of Module 6 exists.** The brief (`brief.md`, 371 lines) was
written in one planning pass on 23 December 2026 while Module 5 was still being built, by reading
only: its author ran no test and no query, so every expected figure in its calculation table was
computed by hand from BR-5 and is first checked when slice D0b runs. The lead has **not** read the
brief yet. `plan-result.json` holds the planner's own summary: the eleven slices, nineteen
provisional decisions (P1–P19), the follow-ups it leaves to later modules and its unresolved points.

Module 6 does not start before Module 5 has passed its gate (`CLAUDE.md` §7).

## Before any slice of Module 6 starts

1. Read the brief against Module 5's **final** database (after the security fixes of
   `../m5/security-db-findings.md`) and against the real exports of `components/clips/*` and
   `tests/support/clip-world.ts`, which the planner could not read. Correct the brief in place.
2. The planner restates five functions of earlier modules in new migrations (`upload_bucket_sync`,
   `cmd_file_release`, `upload_orphans`, `clips_run_due`, `cmd_campaign_settle`): each must be copied
   from its latest definition with only the stated addition.
3. D0a, D0b and D0c hand four shared files to each other (access matrix, test world, generated
   types, contract): run them one after the other, each alone in the tree.
4. Write the provisional decisions P1–P19 into `PROGRESS.md` §6 when the module's database is
   built; three of them touch questions that are the owner's: the starting value of the proof-upload
   limit, whether one person may ever approve their own reading (P8), and who besides agency staff
   may open a proof (P15).

## Inherited from Module 5

- From the database security read (finding 4): when `view_snapshots` comes into use, clippers and
  clients must not read `recorded_by` or the proof file's id — a column-level grant, as Module 5
  did for `clips`, and both columns in `hiddenColumns` of the access matrix. The brief already
  narrows the policy (its correction 2): check that it also hides these two columns.
- From finding 2: no reader shows a clipper or a client a `suspend` or `reinstate` review row. What
  a clipper is told about a suspension, and how a reversal reads on the clipper's clip page, are
  decided here (the brief's P12 writes a rejection-style row for a reversal).
- Clips change state through one internal function (`internal.clip_transition`); reserving,
  releasing and accruing attach there. A completed campaign with a freshly accepted clip stays
  blocked from settlement by the earning window.
- The gate of this module asks for a security review of the code before approval: two readers on
  the money path (lean rules, "Reviews").
