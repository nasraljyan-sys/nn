# أوراق عمل البناء — Build working papers

> **بالعربية:** هذا المجلد يحفظ أوراق العمل للوحدة الجاري تنفيذها (خريطة المتطلبات، قرارات التنفيذ المؤقتة، موجز البناء، عقد قاعدة البيانات) وأدوات تنظيم البناء. الغرض الوحيد: أن يُستأنف العمل من GitHub إذا فُقدت بيئة العمل. **ليست مواصفات معتمدة**؛ المرجع يبقى `docs/specs/`، والقرارات المعتمدة في `CLAUDE.md` فقط. يُحذف مجلد كل وحدة عند إغلاقها، ويحلّ محلّه تقريرها في `docs/reports/`.

Working papers of the module being built, kept in the repository only so that work can resume from
GitHub when the build machine is lost. They are **not approved specifications**: `docs/specs/` is
the reference (`BUSINESS-RULES.md` wins a conflict), and approved decisions live in `CLAUDE.md` §2.
Everything marked PROVISIONAL here is listed in `PROGRESS.md` for the owner's review.

## What is here

| Path | What it is |
|---|---|
| `pipeline/module-brief.js` | Orchestration script: one designer writes a module's build brief (stage `design`); one reviewer verifies it against the code and finalises it (stage `review`) |
| `pipeline/module-build.js` | Orchestration script: builds a module from its brief, slice by slice; slices of one stage run at the same time on disjoint files; every slice reports what it ran and what it did not do |
| `pipeline/module-review.js` | Orchestration script: independent reviewers → a sceptical check of every finding → fixes with a test first → the full gates |
| `pipeline/reports-to-md.py` | Turns the slices' reports into `built-so-far.md` (for the next slices) and a ledger for the lead |
| `ui-kit.md` | Map of the interface kit (components with props, page and form skeletons, how pages enter the tests, pitfalls). Written for Module 4, reused by every later brief |
| `m<N>/ground.md` | Ground map of module N: requirements with rule ids, what exists in the database, gaps, screens, open points, the tests its gate requires |
| `m<N>/lead-notes.md` | The lead's provisional decisions on the open points, and facts verified by hand |
| `m<N>/brief.md` | The build brief: Part A common rules, then one part per slice (database, server layer, shared components, screens, integration, tests, documents), then the slice table |
| `m<N>/d0-contract.md` | Exact signatures of what the module's database slice added |
| `m<N>/built-so-far.md` | What the finished slices of the module really put in the tree, and their notes to the next slices |
| `m4/db-api.md`, `m4/requirements.md` | Module 4 only: the two large maps its brief was written from |

`<scratch>` inside these files stands for the build machine's scratch folder; on a new machine the
same files are here, under `docs/build/`.

## How a module is built

1. **Ground map** (`ground.md`) from the approved specifications and the existing code.
2. **Lead decisions** on its open points (`lead-notes.md`) — provisional, recorded in `PROGRESS.md`.
3. **Brief**: design, then (after the database slice exists) review against the real code.
4. **Build** in stages: database → server layer → shared components → screens (in parallel) →
   integration → stack tests → browser journeys, quality checks and screenshots → documents.
   Finished stages are verified, committed and pushed one by one.
5. **Review** (correctness against the brief and the business rules, security and permissions,
   interface quality and accessibility, tests), fixes, then the gates: `npm run verify` and
   `npm run verify:stack` in `platform/`.
6. **Report** in `docs/reports/`, `PROGRESS.md` and `CLAUDE.md` §7 updated, push, CI checked.

## Resuming on a new machine

1. Bring the environment up as `PROGRESS.md` §10 says.
2. Read `PROGRESS.md` §3 for the slices that are finished and the one to run next.
3. Run `pipeline/module-build.js` with: the brief (`m<N>/brief.md`), the reference files of the
   module's folder, `built-so-far.md`, the address of a running development server
   (`http://localhost:<port>`, never `127.0.0.1`), and the slices of the next stage exactly as the
   brief's Part F defines them.
