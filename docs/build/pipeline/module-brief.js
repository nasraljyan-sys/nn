export const meta = {
  name: 'module-brief',
  description: 'Write (stage "design") or verify and finalise (stage "review") the build brief of one module from its ground map and the lead decisions',
  phases: [
    { title: 'Design', detail: 'one designer writes the build brief, including the database slice specification' },
    { title: 'Revise', detail: 'one reviewer verifies the brief against the code and the database contract and finalises it' },
  ],
}

// stage 'plan' (lean, decision D13): ONE pass writes the final brief and returns the slices; no ground map,
// no review stage. args.leanRules is the path of the lean rules file.
// args: { module, title, sp, stage: 'design' | 'review' | 'plan', scope, gate, journeys, ground, leadNotes, leanRules,
//         refs: [strings], devUrl, extra, draft, d0Contract, d0Report }
const A = args
const SP = A.sp
// The brief is written and checked on the session's own model unless args.model names another;
// effort 'high' unless args.effort says otherwise.
const LEAN = { effort: A.effort || 'high' }
if (A.model && A.model !== 'session') LEAN.model = A.model

const RULES = `
You are on the team building Clip Mode, in the repository at /home/user/nn (the application is in /home/user/nn/platform). CLAUDE.md is in your context: follow it. Read /home/user/nn/platform/docs/DEVELOPER-GUIDE.md first.

Rules for everyone:
- Do not commit, push, stash, reset, checkout or switch branches. Do not install packages. Do not start or stop Docker, PostgreSQL or the Supabase stack (they are running), and never kill a process you did not start. A development server of the working tree runs at ${A.devUrl} — leave it alone. Other engineers may be building in the same tree while you read it: change no file inside /home/user/nn and run no npm script, test, build or database command unless your task below says so.
- No MCP/connector tools, no external or paid service, no real payment, no real social-platform call.
- No notes or scratch files inside the repository: scratch goes under ${SP}/ . The repository is public: no secrets, no client data, no model names or session links.
- Work economically — the team has a usage budget. Read a file once. In large reference files use Grep and read only the sections you need. Do not re-verify what a reference already cites unless your work depends on that exact detail. Do not restate large passages in your output. Write your output file early (its skeleton first) and fill it section by section, so that nothing is lost if you are interrupted.
- Report honestly: what you ran and what it printed; anything not done or not verified is said so.

Module ${A.module} — ${A.title}.
Scope (IMPLEMENTATION-ROADMAP §3): ${A.scope}
Gate: ${A.gate}
${A.journeys ? `Journeys this module must make walkable: ${A.journeys}` : ''}

Reference files (for looking things up; accurate unless the tree says otherwise — the code is the truth):
${A.ground ? `- ${A.ground} — the ground map of this module: requirements with their rule ids, what exists in the database, the gaps, the screens, the open points, the tests the gate requires.
` : ''}${A.leadNotes ? `- ${A.leadNotes} — the lead's decisions on the open points and further rules. They are binding for the brief; mark them PROVISIONAL in it.
` : ''}${(A.refs || []).map((r) => `- ${r}`).join('\n')}
${A.extra || ''}
`

const SLICES = `
SLICES — the pattern every module follows (you define the exact slices, their file ownership and contents):
D0 database (alone, first): one new migration (earlier modules' migrations are never edited; the new one ends with the complete revoke/grant block), the tests (database tests named by rule id, access-matrix lines, the test shim kept in step), regenerated types, and a contract file ${SP}/d0-contract.md with every exact signature. Leave D0 out only if the module needs no database change at all.
F1 server layer (alone): error codes with both sentences, validation, server actions, loaders, guards, navigation, shared text sections, unit tests. Lesson from Module 4: when the pure part (errors, validation, helpers, texts) and the part that talks to the database (actions, loaders, anything using the secret key) together are large, cut them into F1a and F1b; one engineer should finish a slice, with its checks, in about an hour.
F2 shared components (alone; leave it out when nothing new is shared): each shown in /dev/components. Reuse what exists — components/ui/**, components/campaigns/** and the rest of the tree — before defining anything new.
Then at the same time, on disjoint files: the screen slices (U1, U2, …). Each owns its page folders, one component folder of its own and one pair of text section files of its own; it only reads F1 and F2. A screen slice is at most about three pages or eight components.
I1 integration (alone): message index, navigation flags, the 'not built' expectations in the existing tests, typecheck, lint, conventions, unit and database tests, production build, a walk through every new page as every persona in both languages at 360 and 1440, fixes.
T1 stack tests through the real services (alone): the commands as each persona through the Data API and the direct-API refusals.
T2 browser journeys (alone): the journeys of this module, the quality checks and the reference screenshots for every new page and state.
R1 documents (alone, last): docs/reports/MODULE-${String(A.module).padStart(2, '0')}-REPORT.md in Arabic in the shape of the previous module reports, and the specification files, README and developer guide where this module changed the facts. CLAUDE.md and PROGRESS.md belong to the lead.
No file belongs to two slices; every file created or changed belongs to exactly one. Files nobody may change are listed explicitly.
`

