export const meta = {
  name: 'module-review',
  description: 'Review a built module from independent angles, try to refute every finding, fix what is real, then re-run the gates',
  phases: [
    { title: 'Review', detail: 'one reviewer per angle, in parallel, read-only' },
    { title: 'Verify', detail: 'each finding is attacked before anyone acts on it' },
    { title: 'Fix', detail: 'one area at a time, test first' },
    { title: 'Gate', detail: 'both gates in a clean run' },
  ],
}

// args: { module, title, sp, brief, refs, devUrl, base, scope, ownMigrations, rounds, defaultModel, effort, gate,
//         dimensions: [{ key, title, focus, recheck, model }], areas: [{ key, title, paths, model }] }
// Models: a dimension's or an area's own `model` wins, then args.defaultModel; 'session' or nothing means the
// session's own model. Effort is 'high' unless args.effort says otherwise. With args.gate === false the
// gatekeeper is left out: the lead runs both gates.
// Lean modes: args.verify === false leaves the verifiers out (the fixer investigates each point first, and
// unconfirmed minor points are dropped); args.fix === false stops after the review and returns the findings;
// args.findings (an array from such a run) skips the review and goes straight to the fixes.
const A = args
const LEAN = (model) => {
  const m = model || A.defaultModel
  return { effort: A.effort || 'high', ...(m && m !== 'session' ? { model: m } : {}) }
}

const COMMON = `
You are on the team building Clip Mode, in the repository at /home/user/nn (the application is in /home/user/nn/platform).
CLAUDE.md is already in your context: follow it. Read /home/user/nn/platform/docs/DEVELOPER-GUIDE.md first.

MODULE ${A.module} — ${A.title}. Its build brief is ${A.brief}; reference files: ${A.refs.join(', ')}.
What is under review: ${A.scope}
See it with 'git -C /home/user/nn status --short' and 'git -C /home/user/nn diff ${A.base} --stat' (uncommitted work is part of it). Read the changed files in full, not only the changed lines, and read what they call.

Rules for everyone in this run:
- Do NOT commit, push, stash, reset, checkout, clean or switch branches.
- Do not install, upgrade or remove packages. Do not use any MCP/connector tool and call no external or paid service. No real payment, no real social-platform call.
- Do not start or stop Docker, PostgreSQL or the Supabase stack. Never kill a process you did not start. A development server of the working tree runs at ${A.devUrl} (the lead's): do not stop or restart it.
- No notes or scratch files inside the repository: use ${A.sp}/review/ . The repository is public: no secrets, client data or competitor material. No model names or session links anywhere.
- Report honestly: what you ran and what it printed; label anything unverified.
- Work economically — the team has a usage budget: read a file once; in the large reference files use Grep and read only the sections you need; probe only where a probe settles a real doubt.
`

const READ_ONLY = `
You change NO repository file in this task. You may probe to prove a point:
- SQL against a database of your own: in /home/user/nn/platform run  TEST_DATABASE_NAME=clipmode_<yourkey>_test node scripts/db.mjs reset  (it builds that database from the migrations), then connect with psql using the same server as TEST_DATABASE_URL in platform/.env.local, or write a small script under ${A.sp}/review/. The tests in platform/supabase/tests show how to act as a persona (set the role and the JWT claims).
${A.noBrowser ? `- Requests with curl against the development server at ${A.devUrl}: headers, redirects, what a route answers without a session or with a wrong id. ${A.noBrowser}` : `- Requests and a browser against the development server at ${A.devUrl}: a throwaway Playwright spec at platform/tests/e2e/zz-look-<yourkey>.spec.ts (git-ignored; delete it before you finish), run alone with  APP_ORIGIN=${A.devUrl} npx playwright test tests/e2e/zz-look-<yourkey>.spec.ts --trace off --output ${A.sp}/review/pw-<yourkey>  . It may import platform/tests/e2e/fixtures.ts to create people. Screenshots go under ${A.sp}/review/shots-<yourkey>/ ; look at them with the Read tool.`}
- Never run: npm run build, npm run verify, npm run test:stack, npm run test:e2e, npx supabase db reset, npm run db:reset, or the database tests without your own TEST_DATABASE_NAME.
`

