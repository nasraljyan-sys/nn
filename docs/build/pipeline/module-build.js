export const meta = {
  name: 'module-build',
  description: 'Build one module from its brief: slices run stage by stage; slices of one stage run together on disjoint files',
  phases: [
    { title: 'Database', detail: 'migrations, commands, database tests' },
    { title: 'Foundation', detail: 'server layer and shared components' },
    { title: 'Screens', detail: 'parallel slices, one per area' },
    { title: 'Integration', detail: 'wire together, full checks, walk every page' },
    { title: 'Tests', detail: 'through the real services and in the browser' },
    { title: 'Documents', detail: 'report and specification updates' },
  ],
}

// args: { module, title, sp, brief, refs: [paths], devUrl, ownMigrations, builtSoFar (file with earlier runs' reports), defaultModel,
//         slices: [{ id, title, stage, phase, owns: [globs], depends_on: [ids], exclusive, look, notes }] }
const A = args
const slices = A.slices

const COMMON = `
You are an engineer on the team building Clip Mode, in the repository at /home/user/nn (the application is in /home/user/nn/platform).
CLAUDE.md is already in your context: follow it. Before anything else read /home/user/nn/platform/docs/DEVELOPER-GUIDE.md — it is how code is written here.

MODULE ${A.module} — ${A.title}.
The build brief is ${A.brief}. Read its Part A (common) and the part that defines your slice, plus the tables of Parts B and C that your slice uses — not the other slices' sections. Reference files for looking things up (large: use Grep and read only the sections you need, never the whole file): ${A.refs.join(', ')}.
Work economically — the team has a usage budget: read a file once; do not explore beyond what your slice needs; do not re-verify what the brief or a reference already states unless your code depends on that exact detail; run a check when you have something to check, not after every edit.
Where the brief and the code in the working tree disagree about something that already exists, the code is the truth; where they disagree about something you are to build, follow the brief, and if the brief is wrong (it contradicts a business rule, the database, or cannot work) do the right thing and record the deviation in your report.

Rules for everyone in this run:
- Do NOT commit, push, stash, reset, checkout, clean or switch branches. Leave your work in the working tree; the lead reviews and commits it.
- Do not install, upgrade or remove packages. If you believe one is truly required, stop short of installing it and say so in your report.
- Do not use any MCP/connector tool (media generators, shops, mail, automation, documents, artifacts or any other connector) and call no external or paid service. No real payment, no real social-platform API call. Payments stay simulated and labelled.
- Do not start or stop Docker, PostgreSQL or the Supabase stack: they are running. Never kill a process you did not start. A development server of the working tree runs at ${A.devUrl} (started by the lead): do not stop or restart it. Nothing may be left listening on port 3000 when you finish.
- Migrations: ${A.ownMigrations}
- Never weaken, skip or delete a test to get a green run.
- Do not create notes, plans or scratch files inside the repository. Scratch files go under ${A.sp}/ (create a folder named after your slice).
- The repository is public: no secrets, keys, client data or competitor material in any file. No model names or session links in code, comments or documents.
- Style: match the surrounding code exactly (single quotes, long lines, no reformatting of lines you do not change; there is no prettier here — never run a formatter). Comments say why, in English. No Arabic text in .ts/.tsx files: every text lives in the message files, in Arabic and English with identical keys.
- Report honestly. State the exact commands you ran and what they printed (counts, pass or fail). Anything you did not run or could not finish goes under not_done. An unverified claim must be labelled unverified. "finished" is true only when everything your slice owns is implemented and the checks you were allowed to run pass.
`