const BRIEF_SHAPE = `
THE BRIEF — who reads it and its shape. Each engineer reads Part A and their own slice's section, then builds without talking to the others. So:
Part A — common (at most 300 lines): scope and non-goals (what later modules do, and the hooks left for them); the decisions (mark PROVISIONAL ones); the personas and what each may do in each state (one table: state × role → actions offered, with the database command behind each); vocabulary and tone map; conventions every slice follows, by reference to the developer guide and the ui-kit sections rather than restating them.
Part D0 — the database slice's specification: every command, reader, internal function, trigger, column, constraint, index, setting, policy change and seed row, each with its exact signature, who may call it, what it returns (exact keys and columns), the error codes in the order they are checked, the audit and notification rows it writes; then the tests it must write, by rule id; then what the contract file must contain.
Part B — the server layer's contract (tables): error codes with both sentences (Arabic and English); Zod schemas (name, fields, limits); server actions (name, form fields, schema, limit bucket, command and argument mapping, result, revalidation or redirect); loaders (name, source, returned shape); guards; exact file list and unit tests.
Part C — shared components: name, file, props, behaviour, which screens use it, gallery entry. Name the existing components each screen reuses.
Part D — one section per screen slice: for each route: guard and roles, loaders, the single Stage's content, sections in order, actions per state and role, empty and error states, phone notes, the text section's key groups, and the slice's exact file list and definition of done.
Part E — I1, T1, T2, R1: what each does, exact file list, and for T2 the journeys as numbered steps with the persona and the assertion of each step, plus the quality and screenshot lists with the people and data each needs.
Part F — the slice table (id, title, stage number, owned globs, depends on) and open risks.
Use tables, name everything exactly (files, functions, schemas, keys, props), write no code. At most 1,100 lines in total.
`

const DESIGN_OUT = {
  type: 'object',
  properties: {
    path: { type: 'string' },
    summary: { type: 'string' },
    doubts: { type: 'array', items: { type: 'string' }, description: 'points you could not settle and the reviewer should check' },
    provisional_decisions: { type: 'array', items: { type: 'string' }, description: 'every provisional decision the brief rests on, one line each, numbered as in the brief' },
  },
  required: ['path', 'summary', 'doubts', 'provisional_decisions'],
}

const FINAL = {
  type: 'object',
  properties: {
    brief_path: { type: 'string' },
    summary: { type: 'string' },
    corrections: { type: 'array', items: { type: 'string' }, description: 'what you changed in the brief and why, one line each' },
    slices: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          stage: { type: 'integer', description: 'same number = run at the same time; lower numbers finish first' },
          phase: { type: 'string', enum: ['Database', 'Foundation', 'Screens', 'Integration', 'Tests', 'Documents'] },
          owns: { type: 'array', items: { type: 'string' } },
          depends_on: { type: 'array', items: { type: 'string' } },
          exclusive: { type: 'boolean', description: 'true when the slice runs alone and may run builds and full test suites' },
          look: { type: 'boolean', description: 'true when the slice builds screens it must look at in a browser' },
        },
        required: ['id', 'title', 'stage', 'phase', 'owns', 'depends_on', 'exclusive', 'look'],
      },
    },
    provisional_decisions: { type: 'array', items: { type: 'string' } },
    database_followups: { type: 'array', items: { type: 'string' }, description: 'database work still needed that the database slice did not deliver' },
    unresolved: { type: 'array', items: { type: 'string' } },
  },
  required: ['brief_path', 'summary', 'corrections', 'slices', 'provisional_decisions', 'database_followups', 'unresolved'],
}