const FINDINGS = {
  type: 'object',
  properties: {
    covered: { type: 'string', description: 'what you actually read and probed, and what you did not get to' },
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          severity: { type: 'string', enum: ['critical', 'major', 'minor', 'nit'] },
          area: { type: 'string', enum: A.areas.map((a) => a.key) },
          file: { type: 'string', description: 'repository-relative path' },
          line: { type: 'integer' },
          title: { type: 'string' },
          evidence: { type: 'string', description: 'the code or output that shows it, with file:line' },
          failure_scenario: { type: 'string', description: 'concrete state and input → the wrong outcome' },
          suggested_fix: { type: 'string' },
          proven: { type: 'boolean', description: 'true if you reproduced it by running something' },
        },
        required: ['severity', 'area', 'file', 'line', 'title', 'evidence', 'failure_scenario', 'suggested_fix', 'proven'],
      },
    },
  },
  required: ['covered', 'findings'],
}

const VERDICTS = {
  type: 'object',
  properties: {
    verdicts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          verdict: { type: 'string', enum: ['confirmed', 'refuted', 'uncertain'] },
          reason: { type: 'string', description: 'the code path or the probe output that settles it, with file:line' },
          severity: { type: 'string', enum: ['critical', 'major', 'minor', 'nit'] },
          fix_note: { type: 'string', description: 'if confirmed: what the right fix is, or what is wrong with the suggested one' },
        },
        required: ['id', 'verdict', 'reason', 'severity', 'fix_note'],
      },
    },
  },
  required: ['verdicts'],
}

const FIXES = {
  type: 'object',
  properties: {
    outcomes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          outcome: { type: 'string', enum: ['fixed', 'not_a_defect', 'not_fixed'] },
          what: { type: 'string', description: 'what you changed and the test that now covers it, or why it is not a defect, or why it is not fixed' },
        },
        required: ['id', 'outcome', 'what'],
      },
    },
    files: { type: 'array', items: { type: 'string' } },
    checks: { type: 'array', items: { type: 'object', properties: { command: { type: 'string' }, result: { type: 'string' } }, required: ['command', 'result'] } },
    decisions_for_owner: { type: 'array', items: { type: 'string' } },
  },
  required: ['outcomes', 'files', 'checks', 'decisions_for_owner'],
}

const GATE = {
  type: 'object',
  properties: {
    verify: { type: 'string', description: 'pass or fail, with the test counts printed' },
    verify_stack: { type: 'string', description: 'pass or fail, with the test counts printed' },
    green: { type: 'boolean', description: 'true only if both gates passed in your LAST complete run' },
    repairs: { type: 'array', items: { type: 'string' }, description: 'what you had to change to get there, with files' },
    remaining: { type: 'array', items: { type: 'string' } },
  },
  required: ['verify', 'verify_stack', 'green', 'repairs', 'remaining'],
}

const chunk = (list, size) => {
  const out = []
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size))
  return out
}
const show = (f) =>
  `[${f.id}] (${f.severity}, ${f.area}) ${f.file}:${f.line} — ${f.title}\n   Evidence: ${f.evidence}\n   Failure: ${f.failure_scenario}\n   Suggested fix: ${f.suggested_fix}\n   Reviewer reproduced it: ${f.proven ? 'yes' : 'no'}`

const seen = []
const history = []
let lastGate = null