const SHARED_TREE = (peers) => `
Other engineers are working in this same working tree RIGHT NOW on these slices: ${peers.join('; ') || 'none'}. Therefore:
- Touch only the files your slice owns. If you cannot finish without a change to a file you do not own (a missing key in a shared text section, a missing prop on a shared component, a loader lacking a column), make the smallest ADDITIVE change, re-reading the file immediately before you edit it because someone may have just changed it, never reordering or reformatting anything, and list it under for_other_slices. Never change behaviour another slice relies on.
- You may run: 'npm run typecheck' (errors in files you do not own are someone else's work in progress — ignore them, but your own files must be clean before you finish), 'npx eslint <your files>', 'npm run check:conventions' (same caveat), 'npm run i18n:index' after adding a text section file, and 'npx vitest run --project unit <your test files>'.
- You must NOT run: npm run build, npm run verify, npm run verify:stack, npm run test:stack, npm run test:e2e or a full 'playwright test', npx supabase db reset, npm run db:reset, npm run db:types. If you need the database tests, run them on your own database: TEST_DATABASE_NAME=clipmode_<yourslice>_test npm run test:db.
`

const ALONE = `
You are the only engineer working in the tree during your slice, so you may run the full checks: 'npm run verify' (types, lint, conventions, unit tests, database tests, production build) and, when your slice says so, 'npx supabase db reset' followed by 'npm run db:types', 'npm run test:stack' (it empties the local Supabase database) and the browser journeys ('npm run build' then 'npx playwright test --trace off'; Playwright starts and stops the production server on port 3000 by itself — do not start one by hand, and check with 'curl -s -m 2 -o /dev/null http://127.0.0.1:3000/login; echo $?' that nothing is listening before you run it — 7 means the port is free; if something answers, report it instead of killing it).
`

const LOOK = `
Looking at your screens is part of the work — a screen that typechecks is not a finished screen. Use the development server at ${A.devUrl}:
- Write a throwaway Playwright spec at platform/tests/e2e/zz-look-<yourslice>.spec.ts (that name is git-ignored; delete the file before you finish). It can import the helpers in platform/tests/e2e/fixtures.ts to create people and sign them in (makeBrandOwner, makeClipper, agencyOwner, agencyMember, signIn, stackPool) and should create whatever campaigns and data the screen needs directly in the local database, the way the existing journeys do.
- Run only your own spec, against the development server and with your own output folder:  APP_ORIGIN=${A.devUrl} npx playwright test tests/e2e/zz-look-<yourslice>.spec.ts --trace off --output ${A.sp}/pw-<yourslice>
- Take full-page screenshots (page.screenshot) into ${A.sp}/shots/<yourslice>/ : every page of yours once in Arabic at 360 pixels wide and once in English at 1440, with realistic data; plus its empty state and one form showing its errors where it has them. Keep it to about a dozen images. Open each image once with the Read tool and look critically: alignment, overflow, direction of mixed text, one blue stage, empty states, long names, button order. Fix what you see, and shoot again only the pages you changed.
- The local database is shared: create your own people with unique emails (the fixtures do); never delete or reset anything.
`

const REPORT = {
  type: 'object',
  properties: {
    slice: { type: 'string' },
    finished: { type: 'boolean' },
    summary: { type: 'string' },
    files: { type: 'array', items: { type: 'string' }, description: 'files created or changed' },
    checks: {
      type: 'array',
      items: { type: 'object', properties: { command: { type: 'string' }, result: { type: 'string' } }, required: ['command', 'result'] },
    },
    not_done: { type: 'array', items: { type: 'string' } },
    deviations: { type: 'array', items: { type: 'string' }, description: 'where you departed from the brief, and why' },
    for_other_slices: { type: 'array', items: { type: 'string' }, description: 'what another slice, the integrator or the lead must know or do, including edits you made outside your own files' },
    decisions_for_owner: { type: 'array', items: { type: 'string' }, description: 'choices you made that the project owner should confirm later' },
  },
  required: ['slice', 'finished', 'summary', 'files', 'checks', 'not_done', 'deviations', 'for_other_slices', 'decisions_for_owner'],
}