const LEAN_SLICES = `
SLICES — the lean pattern (the owner's instruction, decision D13; ${A.leanRules} is binding — read it first). You define the exact slices, their file ownership and contents:
D0 database (alone, first): one new migration ending with the complete revoke/grant block (earlier modules' migrations are never edited), the database tests named by rule id, the access-matrix lines, regenerated types, and the contract file ${SP}/d0-contract.md with every exact signature. When it has more than about eight commands, cut it into two halves D0a and D0b, one migration each, the second depending on the first. Leave it out only if the module needs no database change.
F1a server layer, pure part (alone): error codes with both sentences, validation, types, pure helpers, navigation, shared text sections, unit tests of pure logic. Then at the same time F1b (server actions, loaders, anything using the secret key, additions to the test world) and F2 (shared components, each shown in /dev/components; leave it out when nothing new is shared). Merge F1a and F1b into one slice F1 when together they are about one engineer's hour.
U screen slices, ALL at the same time on disjoint files: each owns its page folders, one component folder and one pair of text section files; it only reads F1 and F2. At most about three pages or eight components each.
IT integration and tests (alone): texts in step, navigation flags, the moved "not built" checks, ONE browser journey file covering the gate's journeys as a person walks them, the quality checks for each new page, and a stack test only for something that exists outside the database. It runs both gates once.
R1 documents (beside IT): docs/reports/MODULE-${String(A.module).padStart(2, '0')}-REPORT.md in Arabic (at most 150 lines, with a section naming what the lean build left out) and the developer guide; specification files and README only where a sentence became false. CLAUDE.md and PROGRESS.md belong to the lead.
No file belongs to two slices; every file created or changed belongs to exactly one. Files nobody may change are listed explicitly.
`

const LEAN_SHAPE = `
THE BRIEF — each engineer reads Part A and their own slice's section, then builds without talking to the others. Tables, exact names (files, functions, schemas, keys, props), no code, no restating of the developer guide. AT MOST 600 LINES in total:
Part A — common (at most 120 lines): scope and non-goals (what later modules do and the hooks left for them); the decisions you had to take, each marked PROVISIONAL with the roadmap default or rule it follows; one table state × role → action offered with the database command behind it; vocabulary and tone map.
Part D0 — the database specification: every command, reader, internal function, trigger, column, constraint, index, setting, policy change, scheduled job and seed row, each with its exact signature, who may call it, what it returns, the refusal codes in the order they are checked, and the audit and notification rows it writes. Then THE ESSENTIAL TESTS by rule id. Where the module moves, reserves or computes money: the complete calculation table of the specification as test rows (inputs → expected whole halalas), the property tests (no negative balance, every entry balanced, parts sum to the whole), idempotency (same key twice), and concurrency (two sessions at once) for every such command.
Part B — the server layer's contract (tables): error codes with both sentences (Arabic and English); Zod schemas; server actions (form fields, schema, limit bucket, command and argument mapping, result, revalidation or redirect); loaders; exact file lists per slice.
Part C — shared components: file, props, behaviour, which screens use it. Name the existing components each screen reuses first.
Part U — one section per screen slice: for each route the guard and roles, loaders, the single Stage's content, the sections in order, the actions per state and role, empty and error states, phone notes, text key groups, exact file list.
Part T — IT and R1: the journey(s) of the gate as numbered steps with the persona and the assertion of each step; the quality-check list; what is deliberately NOT tested under the lean rules and why that is safe.
Part F — the slice table (id, title, stage number, owned globs, depends on) and at most ten open risks.
`

