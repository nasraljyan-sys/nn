# Lean rules — how the remaining modules are built (owner's instruction of 23 Dec 2026, decision D13)

The owner asked to speed the work up: less repeated planning, fewer reviews, no redundant tests; working
modules first. **Never cut:** security, the accuracy of money, the essential tests of each gate, the
approved design. These rules outrank any heavier instruction in an older brief.

## What every slice does

1. **Build the thing first.** Read only what your slice needs: the part of the brief that names you, the
   contract file of the module's database, and the files you will change. Do not survey the repository.
2. **Decide small things yourself** and list them in your report (one line each). Stop only for a rule of
   CLAUDE.md, real money, a secret, or something irreversible.
3. **Run only your own checks while you work:** `npx vitest run --project unit <your test files>`,
   `npx eslint <your files>`, `npm run typecheck`, `npm run check:conventions`; a database slice runs the
   database tests of its own files. **Do not run the full gates** (`npm run verify`, `npm run verify:stack`,
   the whole browser suite) unless your slice is told it is the one that runs them: the lead runs each gate
   once per stage.
4. **Look at each screen once:** Arabic at 390 wide and English at 1440, with realistic data, plus one
   empty state and one refused form where the page has them. Carry out each action once and have it
   refused once. No matrix of persons × states × widths.
5. **Report in at most 40 lines:** what exists now, what you checked (command → result), what you did not,
   decisions for the owner. No narrative.

## Tests that are essential (always written)

- **Database tests** for every business rule of the module (the rule's number in the test's name), for who
  may call each command and who may not, and a line in `supabase/tests/access-matrix.ts` for every new
  table, view and function.
- **Money** (modules 6 and 9 above all): the whole calculation table of the specification, property tests
  (no negative balance, every entry balanced, the sum of parts equals the whole in whole halalas),
  idempotency (the same key twice changes nothing), and concurrency (two sessions at once) for every
  command that moves or reserves money.
- **Unit tests** for pure logic only: parsers, calculations, validation limits, offer tables.
- **One browser journey per journey of the module's gate**, written against the pages as a person uses
  them, and the quality checks (no accessibility violation, no sideways scroll, no console error) for
  each new page in both languages.

## Tests that are not written any more

- A second layer that proves again what the database tests prove (a stack-test file per module). The
  access matrix already runs through the real Data API in `tests/stack/direct-api.test.ts`; add a stack
  test only for something that exists only outside the database (an upload, a route handler, a header).
- Unit tests that mock the database to restate an action's argument mapping.
- Reference screenshots of every state, and running a passing suite again "to be sure".

## Reviews

- One security-and-money pass per module, on the code that decides access or amounts. It is read in two
  halves, because Module 4's single reader ran out of room before reaching everything and its most
  serious finding was in the database: one reader on the module's database as soon as it is complete
  (its fixes land before the application is built on it), one on the application layer when the screens
  exist. Each says plainly what it did not reach. Modules 6 and 9 get a further reader on the money path.
  No style, wording or test-quality review rounds, and no second round to check the first.
- What a pass finds is fixed once and proven by a test that failed before the fix.

## Security rules learned the hard way (Module 4's security pass found each of these)

1. **Having created something is not a permission.** "I uploaded it", "I wrote it", "I am its owner" never
   grants access by itself: the membership, role or standing that justified the act must still hold at the
   moment of reading. Test it: the creator removed from the client, the client on hold, the clipper
   suspended.
2. **A rule that only a command enforces is not enforced** if a policy lets the same person reach the same
   thing directly with their own token (the Data API, the storage service). Whatever must be recorded or
   decided on every access is reachable only through the command; give the direct path no policy.
3. **Never guess what a person typed.** A number, an amount, a date or a link that is not in an accepted
   form is refused with a sentence that says how to write it; it is never "cleaned" into something else.
4. **Two steps in two services are a window.** When a database step and a storage (or any outside) step
   belong together, the database side is made single-use (a ticket consumed, a tombstone written), so
   that nothing can slip in between.
5. **An exactly-once act is exactly-once in the database**, not in the form: a key or a state check that
   the command itself holds.

## Design

- The approved direction (decision D10) and `docs/specs/DESIGN-SYSTEM.md` hold without exception: one
  blue stage per screen, the shared components of `components/ui/**` and of earlier modules before any new
  one, logical CSS only, every word from the message files in both languages, Latin digits.