function prompt(slice, peers, earlier, previous) {
  const built = A.builtSoFar
    ? `\nWhat the slices finished before this run built, and what they tell you, is in ${A.builtSoFar} — read all of it before you start; where it and the brief differ, it describes what really exists in the tree.\n`
    : ''
  const before = earlier.length
    ? `\nWhat the slices before yours reported (read their code in the tree; this is only their own account):\n${earlier
        .map((r) => `- ${r.slice}: ${r.summary.slice(0, 900)}${r.for_other_slices.length ? `\n  For others: ${r.for_other_slices.join(' | ')}` : ''}${r.not_done.length ? `\n  NOT done: ${r.not_done.join(' | ')}` : ''}${r.deviations.length ? `\n  Deviations: ${r.deviations.join(' | ')}` : ''}`)
        .join('\n')}\n`
    : ''
  const again = previous
    ? `\nAN ENGINEER ALREADY WORKED ON THIS SLICE AND DID NOT FINISH. Their report:\nSummary: ${previous.summary}\nNot done: ${previous.not_done.join(' | ') || '(none listed)'}\nChecks: ${previous.checks.map((c) => `${c.command} → ${c.result}`).join(' | ')}\nStart by reading what is in the tree (git status, git diff), then finish the slice. Do not redo what is already done and correct.\n`
    : ''
  return `${COMMON}
YOUR SLICE: ${slice.id} — ${slice.title}
You own exactly these files and folders, and create or change nothing else${slice.exclusive ? '' : ' (apart from the narrow exception below)'}:
${slice.owns.map((o) => `  - ${o}`).join('\n')}
Depends on: ${(slice.depends_on || []).join(', ') || 'nothing'} — finished before you started.
${slice.notes ? `\nNotes from the lead for this slice:\n${slice.notes}\n` : ''}${slice.exclusive ? ALONE : SHARED_TREE(peers)}${slice.look ? LOOK : ''}${built}${before}${again}
Before you start, run 'git -C /home/user/nn status --short': if files of your slice are already there as uncommitted work, an engineer before you was interrupted — read them and continue from there instead of starting over.
Do the whole slice as the brief defines it, including its own tests and its definition of done. Then return your report.`
}

const stages = [...new Set(slices.map((s) => s.stage))].sort((a, b) => a - b)
// Reports of slices finished in earlier invocations (the lead runs the stages one invocation at a time and commits between them).
// reports of earlier runs passed inline (objects of the REPORT shape); anything else is ignored — builtSoFar is the usual way
const done = [...(A.earlier || [])].filter((r) => r && typeof r === 'object' && typeof r.summary === 'string' && Array.isArray(r.not_done) && Array.isArray(r.for_other_slices))

for (const stage of stages) {
  const group = slices.filter((s) => s.stage === stage)
  const results = await parallel(
    group.map((slice) => async () => {
      const peers = group.filter((s) => s.id !== slice.id).map((s) => `${s.id} (${s.title})`)
      // Lean defaults: args.defaultModel and 'high' effort unless the lead asks otherwise for a slice
      // (model: 'session' = the session's own model; effort: 'xhigh' | 'max' for the hardest slices).
      const extra = { effort: slice.effort || 'high' }
      const model = slice.model || A.defaultModel
      if (model && model !== 'session') extra.model = model
      let report = await agent(prompt(slice, peers, done, null), { label: `build:${slice.id}`, phase: slice.phase, schema: REPORT, ...extra })
      if (!report || !report.finished) {
        log(`${slice.id}: not finished on the first pass${report ? ` — ${report.not_done.slice(0, 3).join(' | ')}` : ' (no report)'}; continuing it once`)
        const second = await agent(prompt(slice, peers, done, report || { summary: 'no report was returned', not_done: [], checks: [] }), {
          label: `build:${slice.id}:continue`,
          phase: slice.phase,
          schema: REPORT,
          ...extra,
        })
        if (second) report = second
      }
      return report || { slice: slice.id, finished: false, summary: 'no report', files: [], checks: [], not_done: ['the agent returned nothing'], deviations: [], for_other_slices: [], decisions_for_owner: [] }
    }),
  )
  for (const r of results) {
    if (r) done.push(r)
  }
  const unfinished = results.filter((r) => !r || !r.finished)
  log(`stage ${stage}: ${group.map((s) => s.id).join(', ')} — ${unfinished.length ? `${unfinished.length} unfinished` : 'all finished'}`)
  if (unfinished.length) {
    return { stopped_at_stage: stage, unfinished: unfinished.map((r) => (r ? r.slice : 'unknown')), reports: done }
  }
}

return { finished: true, reports: done }