for (let round = 1; round <= A.rounds; round += 1) {
  const dims = round === 1 ? A.dimensions : A.dimensions.filter((d) => d.recheck)
  if (!dims.length) break

  const earlier = history.length
    ? `\nTHIS IS REVIEW ROUND ${round}. An earlier round already found and fixed the points below; do not report them again. Look for what was missed, and for anything the fixes themselves broke — the files changed by the fixes deserve the closest reading: ${[...new Set(history.flatMap((h) => h.files))].join(', ')}\nAlready handled:\n${seen.map((f) => `- ${f.file}:${f.line} ${f.title}`).join('\n')}\n`
    : ''

  const handed = Array.isArray(A.findings) && round === 1
  const found = handed ? [] : await parallel(
    dims.map((d) => () =>
      agent(
        `${COMMON}${READ_ONLY}
YOU ARE AN INDEPENDENT REVIEWER. Your angle: ${d.title}.
${d.focus}
${earlier}
What counts as a finding: a concrete defect — a state and an input that lead to a wrong outcome (money wrong, a rule of BUSINESS-RULES.md broken, data shown to someone who must not see it, an action offered that the database refuses or refused that it should allow, a journey that cannot be completed, a number or label that misleads, an accessibility barrier, a test that cannot fail, a document that claims something the code does not do). Not taste. Prefer proving a point by running a probe over arguing it. Severity: critical = money, access control or data exposure; major = a business rule, a journey or an honesty label; minor = inconsistent, fragile or confusing; nit = cosmetic.
Be thorough inside your angle rather than shallow across others. Say what you did not get to.`,
        { label: `review:${d.key}${round > 1 ? `:r${round}` : ''}`, phase: 'Review', schema: FINDINGS, ...LEAN(d.model) },
      ).then((r) => (r ? { dim: d, covered: r.covered, findings: r.findings.map((f, i) => ({ ...f, id: `${d.key}-${round}-${i + 1}` })) } : null)),
    ),
  )

  const reviews = found.filter(Boolean)
  const fresh = handed ? A.findings : reviews.flatMap((r) => r.findings)
  log(handed ? `round ${round}: ${fresh.length} findings handed in` : `round ${round}: ${fresh.length} findings (${reviews.map((r) => `${r.dim.key}:${r.findings.length}`).join(' ')})`)
  if (!fresh.length) {
    if (A.fix === false) return { review_only: true, covered: reviews.map((r) => ({ angle: r.dim.key, covered: r.covered })), actionable: [], all: [] }
    break
  }

  // One verifier per reviewer's batch, so more findings do not mean a verifier per finding.
  const batches = reviews.flatMap((r) => chunk(r.findings, 14).map((b, i) => ({ key: `${r.dim.key}${i ? `-${i + 1}` : ''}`, title: r.dim.title, model: r.dim.model, findings: b })))
  const judged = handed || A.verify === false ? [] : await parallel(
    batches.map((b) => () =>
      agent(
        `${COMMON}${READ_ONLY}
YOU ARE A SKEPTICAL VERIFIER. A reviewer (angle: ${b.title}) reported the findings below. Assume each may be wrong: your job is to try to REFUTE it by reading the real code path end to end and, wherever possible, by running a probe that would show the defect if it existed. Reviewers often miss a check made elsewhere (a trigger, a policy, a guard in a caller, a constraint), misread who can call something, or describe a state that cannot be reached.
For each finding give a verdict:
- confirmed: you reproduced it, or the code plainly does what is claimed and nothing prevents it (cite file:line);
- refuted: show exactly what prevents it (file:line) or the probe output that contradicts it;
- uncertain: you could neither reproduce nor rule it out — say what would settle it.
Do not confirm on plausibility. Correct the severity if it is over- or under-stated. If the suggested fix is wrong or incomplete, say what the right one is.

Findings:
${b.findings.map(show).join('\n\n')}`,
        { label: `verify:${b.key}${round > 1 ? `:r${round}` : ''}`, phase: 'Verify', schema: VERDICTS, ...LEAN(b.model) },
      ).then((v) => ({ batch: b, verdicts: v ? v.verdicts : [] })),
    ),
  )

  const verdictOf = {}
  for (const j of judged.filter(Boolean)) for (const v of j.verdicts) verdictOf[v.id] = v
  const actionable = handed ? fresh.map((f) => ({ status: 'unverified', note: 'not verified by a second reader — reproduce it before changing anything', ...f })) : fresh
    .map((f) => {
      const v = verdictOf[f.id]
      if (!v) return { ...f, status: 'unverified', note: 'not verified by a second reader — reproduce it before changing anything' }
      if (v.verdict === 'refuted') return null
      return { ...f, severity: v.severity, status: v.verdict, note: `${v.reason}${v.fix_note ? ` | Fix note: ${v.fix_note}` : ''}` }
    })
    .filter(Boolean)
    // Cosmetic points that nobody could confirm are dropped; everything else is acted on.
    .filter((f) => !(f.status !== 'confirmed' && (f.severity === 'nit' || f.severity === 'minor')))
  const refuted = fresh.filter((f) => verdictOf[f.id] && verdictOf[f.id].verdict === 'refuted')
  const dropped = fresh.length - actionable.length - refuted.length
  log(`round ${round}: ${actionable.length} to act on, ${refuted.length} refuted, ${dropped} unconfirmed minor points dropped`)
  seen.push(...fresh)
  if (A.fix === false) return { review_only: true, covered: reviews.map((r) => ({ angle: r.dim.key, covered: r.covered })), actionable, all: fresh }
  if (!actionable.length) {
    history.push({ round, found: fresh.length, acted: 0, refuted: refuted.map((f) => `${f.id} ${f.title}: ${verdictOf[f.id].reason}`), outcomes: [], files: [] })
    break
  }

  // Areas are fixed one after another: each fixer is alone in the tree and may run every check.
  const outcomes = []
  const files = []
  const ownerNotes = []
  for (const area of A.areas) {
    const mine = actionable.filter((f) => f.area === area.key)
    if (!mine.length) continue
    const result = await agent(
      `${COMMON}
YOU ARE FIXING VERIFIED REVIEW FINDINGS in the area "${area.title}" (${area.paths.join(', ')}). You are the only one changing the tree right now, so you may run every check: 'npm run verify', and where your change touches the database 'npx supabase db reset' then 'npm run db:types'; where it touches what the real services do, 'npm run test:stack' (it empties the local Supabase database); where it touches screens or journeys, 'npm run build' then 'npx playwright test --trace off' (Playwright starts and stops the production server on port 3000 itself; make sure nothing is listening there first — 'curl -s -m 2 -o /dev/null http://127.0.0.1:3000/login; echo $?' prints 7 when the port is free — and leave nothing listening).
${A.ownMigrations}
For each finding below: first understand it and reproduce it. If it is real, write or extend a test that fails because of it (a database test for a rule or a permission, a stack test for what the services allow, a unit test for pure logic, a journey for what a person sees), then fix the cause — not the symptom, and not only the one place the reviewer happened to look: search for the same mistake elsewhere. If it turns out not to be a defect, say exactly why. Some findings overlap; fix each cause once. Keep every earlier test passing; never weaken a test. Keep texts in both languages in step. If a fix changes behaviour described in docs/specs or in the module report draft, update that text too.
Findings marked "unverified" or "uncertain" were not proven: investigate first and change something only if the defect is real.
A fix that needs a decision from the project owner (a price, a policy, a legal text) is not yours to take: choose the safest behaviour, and record the question under decisions_for_owner.

Findings (${mine.length}):
${mine.map((f) => `${show(f)}\n   Verifier (${f.status}): ${f.note}`).join('\n\n')}

Finish by running 'npm run verify' and report its real result with the counts.`,
      { label: `fix:${area.key}${round > 1 ? `:r${round}` : ''}`, phase: 'Fix', schema: FIXES, ...LEAN(area.model) },
    )
    if (result) {
      outcomes.push(...result.outcomes)
      files.push(...result.files)
      ownerNotes.push(...result.decisions_for_owner)
    } else {
      outcomes.push(...mine.map((f) => ({ id: f.id, outcome: 'not_fixed', what: 'the fixer returned nothing' })))
    }
  }

  let gate = null
  for (let attempt = 1; A.gate !== false && attempt <= 2 && !(gate && gate.green); attempt += 1) {
    gate = await agent(
      `${COMMON}
YOU ARE THE GATEKEEPER after a round of fixes. You are alone in the tree. Run both gates from a clean state, in /home/user/nn/platform:
1. 'npm run verify' — types, lint, conventions, unit tests, database tests, production build.
2. 'npm run verify:stack' — it resets the local Supabase database, runs the stack tests, builds, and runs the browser journeys (Playwright starts and stops the production server on port 3000 itself; check first that nothing is listening there — 'curl -s -m 2 -o /dev/null http://127.0.0.1:3000/login; echo $?' prints 7 when the port is free — and if something answers, report it rather than killing it).
${A.ownMigrations}
If something fails, find the cause and repair it properly (never by weakening, skipping or deleting a test; a test that is itself wrong may be corrected, and you must say why it was wrong), then run the failed gate again from the start. A journey that fails only sometimes is a defect to fix (usually a missing wait for a state), not something to re-run until it passes. Stop when both gates pass in one complete run each, or when you have something you cannot repair — then say exactly what and why.
${gate ? `A previous attempt ended like this: verify = ${gate.verify}; verify:stack = ${gate.verify_stack}; remaining: ${gate.remaining.join(' | ')}` : ''}
Report the real counts printed by each gate.`,
      { label: `gate${round > 1 ? `:r${round}` : ''}${attempt > 1 ? `:again` : ''}`, phase: 'Gate', schema: GATE, ...LEAN() },
    )
  }
  lastGate = gate
  history.push({
    round,
    found: fresh.length,
    acted: actionable.length,
    refuted: refuted.map((f) => `${f.id} ${f.title}: ${verdictOf[f.id].reason}`),
    acted_on: actionable.map((f) => ({ id: f.id, severity: f.severity, status: f.status, where: `${f.file}:${f.line}`, title: f.title })),
    outcomes,
    files: [...new Set(files)],
    decisions_for_owner: ownerNotes,
    gate,
  })
  if (!gate || !gate.green) break
}

return { rounds: history, gate: lastGate }