if (A.stage === 'plan') {
  phase('Design')
  const plan = await agent(`${RULES}
YOUR TASK — you are the designer of Module ${A.module}. In ONE pass write its final build brief to ${SP}/brief.md; nobody reviews it after you, the engineers build from it directly. You change no file in the repository; you may run read-only commands (grep, ls, git log) and read-only SQL probes against the local database, nothing that resets or rebuilds anything.
${LEAN_SLICES}
${LEAN_SHAPE}
How to work: read the lean rules, then the sections of the approved specifications that the scope names (docs/specs/BUSINESS-RULES.md first: every rule id of this module must appear in the brief with the command that enforces it and the test that proves it), then what the tree already has for this module (tables and functions in platform/supabase/migrations, pages, components, loaders, text sections, test helpers) so that every name you rely on is one you saw — a name you could not check is marked ⚠ and the engineer of that slice checks it first. Decide open points yourself by the roadmap's defaults (IMPLEMENTATION-ROADMAP §4) and the safest reading of the rules; never invent a price, a fee, a limit or a duration — they are settings. Security is designed in, not reviewed in: for every command say who is checked and how; for every reader say what each role can and cannot see; no secret-key use that a person's input can steer; nothing a person submits is fetched, embedded or rendered as markup. Write the file early (skeleton first) and fill it part by part. Return the path, a summary, the slices exactly as Part F defines them, the provisional decisions, and what is unresolved.`, { label: `plan:m${A.module}-brief`, phase: 'Design', schema: FINAL, ...LEAN })
  return { plan }
}

if (A.stage === 'design') {
  phase('Design')
  const draft = await agent(`${RULES}
YOUR TASK — you are the designer of Module ${A.module}. Write its build brief to ${SP}/brief-draft.md. You change no file in the repository and run nothing against it.
${SLICES}
${BRIEF_SHAPE}
How to work: read the lead's decisions and the ground map in full; then the reference files as each one's line above says. Open repository files only where you need an exact name the references do not give (the code is the truth where a reference and the tree differ; a piece of an earlier module that the references promise but the tree does not have yet is marked ⚠ so that the reviewer checks it later). Then write the brief in one pass, section by section. Return the path, a short summary, your doubts and the provisional decisions.`, { label: `design:m${A.module}-brief`, phase: 'Design', schema: DESIGN_OUT, ...LEAN })
  return { draft }
}

phase('Revise')
const final = await agent(`${RULES}
YOUR TASK — you are the reviewer who makes the Module ${A.module} build brief safe to hand to engineers working at the same time. Take the draft at ${A.draft}, verify it, correct it, and write the final brief to ${SP}/brief.md (copy the draft there first, then edit that file). You change no file in the repository; you may run read-only probes against the local database and services, and nothing that resets or rebuilds them.
${A.d0Contract ? `The database slice is finished; its exact contract is ${A.d0Contract} — the brief must match it name for name (the migration is the truth, then the contract).` : 'The database slice has NOT been built yet: check Part D0 of the brief as a specification — complete, consistent with the existing schema and helpers, and buildable in one new migration.'}
${A.d0Report ? `The database engineer's report: ${A.d0Report}` : ''}
${SLICES}
Check, in this order, and fix what you find directly in the brief:
1. Contract accuracy: every database command, reader, argument, return key and error code the brief names exists exactly so in the migrations and the contract file; every piece of an earlier module the brief relies on (helpers, components, loaders, text keys, guards) exists in the tree under that name with those props — remove every ⚠ mark by checking it. Every error a command can raise has a code and both sentences.
2. Walk the module's journeys and gate using only the screens, actions and loaders the brief defines. Every step must be possible for the right role and refused for the wrong one; every rule the ground map marks for this module must be reachable, and each has a test named in Part D0 or Part E.
3. Security: guards agree with the database; no loader hands a person something the access matrix denies them; ids from the address are resolved only through the person's own session; the secret key is used only in named system functions that cannot be steered by user input; user-supplied links and text are never fetched, embedded or rendered as markup; redirect targets are never built from user text; a double submission cannot double-count; error messages do not reveal what the person may not know exists.
4. Parallel safety: no file in two slices, no file without an owner (check lib/panel/nav.ts, the message index, tests/e2e/quality.spec.ts, screenshots.spec.ts and site.spec.ts, the gallery page, lib/errors.ts, supabase/tests/access-matrix.ts); every shared name the screen slices need is defined in Parts A–C so nobody has to invent it; each slice is a size one engineer can finish and look at in about an hour — split it if not.
5. Experience: one Stage per screen with the right content; the next step is obvious for each role and state; empty and error states exist; every form and table works at 360 pixels; honesty labels where needed (demo data, simulation, manual entry, "no reading yet").
Keep the brief's shape and its limit of 1,100 lines. Do not restyle what is correct. Return the final path, a summary, your corrections, the slices exactly as the final brief defines them (a database slice already built is left out), the provisional decisions, database follow-ups and anything unresolved.`, { label: `revise:m${A.module}-brief`, phase: 'Revise', schema: FINAL, ...LEAN })

return { final }
