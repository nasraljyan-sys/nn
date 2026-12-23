# أوراق عمل البناء — Build working papers

> **بالعربية:** هذا المجلد يحفظ أوراق العمل للوحدة الجاري تنفيذها (خريطة المتطلبات، قرارات التنفيذ المؤقتة، موجز البناء، عقد قاعدة البيانات) وأدوات تنظيم البناء. الغرض الوحيد: أن يُستأنف العمل من GitHub إذا فُقدت بيئة العمل. **ليست مواصفات معتمدة**؛ المرجع يبقى `docs/specs/`، والقرارات المعتمدة في `CLAUDE.md` فقط. يُحذف مجلد كل وحدة عند إغلاقها، ويحلّ محلّه تقريرها في `docs/reports/`.

Working papers of the module being built, kept in the repository only so that work can resume from
GitHub when the build machine is lost. They are **not approved specifications**: `docs/specs/` is
the reference (`BUSINESS-RULES.md` wins a conflict), and approved decisions live in `CLAUDE.md` §2.
Everything marked PROVISIONAL here is listed in `PROGRESS.md` for the owner's review.

## What is here

| Path | What it is |
|---|---|
| `pipeline/lean-rules.md` | **Read first.** How a module is built since decision D13: what each slice does, the tests that are always written, the tests and reviews that were cut, and the security rules learned from Module 4's review |
| `pipeline/module-brief.js` | Orchestration script: one designer writes a module's build brief in a single pass (stage `plan`) |
| `pipeline/module-build.js` | Orchestration script: builds a module from its brief, slice by slice; slices of one stage run at the same time on disjoint files; every slice reports what it ran and what it did not do |
| `pipeline/module-review.js` | Orchestration script: one review pass (security and money), then fixes with a test first |
| `pipeline/reports-to-md.py` | Turns the slices' reports into `built-so-far.md` (for the next slices) and a ledger for the lead |
| `ui-kit.md` | Map of the interface kit (components with props, page and form skeletons, how pages enter the tests, pitfalls). Written for Module 4, reused by every later brief |
| `m<N>/ground.md` | Ground map of module N, where one was written (Module 5; later modules go straight to the brief) |
| `m<N>/lead-notes.md` | The lead's provisional decisions on the open points, facts verified by hand, and the order of the build |
| `m<N>/brief.md` | The build brief: common rules, then one part per slice, then the slice table |
| `m<N>/d0-contract.md` | Exact signatures of what the module's database slice added |
| `m<N>/built-so-far.md` | What the finished slices of the module really put in the tree, and their notes to the next slices |
| `m<N>/next-steps.md` | Where the module's build stopped and the exact order from there (written at a pause) |
| `m<N>/security-db-findings.md` | The findings of the module's database security read with the lead's rulings; `m<N>/review/` holds the reader's probe scripts and their output |
| `m<N>/launch/*.json` | The arguments prepared for the launches still to come, one file per launch of a script in `pipeline/` |
| `m<N>/plan-result.json` | The planner's own summary of a brief: slices, provisional decisions, follow-ups, unresolved points |

A module's folder is removed when the module closes; its report in `docs/reports/` replaces it.

`<scratch>` inside these files stands for the build machine's scratch folder; on a new machine the
same files are here, under `docs/build/`.

## How a module is built (decision D13: the lean way)

1. **One planning pass** writes the brief (`brief.md`) from the approved specifications and the code;
   the lead's provisional decisions go to `lead-notes.md` and to `PROGRESS.md`.
2. **Build** in stages: database → server layer → shared components → all the screens at once →
   integration with the gate's browser journey and the quality checks. Finished stages are verified,
   committed and pushed one by one.
3. **The security-and-money read** is made in two halves: one reader on the module's database as
   soon as it is complete, one on the application layer when the screens exist. What they find is
   fixed once per half, each fix with a test that failed before it. Modules 6 and 9 get a second
   reader on the money path.
4. **Gates**: `npm run verify` and `npm run verify:stack` in `platform/`.
5. **Report** in `docs/reports/`, `PROGRESS.md` and `CLAUDE.md` §7 updated, push, CI checked.

## Restoring the scratch folder

The scripts in `pipeline/` and the launch files read their papers from a scratch folder outside the
repository (written `<scratch>` in these files). On a new machine, choose a folder outside the
repository, put its path in `SP`, and from the repository's root run:

```bash
mkdir -p "$SP/work" "$SP/m4" "$SP/m5" "$SP/m6" "$SP/run"
```

```bash
cp docs/build/pipeline/* "$SP/work/" && cp docs/build/ui-kit.md "$SP/m4/ui-kit.md"
```

```bash
cp -r docs/build/m5/. "$SP/m5/" && cp -r docs/build/m6/. "$SP/m6/" && cp docs/build/m5/launch/*.json "$SP/work/"
```

```bash
grep -rl '<scratch>' "$SP" | xargs sed -i "s#<scratch>#$SP#g"
```

Then, in each launch file, set `defaultModel` (stored as `SET_BY_LEAD`) to the lighter model used
for ordinary slices; `"model": "session"` on a slice means the session's own model. A launch is one
run of the named script with the file's content as its arguments. After a stage, the slices' reports
are turned into `built-so-far.md` with `reports-to-md.py <scratch>/m<N> <the runs' journals>`, and
the papers are copied back here by hand (replace the scratch path by `<scratch>` again; nothing
that names a model, a session or a key is ever copied into the repository).

