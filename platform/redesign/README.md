# Laqta redesign preview

An interactive preview of the redesign (phase 1 and 2), kept apart from the running platform. It has demo data only: no server, no sign-in, nothing saved, nothing paid.
Background: `docs/redesign/AUDIT-AND-APPROACH.md`. New server features it would need: `docs/redesign/BACKEND-PROPOSAL.md`.

```bash
cd platform/redesign && npm ci && npm run dev
```

Opens at `http://127.0.0.1:4400`. `npm run build` writes `dist/`, which runs from any folder.

| Address | Screen |
|---|---|
| `#home`, `#home-story`, `#home-clips`, `#home-calculator`, `#home-campaigns`, `#home-faq` | Homepage and its sections |
| `#advertiser`, `-campaigns`, `-clips`, `-reports`, `-billing`, `-new` | Advertiser |
| `#clipper`, `-campaigns`, `-clips`, `-submit`, `-wallet`, `-notifications` | Clipper |
| `#admin`, `-review`, `-campaigns`, `-clippers`, `-clients`, `-withdrawals`, `-ledger`, `-content` and more in its menu | Admin |
| `#campaign`, `#campaign-clipper` | Campaign details, as each side may see it |

Add `en-` after `#` for English, for example `#en-admin-review`.

## Where things are

- `src/data/demo.ts`: every demo figure. Totals match the reward rule; `src/data/rules.ts` holds the rule and uses the platform's own `lib/money.ts`.
- `src/styles.css`: imports the platform's `app/globals.css`, so colors come from one place.
- `src/ui`, `src/video`, `src/shell`: shared parts. `src/pages`: one folder per screen group.
- `BRAND` in `src/app/state.tsx`: the name, in one place.
- `public/media`: placeholder clips. `scripts/media` holds the Blender scenes and the cutting script that made them.

## Checks

With `npm run build` done and `npx vite preview --port 4401 --host 127.0.0.1` running:

```bash
node scripts/check.cjs          # overflow, console, failed requests, WCAG 2.2 AA rules that axe can test
node scripts/keyboard.cjs       # keyboard alone: every stop named, visible, ringed; dialogs hold and return focus
node scripts/video-check.cjs    # one clip at a time, muted, only in view
node scripts/fallback-check.cjs # autoplay refused, file missing
node scripts/vitals.cjs         # LCP, CLS, slowest interaction in a throttled browser
```

The platform's own type check and lint skip this folder. It is removed once the approved design is built into the platform.
