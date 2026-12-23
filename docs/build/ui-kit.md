# Clip Mode — UI kit for dashboard screens

> **Module 7 correction:** `ScopedRules` / `scopeOf` no longer exist. A `<style nonce>` is refused when a page is
> opened by in-app navigation, so computed sizes are now SVG attributes (`components/ui/clip-columns.tsx`). Ignore
> every mention of `ScopedRules` below.

A reference for people who build dashboard screens in parallel (Module 4 and later) and must
produce screens that look and behave like the existing ones without re-reading every component.

Written from a read-only study of the working tree at `/home/user/nn` on 2026-12-23. Nothing in
the repository was changed, and no build, test, script or database command was run: every
statement below comes from reading a file.

## How to read this file

- Paths are relative to `/home/user/nn/platform/`. `../` is the repository root
  (`../docs/specs/DESIGN-SYSTEM.md`, `../PROGRESS.md`).
- `file:12` is line 12 of that file; `file:12-20` is a range. Line numbers are those of the
  files as they were on the date above.
- **(inferred)** marks a conclusion of mine that no file states. Everything else is stated in,
  or directly visible in, the cited lines.
- Short names: **DS** = `../docs/specs/DESIGN-SYSTEM.md`, **DG** = `docs/DEVELOPER-GUIDE.md`.
- Where documents and code disagree, the disagreement is reported (Appendix A), not resolved.
- In code blocks, `<angle brackets>` are placeholders; everything else is copied from the cited
  file unless the block is labelled "skeleton".
- Status of the sources. DS opens with «الحالة: التوجه معتمد (D10). هذه الوثيقة تفصّله،
  وتفاصيلها بانتظار الاعتماد.» (DS:3). `../CLAUDE.md` (D11) says the ten engineering
  specifications are approved. Whether D11 covers the details of DS is not said in any file I
  read, so the DS details are quoted here as the written rule, not as an owner decision.

## The fourteen rules that cause most rework

Each is explained, with its source, in the part named in brackets.

1. A dashboard page is a server component: `pageStart` → guard → texts → `PanelShell` →
   `PageHeader` (the only `h1`) → exactly one `Stage` → cards. [3]
2. No `style` attribute anywhere. It works in `next dev` and breaks in the production build
   the journeys run against. [8.1]
3. Design tokens only: no hex or `rgb(`, no default Tailwind colours, no `left`/`right`
   classes; breakpoints `md` and `desk` only. [2, 8.2]
4. No text in code. Every sentence lives in `lib/i18n/messages/ar|en/<section>.json`, same
   keys in both. [4]
5. Every figure carries the class `num`; every handle, email, link and id is `dir="ltr"` or
   inside `<bdi>`. [8.5]
6. Every `DataTable` cell is rendered twice (table and card). Anything with an `id` inside a
   cell must include the `view` argument in that id. [1.8]
7. A new form field shows no error text until its name is added to `fieldNames` in
   `components/auth/use-form-messages.ts` and to both `fieldErrors.json` files. A new error
   code shows the generic sentence until it is in `lib/errors.ts` and both `errors.json`. [1.17]
8. A form never loses what was typed: `key` + `defaultValue` from `failure.values`. [3.7]
9. `ConfirmDialog` closes whatever the server answers and cannot show an error. [1.9]
10. One primary button per area; one white button at most on the stage. [7]
11. Honesty labels are part of the screen: `SourcedNumber`, `SimulatedChip`, `DemoChip`. [7]
12. Exactly one `h1` per page, no sideways scrolling at 360/768/1440, no console error:
    `tests/e2e/quality.spec.ts` checks all three on every listed page. [5]
13. Money is a whole number of halalas; show it with `formatAmount`, read it with
    `parseAmountToHalalas`, never `parseFloat`. [8.13]
14. `requireClipper` does not check that the clipper is approved, and `requireBrand` returns
    the person's first organisation only. [8.19]

---

# Part 1 — Components

## 1.0 Map

Kind: **C** = client component (`'use client'`). **S** = async server component (it awaits
translations or request headers), so it cannot be imported by a client component; pass it in as
`children` or as a prop instead. **P** = plain function with no hooks and no `await`; it renders
on either side.

| Component | Import from | Kind | Section |
|---|---|---|---|
| `PanelShell`, `PanelFrame`, `PanelNavList`, `PageHeader` | `@/components/panel/panel-shell` | S (`PageHeader` is plain, but lives in this server module) | 1.1 |
| `PlannedSection` | `@/components/panel/planned-section` | S | 1.1 |
| `Stage` | `@/components/ui/stage` (re-exported by `panel-shell`) | P | 1.2 |
| `Card`, `StatCard` | `@/components/ui/card` (`Card` re-exported by `panel-shell`) | P | 1.3 |
| `Button`, `buttonClass`, `ButtonVariant` | `@/components/ui/button` | P | 1.4 |
| `SubmitButton` | `@/components/ui/submit-button` | C | 1.4 |
| `ActionButton` | `@/components/ui/action-button` | C | 1.5 |
| `StatusChip`, `ChipTone` | `@/components/ui/status-chip` | P | 1.6 |
| `DemoChip`, `SimulatedChip` | `@/components/ui/chips` | S | 1.6 |
| `Alert` | `@/components/ui/alert` | P | 1.6 |
| `Field`, `AmountField`, `SelectField`, `TextAreaField`, `FileField`, `Check`, `ChoiceGroup`, `inputClass` | `@/components/ui/field` | P | 1.7 |
| `DataTable`, `Column` | `@/components/ui/data-table` | P | 1.8 |
| `ConfirmDialog` | `@/components/ui/confirm-dialog` | C | 1.9 |
| `EmptyState` | `@/components/ui/empty-state` | P | 1.10 |
| `Tabs`, `TabItem` | `@/components/ui/tabs` | C | 1.11 |
| `useToast` (`ToastProvider` is already mounted) | `@/components/ui/toast` | C | 1.12 |
| `BudgetBar` | `@/components/ui/budget-bar` | P | 1.13 |
| `ClipColumns` | `@/components/ui/clip-columns` | S (through `ScopedRules`) | 1.13 |
| `ScopedRules`, `scopeOf` | `@/components/ui/scoped-rules` | S | 1.13 |
| `SourcedNumber` | `@/components/ui/sourced-number` | P | 1.13 |
| `ClipThumb` | `@/components/ui/clip-thumb` | P | 1.13 |
| `ReviewRow` | `@/components/ui/review-row` | P | 1.13 |
| `Skeleton`, `SkeletonCard`, `SkeletonStat` | `@/components/ui/skeleton` | P | 1.14 |
| `Icon`, `IconName`, `iconNames` | `@/components/ui/icon` | P | 1.15 |
| `Disclosure`, `LanguageSwitch`, `Logo`, `EnvBanner` | `@/components/ui/…` | C, C, P, S | 1.16 (shell only) |
| `useFormMessages` | `@/components/auth/use-form-messages` | C (hook) | 1.17 |
| `AuthForm`, `textLinkClass` | `@/components/auth/auth-form`, `@/components/auth/auth-shell` | C, constant | 1.17 |
| `pageStart`, guards, `navOf`, money and date helpers, `Link` | `@/lib/…` | server helpers | 1.18 |

DS says «كل مكوّن يُبنى مرة واحدة في `components/ui/` بحالاته كلها.» (DS:105), and DG says
"Look there before writing a component, and add a new shared component to that gallery"
(DG:174-176).

## 1.1 The page frame: `PanelShell`, `PageHeader`, `PlannedSection`

### `PanelShell` — `components/panel/panel-shell.tsx:73-127`

```tsx
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';
```

Props (`panel-shell.tsx:73-83`):

- `context: SessionContext` — what the guard returned.
- `panel: Panel | 'account'` — `'admin'`, `'brand'`, `'clipper'`, or `'account'`.
- `current: string` — the open section's key: `''` for the panel's home, the navigation key
  (`'requests'`, `'team'`, `'campaigns'`) for a section, `'account'` on the account page
  (`panel-shell.tsx:69-72`).
- `children`.

Server or client: async server component (it awaits `getTranslations`, `panel-shell.tsx:84`).

What it renders:

- `PanelFrame` (`panel-shell.tsx:47-67`): a wrapper of at most 1280px that becomes a grid of
  `240px` + content from `desk` (`:51`). The sidebar is sticky and scrolls on its own from
  `desk` (`:52`).
- **Below `desk`** the sidebar is a bar at the top with the logo and one menu button; the
  navigation sits behind a `Disclosure showFrom="desk"` (`:56`) and is laid out in two columns
  (`grid grid-cols-2 gap-1 desk:grid-cols-1`, `:25`). The menu closes on Escape and when the
  page changes (`components/ui/disclosure.tsx:29-44`).
- `<main id="main" className="gutter flex min-w-0 flex-col gap-6 py-6 desk:ps-4">` (`:62`).
  So: the page's children are direct flex children spaced by `gap-6`; a page never renders its
  own `<main>`, never adds the gutter again, and needs no outer margins. The skip link in the
  root layout targets `#main` (`app/[locale]/layout.tsx:46-51`).
- The section list comes from `navOf(home, context)` (`:94`), so a section the person's role
  may not open is not offered; the open one gets `aria-current="page"` when
  `current === item.key` (`:30`). A detail page such as `/admin/campaigns/<id>` should pass
  `current="campaigns"` so the section stays marked (inferred).
- Below the sections: links to the person's other panels (`:96-105`), the account link
  (`:106-111`), the language switch and the sign-out form (`:113-120`).

Accessibility: the navigation is `<nav aria-label={t('navLabel')}>` (`:57`); there is exactly
one `main`.

What it expects from its parent: the page has already called a guard and passes the same
`context`.

Example — `app/[locale]/(panel)/admin/page.tsx:21-23`:

```tsx
<PanelShell context={context} panel="admin" current="">
  <PageHeader eyebrow={t('admin.eyebrow')} title={t('admin.home.title')} />
  <Stage compact titleAs="h2" title={t('greeting', { name: context.full_name ?? '' })}>
```

`PanelFrame` and `PanelNavList` are used directly only by the admin model, which has no signed-in
person (`app/[locale]/(dev)/dev/admin-model/page.tsx:127-141`). Real pages use `PanelShell`.

### `PageHeader` — `components/panel/panel-shell.tsx:133-159`

Props (`:133-145`):

- `eyebrow?: string` — where you are (`text-small font-semibold text-muted`, `:149`). A string
  only: it cannot hold a link.
- `title: string` — rendered as the page's `h1` with class `t-h1` (`:151`).
- `chip?: ReactNode` — sits beside the title (`:152`).
- `lead?: ReactNode` — `text-body max-w-[65ch] text-muted` (`:154`).
- `action?: ReactNode` — placed opposite the heading (`:156`).

Non-obvious: the header is `flex flex-wrap items-end justify-between` (`:147`), so on a narrow
screen `action` wraps under the heading. The comment sets the rule: "the page's one `h1`, and at
most one primary action opposite it" (`:129-132`). None of the pages that exist today passes
`action`.

Examples — `app/[locale]/(panel)/admin/requests/page.tsx:50`, and with a chip
`components/panel/planned-section.tsx:24-28`:

```tsx
<PageHeader eyebrow={tp('admin.eyebrow')} title={t('title')} lead={t('lead')} />
```

```tsx
<PageHeader
  eyebrow={t(`${panel}.nav`)}
  title={text(`${panel}.sections.${section}.nav`)}
  chip={<StatusChip tone="mute">{t('planned.chip')}</StatusChip>}
/>
```

### `PlannedSection` — `components/panel/planned-section.tsx:17-46`

The page of a section that is in the menu but not built. Props: `panel: Panel`,
`section: string`, `context: SessionContext`. It answers `notFound()` when the key is not a
planned section or is not in this person's navigation (`:18-19`). It is rendered by the three
catch-all pages `app/[locale]/(panel)/<panel>/[section]/page.tsx`
(`app/[locale]/(panel)/admin/[section]/page.tsx:5-9`). Once a section has its own folder with a
`page.tsx`, that page is served instead of the catch-all (inferred from how `admin/requests`
and `admin/team` already sit beside `admin/[section]`), and its line in `lib/panel/nav.ts` gets
`built: true` (`lib/panel/nav.ts:7-9`, DG:202-203).

## 1.2 `Stage` — `components/ui/stage.tsx:10-40`

```tsx
import { Stage } from '@/components/ui/stage'; // or from '@/components/panel/panel-shell'
```

Props (`stage.tsx:17-25`):

- `eyebrow?: ReactNode` — small line above the title (`text-small font-semibold text-blue-on`, `:33`).
- `title?: string` — optional; a stage may carry only a chip and a sentence.
- `titleAs?: 'h1' | 'h2'` — default `'h1'`. Pass `'h2'` whenever a `PageHeader` is above it.
- `compact?: boolean` — default `false`. "A lower stage, for dense screens such as the
  agency's (design system §9)" (`:21`).
- `aside?: ReactNode` — "A white card or a chart placed beside the text on wide screens" (`:23`).
- `children?: ReactNode`.

Server or client: plain.

Non-obvious behaviour:

- Padding is `clamp(16px,3vw,28px)` when compact, otherwise `clamp(20px,4vw,40px)`; radius
  `rounded-stage`; background `bg-blue-600`; text `text-surface` (`:30`).
- The title's size follows `compact`, not `titleAs`: `t-h2` when compact, otherwise `t-h1`
  (`:34`). `titleAs="h2"` without `compact` therefore gives an `h2` element at the `t-h1` size
  (this is what the brand and clipper homes do, `app/[locale]/(panel)/brand/page.tsx:19`,
  `app/[locale]/(panel)/clipper/page.tsx:24`).
- **Below `desk`** `aside` is stacked under the text; from `desk` the stage is two columns
  `minmax(0,1.2fr)` + `minmax(0,1fr)` aligned to the bottom (`:30`).
- Children are a flex column with `gap-3` (`:32`). A button placed directly as a child would
  stretch to the full width, so existing pages wrap it in a `<div>`
  (`app/[locale]/(panel)/admin/page.tsx:37-41`).

Rules it serves: exactly one per screen and "one white button at most on it" (`stage.tsx:3-5`);
DS §1.1 and §4.2 (DS:8, DS:126); no shadow inside it (DS:81).

What goes inside (classes copied from real pages):

- A sentence: `<p className="text-body max-w-[60ch] text-blue-on">` (`admin/page.tsx:44`).
- The key number: `<span className="num t-stat-xl">` followed by
  `<span className="text-body text-blue-on">` in a `p.flex flex-wrap items-baseline gap-x-3`
  (`admin/page.tsx:33-36`).
- The one action: `<Link href=… className={buttonClass('on-stage')}>` (`admin/page.tsx:38-40`).
- Chips: a `ul.flex flex-wrap gap-2` with an `aria-label` (`admin/page.tsx:24-30`).
- A budget bar: `<BudgetBar tone="on-stage" …>` (`app/[locale]/(dev)/dev/components/page.tsx:68`).
- A chart as `aside`: `<ClipColumns tone="on-stage" …>` (`dev/admin-model/page.tsx:148-160`).

Examples — `app/[locale]/(panel)/admin/page.tsx:23-46` (compact, with a number and a button) and
`app/[locale]/(panel)/clipper/application/page.tsx:48-62` (compact, no title, a status chip):

```tsx
<Stage compact titleAs="h2" title={t('greeting', { name: context.full_name ?? '' })}>
  <ul className="flex flex-wrap gap-2" aria-label={t('yourRoles')}>
    {context.agency_roles.map((role) => (
      <li key={role}>
        <StatusChip tone="info">{tr(role)}</StatusChip>
      </li>
    ))}
  </ul>
  {followsRequests && waiting > 0 ? (
    <>
      <p className="flex flex-wrap items-baseline gap-x-3">
        <span className="num t-stat-xl">{waiting}</span>
        <span className="text-body text-blue-on">{t('admin.home.stageRequests')}</span>
      </p>
      <div>
        <Link href="/admin/requests" className={buttonClass('on-stage')}>
          {t('admin.home.openRequests')}
        </Link>
      </div>
    </>
  ) : (
    <p className="text-body max-w-[60ch] text-blue-on">{t('admin.home.stageNone')}</p>
  )}
</Stage>
```

## 1.3 `Card` and `StatCard` — `components/ui/card.tsx`

### `Card` (`card.tsx:7-38`)

Props (`:14-21`): `title?: string`, `lead?: string`, `action?: ReactNode` ("One link or button
that belongs to the whole card, shown opposite the title", `:17`), `level?: 2 | 3` (default
`2`), `className?: string`, `children`.

- Renders `<section class="flex min-w-0 flex-col gap-4 rounded-card bg-surface p-[clamp(16px,3vw,24px)] shadow-card">` (`:25`).
- The heading is `h2` with `t-h3` at level 2, or `h3` with `text-body font-bold` at level 3
  (`:23`, `:29`). "The title is an `h2` unless the card sits under another heading, in which
  case pass `level={3}`" (`:4-5`).
- **`lead` and `action` are rendered only when `title` is set** (`:26-34`). A card without a
  title is just the white surface.
- Plain component; no behaviour of its own.

Examples — a titled card `app/[locale]/(panel)/account/page.tsx:30`, a card with a chip as its
action `dev/admin-model/page.tsx:283`, an untitled card around a table
`admin/requests/page.tsx:54`:

```tsx
<Card title={t('withdrawals')} lead={t('withdrawalsLead')} action={<SimulatedChip />}>
```

### `StatCard` (`card.tsx:41-69`)

Props (`:48-55`): `label: string`, `value: string` (already formatted), `unit?: string`,
`note?: ReactNode`, `chip?: ReactNode`, `className?: string`. It renders a `div` with no
heading: the label (`text-label font-semibold text-muted`, `:59`), the value in
`num t-stat` (`:63`), the unit and the note.

Example — `dev/admin-model/page.tsx:169-174` (the agency's row of figures: two columns, four
from `desk`):

```tsx
<div className="grid grid-cols-2 gap-4 desk:grid-cols-4">
  <StatCard label={t('sActive')} value="4" note={t('sActiveNote')} />
  …
  <StatCard label={t('sWithdrawals')} value="5" note={t('sWithdrawalsNote')} chip={<SimulatedChip />} />
</div>
```

and with money, `dev/components/page.tsx:132`:

```tsx
<StatCard label={t('statLabel')} value={formatAmount(124_050)} unit={tc('currency')} note={t('statNote')} chip={<SimulatedChip />} />
```

## 1.4 Buttons — `components/ui/button.tsx`, `components/ui/submit-button.tsx`

### `buttonClass(variant = 'primary', extra = '')` (`button.tsx:18-20`)

The class string "for anything that should look like a button (a link, for example)" (`:17`).
This is how every link-as-button is written:

```tsx
<Link href="/join/advertiser" className={buttonClass('secondary')}>   // admin/requests/page.tsx:65
```

Variants (`button.tsx:3`, `:8-15`):

| Variant | Look | Use |
|---|---|---|
| `primary` | blue, white text | the one main action of an area (DS:111) |
| `secondary` | white with a `line` border | everything else |
| `text` | blue text, underline on hover, narrow padding | "cancel", "close", a link inside a card title |
| `danger` | white with a red border and red text | actions that cannot be undone |
| `on-stage` | white with blue text | "The one button allowed on the blue stage" (`:13`) |

Base (`:5-6`): `min-h-11` (44px), `rounded-control`, `px-5`, `text-small font-semibold`,
`transition-colors duration-100`, dimmed when `disabled` or `aria-disabled`.

### `Button` (`button.tsx:27-57`)

Props: every `<button>` attribute plus `variant?: ButtonVariant` (default `'primary'`),
`loading?: boolean` (default `false`), `loadingLabel?: string`.

- **`type` defaults to `'button'`** (`:30`): a `Button` inside a form does not submit it. Use
  `SubmitButton` for that.
- While `loading` it becomes a plain button with no handler, with `aria-busy` and
  `aria-disabled`, a pulsing dot and `loadingLabel` (`:39-51`): "a loading button keeps its
  place and width, says what it is doing, and ignores clicks" (`:24-25`).
- It has no hooks, but an `onClick` can only be given from a client component (inferred from
  React's rule that functions do not cross from server to client; the server-rendered gallery
  uses `Button` without handlers, `dev/components/page.tsx:76-91`, and the client editor uses it
  with one, `components/team/member-editor.tsx:40`).

### `SubmitButton` (`submit-button.tsx:11-41`) — client

Props (`:18-25`): `children`, `pendingLabel: string` (required), `variant?` (default
`'primary'`), `className?`, `name?`, `value?`.

- It reads `useFormStatus()` (`:26`), so it must be inside the `<form>` it submits.
- While the form is being sent it shows `pendingLabel`, sets `aria-disabled` and refuses a
  second click, but stays focusable (it is not `disabled`) (`:7-9`, `:32-38`).

Example — `components/panel/application-form.tsx:125-127`:

```tsx
<div>
  <SubmitButton pendingLabel={tc('sending')}>{editing ? t('update') : t('submit')}</SubmitButton>
</div>
```

Pending labels that already exist: `common.saving` «يُحفَظ…», `common.sending` «يُرسَل…»,
`common.loading` «يُحمَّل…» (`lib/i18n/messages/ar/common.json:12-14`) and `auth.common.pending`.

## 1.5 `ActionButton` — `components/ui/action-button.tsx:14-65` — client

"A single-button action (revoke, remove, switch off). With `confirm`, the first press only asks;
the second button names the action and does it" (`:10-13`).

Props (`:21-28`):

- `action: (state: FormState, form: FormData) => Promise<FormState>` — a server action with the
  `useActionState` signature.
- `hidden?: Record<string, string>` — hidden inputs sent with it.
- `label: string`, `pending: string`.
- `variant?: ButtonVariant` — default `'secondary'`.
- `confirm?: { question: string; yes: string; no: string }`.

Behaviour:

- It owns its `useActionState` and `useFormMessages` (`:29-31`) and shows the translated error
  of the action in an `Alert tone="no"` above the button (`:36`, `:48`).
- With `confirm`, the first click only switches to the asking state (`:33-44`); then it shows
  the question, a submit button labelled `confirm.yes` and a text button `confirm.no`
  (`:52-61`). The confirmation is inline, not a dialog.
- It renders nothing on success; the screen changes because the action revalidates or
  redirects (inferred: `state.ok` is not used in the file).
- It cannot carry a visible field (a reason, a note). For that see `ConfirmDialog`.

Examples — `components/team/team-section.tsx:152-157` and
`app/[locale]/(panel)/account/page.tsx:48-54`:

```tsx
<ActionButton
  action={revokeInviteAction}
  hidden={{ invitation_id: invitation.id }}
  label={t('revoke')}
  pending={tc('pending')}
/>
```

```tsx
<ActionButton
  action={disableMfaAction}
  label={t('mfaDisable')}
  pending={tc('pending')}
  variant="danger"
  confirm={{ question: t('mfaDisableQuestion'), yes: t('mfaDisableYes'), no: t('cancel') }}
/>
```

## 1.6 `StatusChip`, `DemoChip`, `SimulatedChip`, `Alert`

### `StatusChip` (`components/ui/status-chip.tsx:14-22`)

Props: `tone: ChipTone` (`'ok' | 'wait' | 'no' | 'info' | 'mute'`, `:3`), `children`.
Class: `text-label inline-flex items-center rounded-chip px-2.5 py-1 font-semibold whitespace-nowrap`
plus the tone's background and text colour (`:5-11`, `:17`).

- "A status is always carried by text, never by colour alone" (`:13`; DS:112, DS:157).
- `whitespace-nowrap`: a chip never wraps, so chip texts must stay short enough for 360px
  (inferred).
- The meaning of each tone is fixed by DS §2.1; see Part 7.

The existing tone maps, to copy the pattern from:

```tsx
// app/[locale]/(panel)/admin/requests/page.tsx:18-22
const statusTone: Record<Inquiry['status'], ChipTone> = {
  new: 'wait',
  in_progress: 'info',
  closed: 'mute',
};
// app/[locale]/(panel)/clipper/page.tsx:11
const tones: Record<string, ChipTone> = { applied: 'wait', approved: 'ok', suspended: 'no', banned: 'no' };
```

```tsx
<StatusChip tone={statusTone[row.status]}>{ts(row.status)}</StatusChip>   // admin/requests/page.tsx:129
```

### `DemoChip`, `SimulatedChip` (`components/ui/chips.tsx:5-14`)

No props. Both are async server components and render a `wait` chip with
`common.demoData` «بيانات تجريبية» and `common.simulated` «محاكاة»
(`lib/i18n/messages/ar/common.json:4-5`). `DemoChip` "marks invented figures, wherever they are
shown" (`chips.tsx:4`); `SimulatedChip` "marks money that did not move: every payment during
development (D7, BR-6.17)" (`chips.tsx:10`). Because they are async, a client component cannot
import them: pass them in from the server page, as `StatCard chip={<SimulatedChip />}` does
(`dev/admin-model/page.tsx:173`).

### `Alert` (`components/ui/alert.tsx:13-22`)

Props: `tone: 'no' | 'ok' | 'info' | 'wait'`, `children`. It is `role="alert"` for `no` and
`role="status"` for the rest (`:16`): "Errors are announced at once; the rest politely" (`:12`).
Class `text-small rounded-control px-4 py-3 font-semibold` (`:17`).

Used for: the form's error and success message (`components/panel/application-form.tsx:52-53`),
an error that belongs to a group of fields (`application-form.tsx:68`), a note such as "no
pending invitations" (`components/team/team-section.tsx:162`).

## 1.7 Form fields — `components/ui/field.tsx`

Common props of `Field`, `AmountField`, `SelectField`, `TextAreaField`, `FileField`
(`field.tsx:6-13`):

- `label: string`, `name: string`.
- `hint?: ReactNode` — shown under the control in `text-label text-muted`.
- `error?: string` — shown under the control in `text-small font-semibold text-no-fg`.
- `optionalLabel?: string` — "Shown after the label for fields that may be left empty" (`:11`);
  pass `tc('optional')` («اختياري», `ar/common.json:8`).
- `className?: string` — applied to the field's wrapper, not to the control (`:29`).
- Every native attribute of the control (`required`, `maxLength`, `defaultValue`,
  `autoComplete`, `placeholder`, `dir`, `id`, …) is passed through.

What the shared frame does (`field.tsx:15-57`):

- The label is always above the control; the error comes directly under the control, then the
  hint (`:30-50`) — DS:113.
- `id` defaults to `field-${name}` (`:69`, `:98`, `:134`, `:166`, `:195`). **Two fields with
  the same `name` on one page get the same id** unless `id` is passed. This matters inside
  table cells and repeated dialogs (1.8, 1.9).
- With an error the control gets `aria-invalid` and `aria-describedby` pointing to the error
  and the hint (`:55-57`, `:79-80`); `aria-invalid` also turns the border red (`inputClass`, `:3-4`).
- All controls are uncontrolled (`defaultValue`, `defaultChecked`). How typed values survive an
  error is in 3.7.
- The comment at `:32` explains a detail worth keeping in any hand-written label: "The space
  matters: without it Arabic joins the label's last letter to the next word."

| Component | Lines | What is specific |
|---|---|---|
| `Field` | `:60-85` | `type` decides. For `email`, `password`, `url`, `number`, `tel`, `date` it sets `dir="ltr"` and `rtl:text-end` (`:70-71`, `:75`, `:81`). A text field that holds a handle or a code needs `dir="ltr"` passed by hand (`application-form.tsx:89`). Read-only fields get a grey background. |
| `AmountField` | `:88-120` | Extra prop `currency: string` (pass `tc('currency')`). Always `type="text"`, `inputMode="decimal"`, `dir="ltr"`, class `num`; the currency sits in a grey box beside the input (`:101-117`). The server receives the typed text and must parse it with `parseAmountToHalalas` (`lib/money.ts:54-62`). |
| `SelectField` | `:122-154` | Extra props `placeholder?: string` (an empty first option, `:145`) and `options: Array<{ value: string; label: string }>`. The browser's own select. |
| `TextAreaField` | `:156-180` | `rows` defaults to 4; `resize-y`. |
| `FileField` | `:186-209` | The browser's own file control in a dashed frame; `hint` says what is accepted (`:182-185`). It only chooses a file: no upload, no progress, no list of files. |
| `Check` | `:212-241` | Props `label: ReactNode`, `hint?: string`, `error?: string` plus every input attribute. `type` is `checkbox` unless you pass `type="radio"` (`:223-224`; `components/team/invite-form.tsx:76`). The input is wrapped by its label; the row is at least 44px tall. The error id is `check-${name}-error` (`:218`). |
| `ChoiceGroup` | `:244-274` | Props `legend`, `hint?`, `error?`, `name`, `children`. A `fieldset` whose error and hint are linked with `aria-describedby`. Its `name` only builds the ids (`group-${name}`, `:257`); each `Check` inside still needs its own `name`. |
| `inputClass` | `:3-4` | The class string of a control, for the rare hand-written one (`components/auth/profile-form.tsx:44`, `components/team/invite-form.tsx:53`). |

Today only the gallery uses `AmountField` and `FileField` (`dev/components/page.tsx:117`,
`:121`); no real form has used them yet.

Examples — `components/panel/application-form.tsx:58` (text), `:73-82` (select),
`components/site/inquiry-form.tsx:68-72` (a group of checkboxes),
`dev/components/page.tsx:117` (amount):

```tsx
<Field key={k('display_name', defaults.display_name)} name="display_name" label={t('display_name')} hint={t('displayHint')} required maxLength={80} defaultValue={value('display_name', defaults.display_name)} error={fieldError('display_name')} />
```

```tsx
<SelectField
  key={k(`platform_${n}`, saved?.platform ?? '')}
  name={`platform_${n}`}
  label={`${t('account', { n })} — ${t('platform')}`}
  optionalLabel={n > 1 ? tc('optional') : undefined}
  placeholder={t('choosePlatform')}
  options={platforms.map((platform) => ({ value: platform, label: tp(platform) }))}
  defaultValue={value(`platform_${n}`, saved?.platform ?? '')}
  required={n === 1}
/>
```

```tsx
<ChoiceGroup name="platforms" legend={t('joinBrand.platforms')} error={fieldError('platforms')}>
  {platforms.map((platform) => (
    <Check key={`${platform}:${chosen.includes(platform)}`} name="platforms" value={platform} label={tp(platform)} defaultChecked={chosen.includes(platform)} />
  ))}
</ChoiceGroup>
```

```tsx
<AmountField name="g_amount" label={t('fAmount')} currency={tc('currency')} defaultValue="1,240.50" />
```

## 1.8 `DataTable` — `components/ui/data-table.tsx`

```tsx
import { DataTable } from '@/components/ui/data-table';
```

Props (`data-table.tsx:17-33`):

- `caption: string` — the table's hidden caption and the card list's `aria-label`.
- `columns: Array<Column<Row>>`.
- `rows: Row[]`, `rowKey: (row: Row) => string`.
- `empty?: ReactNode` — "What to show instead of an empty table" (`:29`).
- `tableFrom?: 'md' | 'desk'` — default `'md'`. "The width from which it is a table. Wide
  tables stay cards until the desktop width" (`:31`).

`Column<Row>` (`:3-10`):

- `key: string`, `header: string`.
- `cell: (row: Row, view: 'table' | 'card') => ReactNode` — "`view` says which of the two
  renderings is asking, for cells that need unique ids" (`:6`).
- `numeric?: boolean` — "Figures are aligned to the end of the cell so their digits line up" (`:8`).

Server or client: plain. Its `columns` and `rowKey` are functions, so the table has to be built
in the same kind of component that defines them; every existing table is built in a server page
(inferred from React's server/client rule).

Non-obvious behaviour:

- `rows.length === 0 && empty` returns only `empty` (`:34`). Without `empty` an empty table
  renders a header with no rows (inferred from the code). Always pass `empty`.
- **Both renderings are always in the page**; CSS hides one: `hidden md:table` / `md:hidden`,
  or the `desk` pair (`:36`). The comment says "Only one of the two is rendered to assistive
  tools at a time — the other is `display: none`" (`:12-16`). Consequences:
  - every `cell` function runs twice per row, so an element with an `id` inside a cell must
    build the id from `view` (see the dialog field below);
  - a form or a dialog inside a cell exists twice in the page;
  - a test must not expect a text of a row to appear once in the DOM (inferred).
- **From the breakpoint up** it is a `<table>`: the first column's cell is `<th scope="row">`
  with normal weight (`:58-63`), so give the name its own `font-semibold`; header cells are
  `text-label text-muted`; `numeric` columns are end-aligned (`:47`, `:63`).
- **Below the breakpoint** each row is a card (`li.rounded-control border border-line p-4`,
  `:76`): the first column is the card's title (`:77`), the other columns become label/value
  pairs in a two-column grid with the value **end-aligned** (`:78-85`).
- A cell must therefore look right start-aligned in the table and end-aligned in the card. The
  existing pages do it with a breakpoint class that matches `tableFrom`:
  `flex flex-col items-end gap-1 desk:items-start` and
  `flex flex-wrap justify-end gap-2 desk:justify-start` with `tableFrom="desk"`
  (`admin/requests/page.tsx:128`, `:140`), `md:justify-start` with the default
  (`dev/admin-model/page.tsx:216`). Blocks of text get `text-start`
  (`admin/requests/page.tsx:76`, `:94`).
- It never scrolls sideways: DS:115 «على الجوال يتحول كل صف إلى بطاقة، لا تمرير أفقي».

Accessibility: `caption` (hidden), `scope="col"` and `scope="row"`, a labelled list for the
cards.

Example with `view` — `dev/admin-model/page.tsx:212-220` (the whole pattern with a real action
is in 3.10):

```tsx
{
  key: 'decision',
  header: t('qDecision'),
  cell: (row, view) => (
    <span className="flex flex-wrap justify-end gap-2 md:justify-start">
      <DemoReviewActions id={`${view}-${row.handle}`} handle={row.handle} allowEdit={false} />
    </span>
  ),
},
```

## 1.9 `ConfirmDialog` — `components/ui/confirm-dialog.tsx:16-96` — client

Props (`:28-42`):

- `trigger: ReactNode` — the text of the button that opens the dialog (the component renders
  that button itself).
- `triggerVariant?: ButtonVariant` — default `'secondary'`.
- `title: string` — names the action; rendered as `h2.t-h3` (`:77-79`).
- `children?: ReactNode` — explanation and, if needed, fields.
- `confirm: string` — the confirm button's text: it "repeats the verb — never a bare 'OK'" (`:9-10`).
- `pending: string`, `cancel: string`.
- `tone?: 'normal' | 'danger'` — default `'normal'`; `danger` "is for actions that cannot be
  undone" (`:10`) and makes the confirm button red.
- `action?: (form: FormData) => void | Promise<void>` — a plain form action.
- `fields?: Record<string, string>` — "Hidden values sent with the confirmation" (`:38`).
- `onConfirm?: (form: FormData) => void` — "For dialogs that change nothing on the server (the
  component gallery)" (`:40`).

Behaviour and focus:

- "It is the browser's own modal dialog: focus moves in and is kept in, Escape closes it, and
  focus returns to the button that opened it" (`:12-14`). The trigger carries
  `aria-haspopup="dialog"` (`:49`); the dialog is labelled by its title (`:54`).
- Size and look: `w-[min(92vw,480px)] rounded-card`, scrim behind it, `open:animate-enter` (`:55`).
- `children` are inside the form (`:80`), so any field placed there is submitted together with
  `fields`. The children wrapper is `text-body flex flex-col gap-4 text-muted`: a plain `<p>`
  comes out muted.
- **The form awaits `action(form)` and then closes the dialog** (`:58-65`). `action` returns
  nothing, so the dialog cannot show a server error, cannot keep what was typed after a
  refusal, and cannot require a field on the server's word. The one existing action of this
  kind only logs a failure (`lib/site/actions.ts:161`).
- The signature is the plain one `(form: FormData)`, not the `useActionState` one
  `(state, form)`. A server page may pass a server action straight in
  (`admin/requests/page.tsx:165`).
- A field inside the dialog needs a unique `id` when the dialog is repeated per row
  (`admin/requests/page.tsx:169`, `components/dev/review-actions.tsx:16`, `:26`, `:51`).
- DS:117 asks more of the wording than the component can enforce: «للأفعال التي لا تُعكس:
  يذكر الأثر بالأرقام، وزر التأكيد يسمّي الفعل («اصرف 1,240.50 ر.س»)».

Example with extra fields: see 3.9 (`admin/requests/page.tsx:159-170`).

## 1.10 `EmptyState` — `components/ui/empty-state.tsx:8-32`

Props (`:14-20`): `icon?: IconName` (default `'inbox'`), `title: string`, `body?: ReactNode`,
`action?: ReactNode`, `level?: 2 | 3` (default `2`).

- "An empty area never stays blank: one sentence says why it is empty, and one button says what
  to do next" (`:4-7`; DS:119 «جملة تشرح وزر للخطوة التالية»).
- A dashed white card (`:23`), the icon in a blue tile, the title as `h2` or `h3` with `t-h3`
  (`:21`, `:27`), the body in `text-body max-w-[60ch] text-muted` (`:28`).
- `action` is rendered as given: pass a `Link` with `buttonClass(…)`.
- Use `level={3}` when it sits under a card title or another `h2`
  (`dev/components/page.tsx:223`).

Examples: see 3.11.

## 1.11 `Tabs` — `components/ui/tabs.tsx:18-98` — client

Props (`:23-29`): `label: string` ("Names the group for screen readers"),
`items: TabItem[]` (`{ id: string; label: string; content: ReactNode }`, `:5-9`),
`variant?: 'tabs' | 'toggle'` (default `'tabs'`), `initial?: string`.

- `variant="toggle"` "is only for exactly two choices; with more, use tabs" (`:12-13`; DS:116
  «المبدّل لخيارين فقط»).
- Keyboard and focus: one stop in the tab order; the arrow keys move between tabs following the
  reading direction; Home and End jump (`:15-16`, `:34-48`); each panel is focusable (`:90`).
- **The selected tab is component state** (`useState`, `:31`): it is not in the address, is
  lost on reload, and cannot be linked to. **Every panel is rendered**; the inactive ones are
  only `hidden` (`:83-95`), so all tabs' content is loaded with the page.
- `content` may be nodes rendered by the server page and passed in
  (`dev/components/page.tsx:172-179`).

Example — `app/[locale]/(site)/page.tsx:116-123`:

```tsx
<Tabs
  variant="toggle"
  label={t('home.take.toggle')}
  items={[
    { id: 'brand', label: t('home.take.brand'), content: cards('b') },
    { id: 'clipper', label: t('home.take.clipper'), content: cards('c') },
  ]}
/>
```

## 1.12 Toasts — `components/ui/toast.tsx` — client

`const toast = useToast(); toast('ok' | 'no' | 'info', message)` (`:76-81`). The provider is
already mounted around every page (`app/[locale]/layout.tsx:54`).

- Success and information leave after 6 seconds; an error stays until closed; at most three are
  shown (`:21-26`, `:35-36`).
- The two live regions (`role="status"` and `role="alert"`) are always in the page and sit
  outside `main` (`:64-70`). This is one reason tests scope those roles to `main` (Part 5).
- Only the gallery uses toasts today (`components/dev/demo-pieces.tsx:9-16`). Real forms show
  their result with an `Alert` inside the form.

## 1.13 Clip Mode's own pieces

### `BudgetBar` — `components/ui/budget-bar.tsx:8-65`

Props (`:16-25`): `spent`, `reserved`, `total` (all `Halalas`, whole numbers),
`labels: { spent: string; reserved: string; remaining: string }`, `currency: string`,
`tone?: 'on-stage' | 'on-surface'` (default `'on-surface'`), `compact?: boolean` (default
`false`: "Only the bar, for table rows — the caller writes the figures next to it", `:23`).

- The bar is an SVG, "so the widths are attributes, not styles. It fills from the start side"
  (`:39`); it is mirrored in right-to-left (`rtl:-scale-x-100`, `:44`) and hidden from
  assistive tools; the legend under it writes the three figures with `formatAmount`
  (`:49-62`): "nothing depends on colour" (`:5-6`).
- Remaining is `max(0, total − spent − reserved)` (`:27`).
- The labels already exist: `common.budget.spent|reserved|remaining` («مصروف»، «محجوز للمراجعة»،
  «متبقٍ», `ar/common.json:15-19`).

Examples — full, `dev/components/page.tsx:249`; in a table row, `dev/admin-model/page.tsx:244-265`:

```tsx
<BudgetBar spent={demoCampaign.spent} reserved={demoCampaign.reserved} total={demoCampaign.budget} currency={tc('currency')} labels={budget} />
```

```tsx
<span className="flex w-full min-w-[8.5rem] flex-col gap-1.5 md:min-w-[11rem]">
  <span className="text-small flex flex-wrap items-baseline gap-x-1.5">
    <span className="num font-bold">{formatAmount(row.spent)}</span>
    <span className="text-muted">{tc('of')}</span>
    <span className="num">{formatAmount(row.budget)}</span>
    <span className="text-muted">{tc('currency')}</span>
  </span>
  <BudgetBar
    compact
    spent={row.spent}
    reserved={row.reserved}
    total={row.budget}
    currency={tc('currency')}
    labels={{
      spent: tc('budget.spent'),
      reserved: tc('budget.reserved'),
      remaining: tc('budget.remaining'),
    }}
  />
</span>
```

### `ClipColumns` — `components/ui/clip-columns.tsx:21-117`

«أعمدة المقاطع», the project's chart. Props (`:30-41`): `title`, `unit`,
`columns: ClipColumn[]` (`{ label; value: number; display: string; state?: 'approved' | 'review'; highlight?: boolean }`, `:3-13`),
`tone?`, `showLabels?`, `legend?: { approved; review }`,
`tableHeaders: { item; value }`, `reviewLabel?`.

- Column heights come from data, so they are written as CSS rules that carry the response's
  nonce (`:43-49`, `components/ui/scoped-rules.tsx:13-22`). `ScopedRules` reads the request
  headers, which makes `ClipColumns` usable only from a server component (inferred from
  `scoped-rules.tsx:19-21`).
- The drawing is hidden from assistive tools and the same figures are given as a table
  (`:90-114`; DS:139). The axis starts at zero (`:18`; DS:140). One colour, one highlight at
  most (DS:138).
- `common.chart.*` holds the shared words (`ar/common.json:24-31`).

Example — `dev/admin-model/page.tsx:149-159`.

### `ScopedRules`, `scopeOf` — `components/ui/scoped-rules.tsx`

For any value computed from data that would otherwise need a `style` attribute. "Only numbers
computed here may be put in a rule — never text that came from a person" (`:16-17`).

### `SourcedNumber` — `components/ui/sourced-number.tsx:7-36`

Props (`:14-23`): `value: string` ("Already formatted"), `unit?`, `source: 'platform' | 'manual'`,
`sourceLabel: string`, `readAt: string` ("already worded"), `size?: 'md' | 'lg'`.
"A view count never appears alone: beside it, where it came from … and when it was last read"
(`:3-6`; DS:10, DS:129). The source words exist: `common.source.platform|manual`
(`ar/common.json:20-23`).

```tsx
<SourcedNumber value={formatCount(row.views)} source={row.source} sourceLabel={tc(`source.${row.source}`)} readAt={row.read} />   // dev/admin-model/page.tsx:210
```

### `ClipThumb`, `ReviewRow`

`ClipThumb({ label, size = 'md' })` is a neutral 9:16 rectangle with `role="img"`; "No image is
fetched from a platform to fill it" (`components/ui/clip-thumb.tsx:3-17`; DS:130).
`ReviewRow({ thumbLabel, title, meta, link?, status?, actions? })` renders an `<li>`; the parent
supplies the `<ul aria-label=…>` (`components/ui/review-row.tsx:10-37`,
`dev/components/page.tsx:260-271`). Both belong to Module 5.

## 1.14 Skeletons — `components/ui/skeleton.tsx`

`Skeleton({ className })`, `SkeletonCard({ label, rows = 3 })`, `SkeletonStat({ label })`.
"Placeholders in the shape of what is coming — never a spinner" (`:1-4`; DS:120). The two cards
are `role="status"` with a hidden label. Only the gallery uses them
(`dev/components/page.tsx:227-228`): there is no `loading.tsx` anywhere under `app/`.

## 1.15 `Icon` — `components/ui/icon.tsx`

`Icon({ name, className = 'size-5', flip = false })` (`:239-255`). "An icon is always decoration
here — the text next to it carries the meaning — so it is hidden from screen readers" (`:3-8`).
`flip` mirrors a directional icon in right-to-left (DS:98). The shapes are drawn in this file;
no icon package is installed.

The 34 names: `home grid megaphone clip columns receipt message users user sliders wallet upload
link book support bell flag scale gift table file review eye search inbox building menu close
check chevron arrow alert info clock`.

## 1.16 Shell-only pieces

`Disclosure` (the menu button below `desk`), `LanguageSwitch`, `Logo` and `EnvBanner` are placed
by the shells and the root layout (`panel-shell.tsx:54-56`, `:114`;
`app/[locale]/layout.tsx:52`). A page never adds them.

## 1.17 Form helpers that live outside `components/ui`

### `useFormMessages(state)` — `components/auth/use-form-messages.ts:17-37` — client hook

"Turns the outcome of a server action into text: one message for the form, and one per field.
Codes are translated here; nothing coming from the server is shown as-is" (`:13-16`).

Returns `{ formError, fieldError, valueOf, failure }`:

- `formError: string | null` — the sentence of `errors.<code>`. `RATE_LIMITED` is given
  `{minutes}` (`:25-26`). It is `null` when the code is `VALIDATION_FAILED` and there are field
  errors (`:27-29`): then only the fields speak.
- `fieldError(name): string | undefined` — the sentence of `fieldErrors.<name>`, **only if the
  failure names that field and the name is in the fixed list `fieldNames`** (`:6-10`,
  `:32-33`). The list today: `email password full_name org_name phone roles code goal platforms
  budget_range content_url message subject consent display_name country city bio accounts
  sample_links age terms`. A campaign field such as `title` or `budget` returns `undefined`
  until it is added there and to `lib/i18n/messages/ar|en/fieldErrors.json`.
- There is one sentence per field name, whatever the problem was: the server's problem code
  (`TOO_SHORT`, `TOO_LONG`, `INVALID`, `lib/validation/auth.ts:52-59`) is not used to choose the
  text. So the sentence must say the whole rule, as the existing ones do («اكتب اسمك (حتى 120
  حرفاً).», `ar/fieldErrors.json:4`).
- `valueOf(name, fallback = '')` — what the person typed, from `failure.values` (`:34`).
- `failure` — the raw `ActionFailure`, for forms that need `failure.values` directly
  (`components/panel/application-form.tsx:32-36`).

### `AuthForm`, `textLinkClass`

`AuthForm` (`components/auth/auth-form.tsx:26-75`) builds a form from a list of text fields, all
required, with one full-width button; it serves the account screens. `textLinkClass`
(`components/auth/auth-shell.tsx:53`) is the class of an inline link:
`'font-semibold text-blue-700 underline underline-offset-4'`.

## 1.18 Server helpers every page calls

| Helper | Where | What it gives |
|---|---|---|
| `pageStart(props)` | `lib/auth/page.ts:13-23` | Checks the language, sets it for the request, returns `{ locale, params, query }`; `query(name)` is the first value of a query parameter or `null`. `PageProps<P>` types a page with dynamic segments (`:7-10`). |
| `requireAgency(nextPath, roles?)` | `lib/auth/guards.ts:37-44` | `SessionContext`. Needs an agency role and a completed second step (`aal2`); with `roles`, one of them — "the owner always passes". Otherwise `notFound()`. |
| `requireBrand(nextPath)` | `lib/auth/guards.ts:46-51` | `{ context, brand }`; `brand` is the person's **first** membership (`:48`). |
| `requireClipper(nextPath)` | `lib/auth/guards.ts:53-57` | `SessionContext`; it only checks that a clipper profile exists, **not** that its status is `approved`. |
| `requireUser(nextPath?)` | `lib/auth/guards.ts:20-26` | Any signed-in, active person. |
| `SessionContext`, `BrandMembership`, `BrandPermission` | `lib/auth/context.ts:5-33` | `agency_roles`, `brands[].roles`, `brands[].permissions` (`request_campaign`, `review_clips`, `view_billing`, `manage_team`), `clipper.status` (`applied`, `approved`, `suspended`, `banned`), `full_name`, `locale`, `user_id`. |
| `navOf`, `plannedSection`, `NavItem` | `lib/panel/nav.ts:11-90` | The sections of each panel, who may open them, and whether they are built. |
| `formatAmount`, `formatCount`, `parseAmountToHalalas` | `lib/money.ts:21-34`, `:54-62` | `124050` → `"1,240.50"`; `1284000` → `"1,284,000"`; typed text → halalas or `null`. |
| `formatDate(value, locale)` | `lib/format.ts:4-9` | A medium date in Riyadh time with Latin digits. It is the only date helper. |
| `Link`, `redirect`, `usePathname`, `useRouter` | `lib/i18n/navigation.ts:4-5` | "Always import navigation helpers from here." Addresses are written without the language (`/admin/requests`). |
| `createClient()` | `lib/supabase/server.ts` | The person's own session; used by loaders in `lib/<area>/data.ts` (`lib/panel/data.ts:53-61`). |

The guard is not the protection: "They decide what a person is shown; they are not what keeps
data safe — Row Level Security in the database does that" (`lib/auth/guards.ts:7-13`).

---

# Part 2 — Classes and tokens (`app/globals.css`)

The file's first comment is the rule for everything below: "Components use these tokens only; no
colour or radius value is written inside a component" (`app/globals.css:1-2`; DS:16 «لا قيمة لون
أو قياس مكتوبة مباشرة في مكوّن»). The default Tailwind palette is removed on purpose
(`--color-*: initial`, `globals.css:6-7`): classes such as `bg-white`, `text-gray-500` or
`text-red-600` do not exist here (inferred from that line); use the names below.

## 2.1 Type

| Class | Value (`globals.css`) | Where it is used | Rule it serves |
|---|---|---|---|
| `t-display` | `clamp(36px, 6vw, 64px)` / 1.12 / 900, Zain (`:109-114`) | The public site's page title only (`components/site/site-shell.tsx:106`) | DS:63 «عنوان الرئيسية» |
| `t-h1` | `clamp(28px, 4vw, 44px)` / 1.2 / 800, Zain (`:115-120`) | The page's `h1` in `PageHeader`; the title of a non-compact `Stage` | DS:64 «عنوان الصفحة» |
| `t-h2` | `clamp(24px, 3vw, 32px)` / 1.25 / 800, Zain (`:121-126`) | The title of a compact `Stage` | DS:65 (values differ, Appendix A) |
| `t-h3` | `22px` / 1.3 / 800, Zain (`:127-132`) | Card titles, `EmptyState` titles, dialog titles, `legend`s of form sections (`components/panel/application-form.tsx:56`) | DS:66 (values differ, Appendix A) |
| `t-stat-xl` | `clamp(40px, 7vw, 64px)` / 1 / 900, **no font of its own** (`:133-137`) | The stage's number; always written `num t-stat-xl` | DS:67 «رقم اللوح» |
| `t-stat` | `28px` / 1.1 / 800, no font of its own (`:138-142`) | A card's number; always `num t-stat` | DS:68 «رقم البطاقة» |
| `text-body` | 16px / 1.75 (`:48-49`) | Paragraphs | DS:69 |
| `text-small` | 14px / 1.6 (`:46-47`) | Buttons, field labels (with `font-semibold`), table cells, notes | DS:70 «الشروح» |
| `text-label` | 13px / 1.4 (`:44-45`) | Chips, table headers, `dt` labels, hints; labels add `font-semibold` | DS:71 «التسميات والوسوم»; DS:73 «أقل قياس نص 13px.» |
| `num` | Zain, `tabular-nums`, `direction: ltr`, `unicode-bidi: isolate` (`:149-154`) | Every figure: counts, amounts, percentages, day numbers | DS:74 «الأرقام لاتينية بعرض ثابت (`tabular-nums`) ودائماً باتجاه LTR، حتى داخل جملة عربية.» |
| `font-display`, `font-sans` | Zain; Noto Sans Arabic (`:34-35`) | Headings and figures; everything else (the page default, `:83`) | DS:53-54 |

There is nothing smaller than `text-label`. Do not write a pixel size for text; the one
exception in the code is a responsive override on a figure
(`app/[locale]/(site)/page.tsx:62`).

## 2.2 Colours

Class stems (`bg-…`, `text-…`, `border-…`, `fill-…`) and their meaning. Values and comments:
`globals.css:9-21`; meanings: DS:22-33.

| Token | Value | Meaning |
|---|---|---|
| `blue-600` | `#1f4bff` | "the stage, the primary button, chart columns" |
| `blue-700` | `#1437c8` | "links, blue text on light, pressed state" |
| `blue-300` | `#a9bcff` | "reserved amounts, secondary columns" |
| `blue-100` | `#eaf0ff` | "active item background, info chip" |
| `blue-on` | `#dce5ff` | "secondary text on the blue stage" (`text-blue-on`) |
| `ink` | `#0c1430` | headings and text (the page default, `:82`) |
| `muted` | `#4a556b` | explanations and labels (`text-muted`) |
| `paper` | `#f5f7fb` | the page's background (`:81`) |
| `surface` | `#ffffff` | cards; also the text colour on the stage (`text-surface`) |
| `line` | `#e3e8f2` | borders of cards, fields and secondary buttons |
| `line-soft` | `#eef1f6` | dividers inside tables and lists; the neutral chip's background |
| `focus` | `#ffb627` | "focus ring only" |
| `scrim` | `rgb(12 20 48 / 0.5)` | "behind a dialog" |

State pairs, always used together as background and text (`globals.css:23-32`), with the meaning
DS gives them (DS:37-43):

| Tone | Background / text | DS meaning (verbatim) |
|---|---|---|
| `ok` | `ok-bg #e3f6ec` / `ok-fg #0b6b43` | «مقبول، نشطة، مدفوع» |
| `wait` | `wait-bg #fff3d6` / `wait-fg #8a5a00` | «قيد المراجعة، بيانات تجريبية، محاكاة» |
| `no` | `no-bg #fde8e6` / `no-fg #b42318` | «مرفوض، ملغاة، خطأ» |
| `info` | `info-bg #eaf0ff` / `info-fg #1437c8` | «بحاجة لتعديل، مسودة» |
| `mute` | `mute-bg #eef1f6` / `mute-fg #4a556b` | «مسوّاة، مؤرشف» |

Rules they serve: DS:9 «الأزرق للفعل والمعنى، لا للزينة. إن لم يكن العنصر زراً أساسياً أو رقماً
رئيسياً أو بياناً، فليس أزرق.»; all pairs are above 4.5:1 (DS:45); there is no dark mode in the
first version (DS:47). `npm run check:conventions` fails on any colour literal outside
`app/globals.css` (`scripts/check-conventions.mjs:33`, `:50`).

## 2.3 Radii, shadow, border

| Class | Value | For |
|---|---|---|
| `rounded-chip` | 10px (`globals.css:37`) | chips, small tiles, the inner buttons of the toggle |
| `rounded-control` | 14px (`:38`) | buttons, fields, alerts, the cards of a `DataTable` below its breakpoint |
| `rounded-card` | 20px (`:39`) | cards, dialogs, empty states |
| `rounded-stage` | 32px (`:40`) | the stage |
| `shadow-card` | `0 1px 2px rgb(12 20 48 / 0.04), 0 8px 24px rgb(12 20 48 / 0.05)` (`:42`) | the only shadow |

Rules: DS:80 (radii), DS:81 «الظل: واحد فقط للبطاقات … لا ظل داخل اللوح.», DS:82 (a 1px `line`
border for fields and secondary buttons). Two tiny literal radii exist inside components for
swatches and bar tops (`components/ui/budget-bar.tsx:53`, `components/ui/clip-columns.tsx:71`);
nothing else writes a radius.

## 2.4 Breakpoints and layout

| Prefix | Width | Layout (DS:86-90) |
|---|---|---|
| none | below 768px | one column; the sidebar is a bar at the top with a menu button |
| `md:` | 48rem = 768px (`globals.css:52`) | two columns for field grids and card pairs |
| `desk:` | 75rem = 1200px (`:53`) | the 240px sidebar beside the content; content at most 1280px |

- Only `md:` and `desk:` are used in `app/` and `components/` (a search for `sm:`, `lg:`, `xl:`
  and `2xl:` finds nothing); DG:190-191 names these two as the breakpoints.
- `gutter` = `padding-inline: clamp(16px, 4vw, 48px)` (`globals.css:145-147`; DS:92). The
  shells apply it (`components/panel/panel-shell.tsx:52`, `:62`); a page does not.
- Every screen must hold at 360, 768 and 1440 pixels without scrolling sideways (DG:200-201;
  `tests/e2e/quality.spec.ts:8`, `:18-22`).
- English is 20–30% longer: «لا عرض ثابت لأي زر أو وسم» (DS:101).

## 2.5 Motion and focus

- `animate-rise` — 600ms, the chart's columns, once (`globals.css:56`; DS:146).
- `animate-enter` — 180ms, dialogs and toasts (`:57`; DS:148).
- Colour changes on buttons, links and tabs: `transition-colors duration-100`
  (`components/ui/button.tsx:6`). DS:147 says 120ms (Appendix A).
- `animate-pulse` is used only by skeleton blocks and the dot of a loading button
  (`components/ui/skeleton.tsx:6`, `components/ui/button.tsx:49`).
- Everything stops under `prefers-reduced-motion` (`globals.css:94-103`; DS:150 «لا حركة متكررة
  ولا تمرير متحرك.»).
- Focus: one global rule, `:focus-visible { outline: 3px solid var(--color-focus); outline-offset: 2px }`
  (`globals.css:89-92`; DS:154 «حلقة تركيز ظاهرة دائماً»). Do not remove an outline. The logo
  link carries a radius class (`rounded-control`, `components/panel/panel-shell.tsx:53`),
  which lets the ring follow its shape; doing the same on any clickable block is advisable
  (inferred — no file states it as a rule).

## 2.6 Spacing the existing screens use

These are habits of the existing code, not tokens (DS:79 gives the scale: unit 4px; 4, 8, 12,
16, 20, 24, 32, 48, 64, 96).

| Where | Classes | Source |
|---|---|---|
| Between the blocks of a page | `gap-6` (from the shell) | `components/panel/panel-shell.tsx:62` |
| Inside a card | `gap-4` | `components/ui/card.tsx:25` |
| Between the fields of a form | `gap-5` | `components/team/invite-form.tsx:39` |
| Between the sections of a long form | `gap-8`, each a `fieldset` with `legend.t-h3` | `components/panel/application-form.tsx:51`, `:55-56` |
| Two fields side by side | `grid gap-5 md:grid-cols-2` | `application-form.tsx:57` |
| Two cards side by side | `grid gap-4 md:grid-cols-2` | `dev/admin-model/page.tsx:282` |
| A row of figures | `grid grid-cols-2 gap-4 desk:grid-cols-4` | `dev/admin-model/page.tsx:169` |
| A list with dividers | `li` with `border-b border-line-soft py-3 last:border-0`, or `ul.divide-y divide-line-soft` | `dev/admin-model/page.tsx:286`, `components/team/team-section.tsx:86` |
| Reading width | `max-w-[60ch]` (stage and empty-state text), `max-w-[65ch]` (header lead) | `admin/page.tsx:44`, `panel-shell.tsx:154` |

---

# Part 3 — Skeletons

Where things go (DG:151-167; `../PROGRESS.md:69`):

| Thing | Place |
|---|---|
| A page | `app/[locale]/(panel)/<panel>/<section>/page.tsx`; a detail page `…/<section>/[id]/page.tsx` |
| A client form | Beside its area: existing forms are in `components/panel/`, `components/team/`, `components/auth/`, `components/site/` |
| Server actions | `lib/<area>/actions.ts` (`'use server'`) |
| Loaders | `lib/<area>/data.ts` (`import 'server-only'`) |
| Input rules | `lib/validation/<area>.ts` |
| Texts | `lib/i18n/messages/ar/<section>.json` and `en/<section>.json` |

A page is an async server component with a default export; it has no `'use client'` and needs
no `export const dynamic` (the root layout already forces per-request rendering because of the
nonce, `app/[locale]/layout.tsx:20-22`).

## 3.1 An agency page — `app/[locale]/(panel)/admin/requests/page.tsx:28-53`, `:177-180`

```tsx
export default async function AdminRequestsPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireAgency('/admin/requests', ['campaign_manager', 'community']);
  const t = await getTranslations('requests');
  const tp = await getTranslations('panel');
  const ts = await getTranslations('status');
  const tc = await getTranslations('common');
  …
  const rows = await listInquiries();
  const waiting = rows.filter((row) => row.status === 'new').length;
  …
  return (
    <PanelShell context={context} panel="admin" current="requests">
      <PageHeader eyebrow={tp('admin.eyebrow')} title={t('title')} lead={t('lead')} />
      <Stage compact titleAs="h2" title={t('stageTitle', { count: waiting })}>
        <p className="text-body max-w-[60ch] text-blue-on">{t('stageLead')}</p>
      </Stage>
      <Card>
        <DataTable … />
      </Card>
    </PanelShell>
  );
}
```

Imports of that page (`:1-16`):

```tsx
import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { formatDate } from '@/lib/format';
import { listInquiries, type Inquiry } from '@/lib/panel/data';
import { updateInquiryAction } from '@/lib/site/actions';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { TextAreaField } from '@/components/ui/field';
import { StatusChip, type ChipTone } from '@/components/ui/status-chip';
import { SubmitButton } from '@/components/ui/submit-button';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';
```

Notes:

- The order is fixed: `pageStart` first, then the guard, then texts, then data (DG:164-167).
- The role list given to `requireAgency` repeats the section's `roles` in `lib/panel/nav.ts`
  (`requests`: `nav.ts:24` and `page.tsx:30`). For the campaign sections the navigation says
  `['campaign_manager']` (`nav.ts:25-26`). The owner passes every list.
- The eyebrow of an agency page is `panel.admin.eyebrow` «لوحة الإدارة»
  (`lib/i18n/messages/ar/panel.json:9`).
- The stage is `compact` with `titleAs="h2"`: this is the agency's density (DS:178;
  `components/ui/stage.tsx:21`).

## 3.2 A client (brand) page — `app/[locale]/(panel)/brand/page.tsx:10-41`

```tsx
export default async function BrandHomePage(props: PageProps) {
  const { locale } = await pageStart(props);
  const { context, brand } = await requireBrand('/brand');
  const t = await getTranslations('panel');
  const tr = await getTranslations('roles');
  const name = locale === 'en' && brand.name_en ? brand.name_en : brand.name_ar;
  return (
    <PanelShell context={context} panel="brand" current="">
      <PageHeader eyebrow={name} title={t('brand.home.title')} />
      <Stage titleAs="h2" title={t('greeting', { name: context.full_name ?? '' })}>
        <ul className="flex flex-wrap gap-2" aria-label={t('yourRoles')}>
          {brand.roles.map((role) => (
            <li key={role}>
              <StatusChip tone="info">{tr(role)}</StatusChip>
            </li>
          ))}
        </ul>
        <p className="text-body max-w-[60ch] text-blue-on">{t('brand.home.stageLead')}</p>
      </Stage>
      <EmptyState
        icon="megaphone"
        title={t('brand.home.emptyTitle')}
        body={t('brand.home.emptyBody')}
        action={
          <Link href="/join/advertiser" className={buttonClass('primary')}>
            {t('brand.home.emptyAction')}
          </Link>
        }
      />
    </PanelShell>
  );
}
```

Notes:

- `requireBrand` returns two things; `brand.org_id` is the organisation the page works on.
- The eyebrow of a brand page is the organisation's name in the page's language (`:15`, `:18`).
- What the person may do is read from the membership, as the team page does:
  `brand.roles.includes('brand_owner')` and `brand.permissions.manage_team === true`
  (`app/[locale]/(panel)/brand/team/page.tsx:12-13`). The permission for campaigns is
  `request_campaign` (`lib/auth/context.ts:7`). The server decides again whatever the page
  shows.
- This page's stage is not `compact`; DG:177-179 describes a compact one (Appendix A).

## 3.3 A clipper page — `app/[locale]/(panel)/clipper/page.tsx:13-24`

```tsx
export default async function ClipperHomePage(props: PageProps) {
  await pageStart(props);
  const context = await requireClipper('/clipper');
  const t = await getTranslations('panel');
  const status = context.clipper?.status ?? 'applied';
  …
  return (
    <PanelShell context={context} panel="clipper" current="">
      <PageHeader eyebrow={t('clipper.eyebrow')} title={t('clipper.home.title')} />
      <Stage titleAs="h2" title={t('greeting', { name: context.full_name ?? '' })}>
```

`requireClipper` lets in a clipper of any status. A page that only an approved clipper may use
must look at `context.clipper?.status` itself. The existing pattern for "this page is not for
you in your present state" is an early return of the shell with an `EmptyState` —
`app/[locale]/(panel)/clipper/application/page.tsx:21-37`:

```tsx
if (context.clipper?.status !== 'applied') {
  return (
    <PanelShell context={context} panel="clipper" current="application">
      <PageHeader eyebrow={tp('clipper.eyebrow')} title={t('title')} />
      <EmptyState
        icon="check"
        title={…}
        body={…}
        action={
          <Link href="/clipper" className={buttonClass('secondary')}>
            {t('backHome')}
          </Link>
        }
      />
    </PanelShell>
  );
}
```

That early return has no `Stage`, although DS:8 says «ولا شاشة لوحة بلا لوح». The unbuilt-section
page has none either (`components/panel/planned-section.tsx:22-45`). See Appendix A.

## 3.4 What differs between the three panels

| | Agency | Client | Clipper |
|---|---|---|---|
| Guard | `requireAgency(path, roles?)` → `context` | `requireBrand(path)` → `{ context, brand }` | `requireClipper(path)` → `context` |
| `panel=` | `"admin"` | `"brand"` | `"clipper"` |
| Eyebrow | `tp('admin.eyebrow')` | the organisation's name | `tp('clipper.eyebrow')` |
| Stage on the existing pages | `compact titleAs="h2"` | `titleAs="h2"` | `titleAs="h2"`; `compact` on the application page |
| Extra check the page makes | the role list | owner or permission flag | `context.clipper?.status` |
| Address prefix | `/admin/…` | `/brand/…` | `/clipper/…` |

Three existing pages have no `PageHeader` and let the stage be the `h1`:
`admin/team/page.tsx:18`, `brand/team/page.tsx:17`, `account/page.tsx:24`
(`<Stage eyebrow={…} title={…}>`). Both forms pass the "one `h1`" check; DG:177-179 describes
the `PageHeader` form.

## 3.5 A page with a dynamic segment — skeleton

The only existing dynamic panel pages are the catch-alls
(`app/[locale]/(panel)/admin/[section]/page.tsx:5-9`):

```tsx
export default async function AdminSectionPage(props: PageProps<{ section: string }>) {
  const { params } = await pageStart(props);
  const context = await requireAgency(`/admin/${params.section}`);
  return <PlannedSection panel="admin" section={params.section} context={context} />;
}
```

A detail page follows from it (skeleton, not existing code):

```tsx
import { notFound } from 'next/navigation';

export default async function <Panel><Thing>Page(props: PageProps<{ id: string }>) {
  const { locale, params } = await pageStart(props);
  const context = await requireAgency(`/admin/<section>/${params.id}`, ['campaign_manager']);
  const thing = await <loadThing>(params.id);   // lib/<area>/data.ts — returns null when Row Level Security hides it
  if (!thing) notFound();                        // "A person without access gets nothing back; the page then answers 'not found'" (DG:161-163)
  …
  return (
    <PanelShell context={context} panel="admin" current="<section>">
```

`params` and `searchParams` are promises in this version of Next.js
(`lib/auth/page.ts:7-10`); `pageStart` awaits them. `AGENTS.md` warns that this Next.js differs
from older ones and asks to read `node_modules/next/dist/docs/` before writing code.

State that belongs in the address (a filter, a chosen tab, "saved") is read with `query()`:
`saved={query('saved') === '1'}` (`app/[locale]/(panel)/account/page.tsx:35`).

## 3.6 The server action a form talks to

Two shapes exist.

**(a) For a form with messages** — `lib/site/actions.ts:114-145` (shortened):

```ts
export async function submitClipperApplicationAction(_previous: FormState, form: FormData): Promise<FormState> {
  …
  const parsed = parse(v.clipperApplicationInput, form, {
    display_name: text(form, 'display_name'),
    …
  });
  if ('failure' in parsed) return parsed.failure;
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc('cmd_submit_clipper_application', { … });
  if (error) return fail(errorCodeOf(error.message), { values: typed(form) });
  revalidatePath('/', 'layout');
  return { ok: true };
}
```

The helpers it uses (`lib/site/actions.ts:20-43`):

```ts
function fail(code: ErrorCode, extra: Partial<ActionFailure> = {}): ActionFailure {
  return { ok: false, code, ...extra };
}

/** What was typed, so an error does not empty the form. Lists are joined with commas. */
function typed(form: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of form.entries()) {
    if (typeof value !== 'string' || key.startsWith('$')) continue;
    out[key] = key in out ? `${out[key]},${value}` : value;
  }
  return out;
}

function parse<S extends z.ZodType>(schema: S, form: FormData, input: unknown): { data: z.infer<S> } | { failure: ActionFailure } {
  const result = schema.safeParse(input);
  if (result.success) return { data: result.data };
  return { failure: fail('VALIDATION_FAILED', { fields: fieldErrors(result.error), values: typed(form) }) };
}
```

- These helpers are private to `lib/site/actions.ts` and are written a second time in
  `lib/auth/actions.ts:27-44`. The two `typed` differ: the account one drops every key whose
  name contains `password`, `code` or `token` (`lib/auth/actions.ts:35`); the site one joins
  repeated keys with commas (`lib/site/actions.ts:29`). No shared module exports them.
- `fieldErrors(error)` names a problem by the first segment of its path
  (`lib/validation/auth.ts:52-59`): a problem in `accounts[0].handle` is reported as `accounts`.
- Every failure path returns `values: typed(form)` (`lib/site/actions.ts:37`, `:54-55`, `:142`).
  That is what lets the form keep what was typed.
- The result type: `FormState<T> = ActionResult<T> | null`; a failure is
  `{ ok: false, code, fields?, retryAfterSeconds?, values? }` (`lib/errors.ts:36-46`). An
  unknown database message becomes `INTERNAL` (`lib/errors.ts:30-34`).
- A result that carries data: `Promise<FormState<{ link: string; email: string }>>` and
  `return { ok: true, data: { … } }` (`lib/auth/actions.ts:332`, `:352`).
- Success by going elsewhere: the profile action redirects to `/account?saved=1`
  (`lib/auth/actions.ts:323-325`) and the page shows the confirmation from the address
  (`components/auth/profile-form.tsx:19`).
- Where a limit applies, count the attempt first: `countAttempt(bucket, subject)`
  (`lib/site/actions.ts:53-54`; DG:151-153).

**(b) For a one-click form or a `ConfirmDialog`** — `lib/site/actions.ts:148-163`:

```ts
export async function updateInquiryAction(form: FormData): Promise<void> {
  const parsed = v.inquiryUpdateInput.safeParse({
    id: text(form, 'id'),
    status: text(form, 'status'),
    note: text(form, 'note') || undefined,
  });
  if (!parsed.success) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc('cmd_update_inquiry', { … });
  if (error) console.error('inquiry not updated', errorCodeOf(error.message));
  revalidatePath('/', 'layout');
}
```

It tells the person nothing when it fails. That is acceptable only where a refusal cannot
happen in normal use (inferred).

## 3.7 A client form — `components/panel/application-form.tsx`

The head of the file (`:1-13`, `:27-36`):

```tsx
'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/lib/i18n/navigation';
import type { FormState } from '@/lib/errors';
import { submitClipperApplicationAction } from '@/lib/site/actions';
import { platforms } from '@/lib/validation/site';
import { Alert } from '@/components/ui/alert';
import { Check, Field, SelectField, TextAreaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { textLinkClass } from '@/components/auth/auth-shell';
import { useFormMessages } from '@/components/auth/use-form-messages';

export function ApplicationForm({ defaults, minAge, editing }: { defaults: ApplicationDefaults; minAge: number; editing: boolean }) {
  const t = useTranslations('application');
  const tc = useTranslations('common');
  const tp = useTranslations('platforms');
  const [state, action] = useActionState<FormState, FormData>(submitClipperApplicationAction, null);
  const { formError, fieldError, failure } = useFormMessages(state);

  // After an error the form shows what was typed; otherwise what is saved.
  const value = (name: string, saved: string) => failure?.values?.[name] ?? saved;
  const k = (name: string, saved: string) => `${name}:${value(name, saved)}`;
```

The body (`:50-63`, `:119-128`):

```tsx
return (
  <form action={action} noValidate className="flex flex-col gap-8">
    {formError ? <Alert tone="no">{formError}</Alert> : null}
    {state?.ok ? <Alert tone="ok">{t('saved')}</Alert> : null}

    <fieldset className="flex flex-col gap-5">
      <legend className="t-h3 mb-4">{t('about')}</legend>
      <div className="grid gap-5 md:grid-cols-2">
        <Field key={k('display_name', defaults.display_name)} name="display_name" label={t('display_name')} hint={t('displayHint')} required maxLength={80} defaultValue={value('display_name', defaults.display_name)} error={fieldError('display_name')} />
        …
      </div>
      <TextAreaField key={k('bio', defaults.bio)} name="bio" label={t('bio')} optionalLabel={tc('optional')} hint={t('bioHint')} maxLength={600} defaultValue={value('bio', defaults.bio)} error={fieldError('bio')} />
    </fieldset>
    …
    <fieldset className="flex flex-col gap-1">
      <legend className="t-h3 mb-2">{t('declarations')}</legend>
      <Check key={k('age', '')} name="age" required defaultChecked={value('age', '') === 'on'} label={t('age', { age: minAge })} error={fieldError('age')} />
      <Check key={k('terms', '')} name="terms" required defaultChecked={value('terms', '') === 'on'} label={t.rich('terms', legal)} error={fieldError('terms')} />
    </fieldset>

    <div>
      <SubmitButton pendingLabel={tc('sending')}>{editing ? t('update') : t('submit')}</SubmitButton>
    </div>
  </form>
);
```

The parts of the pattern:

| Part | How | Source |
|---|---|---|
| State | `useActionState<FormState, FormData>(action, null)`; with data, `useActionState<FormState<{ link: string; email: string }>, FormData>(…)` | `application-form.tsx:31`, `components/team/invite-form.tsx:35` |
| Messages | `const { formError, fieldError, valueOf, failure } = useFormMessages(state)` | `components/auth/use-form-messages.ts:36` |
| The form element | `<form action={action} noValidate className="flex flex-col gap-…">` — `noValidate`, so the server's sentences appear under the fields instead of the browser's bubbles (inferred), while `required` stays on the inputs | `application-form.tsx:51` |
| Hidden fields | `<input type="hidden" name="org_id" value={orgId} />` | `components/team/invite-form.tsx:58`, `components/team/member-editor.tsx:51` |
| **Keeping typed values** | Controls are uncontrolled. Give each one `defaultValue={value(name, saved)}` **and** `key={k(name, saved)}`. "The key makes a field take the typed value back after an error." | `application-form.tsx:34-36`, `components/site/inquiry-form.tsx:48-49` |
| The same, when nothing is saved yet | `key={valueOf('email')}` + `defaultValue={valueOf('email')}` | `components/team/invite-form.tsx:59-69` |
| A checkbox | `key={k('age', '')}` + `defaultChecked={value('age', '') === 'on'}` | `application-form.tsx:121` |
| A group of checkboxes | `const chosen = valueOf('platforms').split(',')`, then `key={`${platform}:${chosen.includes(platform)}`}` + `defaultChecked={chosen.includes(platform)}` (the server joined the values with commas) | `components/site/inquiry-form.tsx:47`, `:70` |
| **A field's error** | `error={fieldError('<name>')}` → the sentence under the control, linked with `aria-describedby`, the control `aria-invalid` | `components/ui/field.tsx:41-45`, `:79-80` |
| An error of a group of rows | `{fieldError('accounts') ? <Alert tone="no">{fieldError('accounts')}</Alert> : null}` at the top of the group, or `<p className="text-small font-semibold text-no-fg">` under the legend | `application-form.tsx:68`, `invite-form.tsx:72` |
| The form's error | `{formError ? <Alert tone="no">{formError}</Alert> : null}` as the first child | `application-form.tsx:52` |
| Success in place | `{state?.ok ? <Alert tone="ok">{t('saved')}</Alert> : null}` | `application-form.tsx:53` |
| Success with a result | a block with `role="status"` that shows `state.data` | `invite-form.tsx:41-57` |
| Success that replaces the form | return a confirmation with `ref`, `tabIndex={-1}`, `role="status"` and move focus to it in an effect | `components/site/inquiry-form.tsx:28-45` |
| Sections | `fieldset` + `legend className="t-h3 mb-4"`; a group of choices: `fieldset` + `legend className="text-small font-semibold"` | `application-form.tsx:55-56`, `invite-form.tsx:70-71` |
| The button | `<div><SubmitButton pendingLabel={…}>…</SubmitButton></div>` — the `div` keeps the button from stretching | `application-form.tsx:125-127` |
| An inline editor that opens in place | `useState(false)`; a `Button` with `aria-label={t('editLabel', { name })}` opens it, a `text` button closes it | `components/team/member-editor.tsx:34-44`, `:84-86` |

The rule behind it: DS:160 «النماذج لا تُمسح عند الخطأ.»; DS:113 «رسالة الخطأ تحت الحقل وتقول كيف
يُصلَح»; DS:159 «رسائل الخطأ مرتبطة بحقولها ومعلَنة لقارئ الشاشة.»

Why the `key` is needed: after a form action finishes, React puts uncontrolled fields back to
their `defaultValue`; changing the key remounts the field with the typed value as its new
default (inferred; the code only says what the key achieves).

The form is placed by its server page inside a `Card`
(`app/[locale]/(panel)/clipper/application/page.tsx:63-76`), which passes the saved values as
`defaults`.

## 3.8 `ActionButton`

Shown in 1.5. With a name in the question — `components/team/member-editor.tsx:90-97`:

```tsx
<ActionButton
  action={removeMemberAction}
  hidden={{ membership_id: membershipId }}
  label={t('remove')}
  pending={tc('pending')}
  variant="danger"
  confirm={{ question: t('removeQuestion', { name }), yes: t('removeYes', { name }), no: t('cancel') }}
/>
```

The action it needs has shape (a) of 3.6 and reads its ids from the hidden inputs
(`lib/auth/actions.ts:381-387`).

## 3.9 `ConfirmDialog` with extra fields — `app/[locale]/(panel)/admin/requests/page.tsx:159-170`

```tsx
<ConfirmDialog
  trigger={t('closeIt')}
  title={t('closeTitle', { name: row.full_name })}
  confirm={t('closeIt')}
  pending={tc('saving')}
  cancel={tc('cancel')}
  action={updateInquiryAction}
  fields={{ id: row.id, status: 'closed' }}
>
  <p>{t('closeBody')}</p>
  <TextAreaField id={`note-${view}-${row.id}`} name="note" label={t('noteLabel')} optionalLabel={tc('optional')} maxLength={2000} rows={3} />
</ConfirmDialog>
```

- `fields` become hidden inputs; the `TextAreaField` inside `children` is submitted with them.
- The `id` contains `view` and the row's id, because the dialog exists once per row and per
  rendering.
- The confirm button repeats the trigger's verb.
- A dialog that asks for a reason before a refusal is modelled, without a server, in
  `components/dev/review-actions.tsx:54-65` (`triggerVariant="danger"`, `tone="danger"`, a
  `SelectField` and a `TextAreaField` as children).
- Its limits are in 1.9: use it only when the server cannot refuse in normal use, or accept
  that a refusal is silent.

## 3.10 `DataTable` columns that use `view` — `app/[locale]/(panel)/admin/requests/page.tsx:136-174`

```tsx
{
  key: 'actions',
  header: t('actions'),
  cell: (row, view) => (
    <span className="flex flex-wrap justify-end gap-2 desk:justify-start">
      {row.status === 'new' ? (
        <form action={updateInquiryAction}>
          <input type="hidden" name="id" value={row.id} />
          <input type="hidden" name="status" value="in_progress" />
          <SubmitButton variant="secondary" pendingLabel={tc('saving')}>
            {t('start')}
          </SubmitButton>
        </form>
      ) : null}
      {row.status === 'closed' ? (
        <form action={updateInquiryAction}> … </form>
      ) : (
        <ConfirmDialog … >
          …
          <TextAreaField id={`note-${view}-${row.id}`} name="note" … />
        </ConfirmDialog>
      )}
    </span>
  ),
},
```

The table around it (`:55-71`):

```tsx
<DataTable
  caption={t('caption')}
  rows={rows}
  rowKey={(row) => row.id}
  tableFrom="desk"
  empty={
    <EmptyState
      title={t('emptyTitle')}
      body={t('emptyBody')}
      action={
        <Link href="/join/advertiser" className={buttonClass('secondary')}>
          {t('emptyAction')}
        </Link>
      }
    />
  }
  columns={[ … ]}
/>
```

Other cells worth copying:

```tsx
// a person: name, organisation, email, phone — admin/requests/page.tsx:76-87
<span className="flex min-w-[12rem] flex-col items-start gap-0.5 text-start">
  <bdi className="font-semibold">{row.full_name}</bdi>
  {row.org_name ? <bdi className="text-label text-muted">{row.org_name}</bdi> : null}
  <a href={`mailto:${row.email}`} dir="ltr" className="text-label font-semibold text-blue-700 underline underline-offset-4 [overflow-wrap:anywhere]">
    {row.email}
  </a>
  {row.phone ? (
    <bdi dir="ltr" className="num text-label text-muted">
      {row.phone}
    </bdi>
  ) : null}
</span>

// a status with its date — admin/requests/page.tsx:128-133
<span className="flex flex-col items-end gap-1 desk:items-start">
  <StatusChip tone={statusTone[row.status]}>{ts(row.status)}</StatusChip>
  <span className="text-label whitespace-nowrap text-muted">
    {t('received')} {formatDate(row.created_at, locale)}
  </span>
</span>

// a count and an amount — dev/components/page.tsx:156-166
{ key: 'views', header: t('colViews'), numeric: true, cell: (row) => <span className="num font-bold">{formatCount(row.views)}</span> },
{
  key: 'reward',
  header: t('colReward'),
  numeric: true,
  cell: (row) => (
    <span className="whitespace-nowrap">
      <span className="num font-bold">{formatAmount(row.reward)}</span> <span className="text-muted">{tc('currency')}</span>
    </span>
  ),
},

// a name with a second line — dev/admin-model/page.tsx:235-238
<span className="flex flex-col text-start">
  <span className="font-semibold">{row.name}</span>
  <span className="text-label text-muted">{row.client}</span>
</span>
```

## 3.11 `EmptyState`

On its own in a page — `app/[locale]/(panel)/brand/page.tsx:29-38`:

```tsx
<EmptyState
  icon="megaphone"
  title={t('brand.home.emptyTitle')}
  body={t('brand.home.emptyBody')}
  action={
    <Link href="/join/advertiser" className={buttonClass('primary')}>
      {t('brand.home.emptyAction')}
    </Link>
  }
/>
```

Without an action — `app/[locale]/(panel)/admin/page.tsx:47`:

```tsx
<EmptyState icon="grid" title={t('admin.home.emptyTitle')} body={t('admin.home.emptyBody')} />
```

Under another heading — `app/[locale]/(dev)/dev/components/page.tsx:223`:

```tsx
<EmptyState level={3} icon="clip" title={t('emptyTitle')} body={t('emptyBody')} action={<Button>{t('emptyAction')}</Button>} />
```

With a mixed body — `components/panel/planned-section.tsx:29-43`:

```tsx
<EmptyState
  icon={item.icon}
  title={t('planned.title', { module: text(`modules.${item.module}`) })}
  body={
    <>
      <span className="font-semibold text-ink">{t('planned.will')}: </span>
      {text(`${panel}.sections.${section}.what`)}
    </>
  }
  action={
    <Link href={`/${panel}`} className={buttonClass('secondary')}>
      {t('planned.back')}
    </Link>
  }
/>
```

As the `empty` of a table: 3.10.

## 3.12 Small recipes that recur

```tsx
// Label and value pairs — admin/requests/page.tsx:41-46
const detail = (label: string, value: React.ReactNode) => (
  <div className="flex flex-wrap gap-x-2">
    <dt className="text-label font-semibold text-muted">{label}</dt>
    <dd className="min-w-0 [overflow-wrap:anywhere]">{typeof value === 'string' ? <bdi>{value}</bdi> : value}</dd>
  </div>
);

// Figures in a grid of definitions — app/[locale]/(site)/page.tsx:65-78
<dl className="text-small grid grid-cols-2 gap-4 border-t border-line-soft pt-4">
  <div className="flex flex-col gap-0.5">
    <dt className="text-label text-muted">{t('home.demo.accepted')}</dt>
    <dd className="flex items-baseline gap-1.5">
      <span className="num t-stat">{d.acceptedClips}</span>
      <span className="text-muted">{tc('of')}</span>
      <span className="num font-bold">{d.submittedClips}</span>
    </dd>
  </div>
  …
</dl>

// "Spent X of Y SAR" — app/[locale]/(site)/page.tsx:80-86
<p className="text-small flex flex-wrap items-baseline gap-x-1.5">
  <span className="text-muted">{t('home.demo.spent')}</span>
  <span className="num font-bold">{formatAmount(d.spent)}</span>
  <span className="text-muted">{tc('of')}</span>
  <span className="num font-bold">{formatAmount(d.budget)}</span>
  <span className="text-muted">{tc('currency')}</span>
</p>

// A list of rows with a chip and an amount — dev/admin-model/page.tsx:284-298
<ul className="flex flex-col">
  {withdrawals.map((row) => (
    <li key={row.handle} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line-soft py-3 last:border-0">
      <bdi dir="ltr" className="text-body font-semibold">
        @{row.handle}
      </bdi>
      <span className="flex flex-wrap items-center gap-3">
        <StatusChip tone={row.tone}>{row.state}</StatusChip>
        <span className="whitespace-nowrap">
          <span className="num font-bold">{formatAmount(row.amount)}</span> <span className="text-small text-muted">{tc('currency')}</span>
        </span>
      </span>
    </li>
  ))}
</ul>

// What happened and when — dev/admin-model/page.tsx:301-308
<li key={n} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-line-soft py-3 last:border-0">
  <span className="text-body">{t(`a${n}`)}</span>
  <span className="text-label text-muted">{t(`t${n}`)}</span>
</li>

// A link that leaves the site — admin/requests/page.tsx:109-117
<a
  href={row.details.content_url}
  rel="noopener noreferrer nofollow"
  target="_blank"
  dir="ltr"
  className="font-semibold text-blue-700 underline underline-offset-4"
>
  {row.details.content_url}
</a>,

// An address on the stage — app/[locale]/(panel)/account/page.tsx:25-27
<p dir="ltr" className="text-body text-start break-all text-blue-on">
  {context.email}
</p>

// A setting with its state and one action — app/[locale]/(panel)/account/page.tsx:40-45
<div className="flex flex-col gap-3">
  <div className="flex flex-wrap items-center gap-3">
    <span className="font-semibold">{t('mfa')}</span>
    <StatusChip tone={context.mfa_enrolled ? 'ok' : 'mute'}>{context.mfa_enrolled ? t('mfaOn') : t('mfaOff')}</StatusChip>
  </div>
  <p className="text-small max-w-[60ch] text-muted">{staff ? t('mfaLeadStaff') : t('mfaLead')}</p>
```

---

# Part 4 — Texts

## 4.1 Looking a text up

| Where | How | Source |
|---|---|---|
| Server component | `const t = await getTranslations('requests');` | `admin/requests/page.tsx:31` |
| A nested namespace | `await getTranslations('auth.common')`, `await getTranslations('site.joinBrand.budgets')` | `account/page.tsx:17`, `admin/requests/page.tsx:36` |
| Client component | `const t = useTranslations('application');` | `components/panel/application-form.tsx:28` |
| With a value | `t('greeting', { name: context.full_name ?? '' })` | `admin/page.tsx:23` |
| With a count | `t('stageTitle', { count: waiting })` and, in the Arabic file, every plural form: `{count, plural, =0 {…} one {…} two {…} few {# …} many {# …} other {# …}}` | `admin/requests/page.tsx:51`, `lib/i18n/messages/ar/requests.json:4` |
| With markup | `t.rich('terms', legal)` where `legal = { terms: (chunks) => <Link href="/terms" className={textLinkClass}>{chunks}</Link>, privacy: … }` | `application-form.tsx:37-48`, `:122` |
| Markup and a value | `t.rich('inviteReady', { email: state.data.email, address: (chunks) => <bdi>{chunks}</bdi> })` | `components/team/invite-form.tsx:43` |
| A figure inside a sentence | `t.rich('footer.cr', { number: () => <bdi className="num">{…}</bdi> })` | `components/site/site-shell.tsx:77` |

Client components receive the messages through the `NextIntlClientProvider` in the root layout
(`app/[locale]/layout.tsx:53`); any namespace can be read on either side (inferred from the
client hook reading `errors` and `fieldErrors`, `components/auth/use-form-messages.ts:18-19`).

## 4.2 Keys are checked by the compiler

`global.d.ts:4-11` types the messages from the Arabic files: "a key that is missing from the
message files is a type error, not a broken screen". So:

- A literal key, or a template over a known union, needs nothing special:
  `t(`kinds.${row.kind}`)` where `kind` is `'campaign' | 'contact'`
  (`admin/requests/page.tsx:98`), `t(`clipper.status.${status}`)` (`clipper/page.tsx:27`),
  `tc(`source.${row.source}`)` (`dev/admin-model/page.tsx:210`).
- A key that is only a `string` at compile time needs a cast. The three forms in use:

```ts
// a whole namespace looked up by a plain string — admin/requests/page.tsx:35
const tPlatforms = (await getTranslations('platforms')) as unknown as (key: string) => string;

// the same on an existing translator — components/panel/panel-shell.tsx:22-23
// Section names are looked up by key; tests/unit/panel-nav.test.ts proves every key has its texts.
const sectionName = t as unknown as (key: string) => string;

// with values — components/panel/planned-section.tsx:21
const text = t as unknown as (key: string, values?: Record<string, string>) => string;
```

  and the narrower form, casting the value to the union the file really has
  (`components/team/team-section.tsx:62`, `:65`):

```ts
tr(role as (typeof agencyRoles)[number])
tp(`${permission as (typeof brandPermissions)[number]}.label`)
```

- After a cast the compiler no longer proves the key exists. The existing answer is a unit test
  that walks the keys (`tests/unit/panel-nav.test.ts:16-28`). A new dynamic lookup (a campaign
  status, an asset kind) needs the same kind of proof (inferred from that comment).

## 4.3 Files

- "No text in a component. Each section of the interface has its own pair of files:
  `lib/i18n/messages/ar/<section>.json` and `lib/i18n/messages/en/<section>.json`, with exactly
  the same keys. The file name is the namespace: `getTranslations('campaigns')` reads
  `ar/campaigns.json`" (DG:207-210).
- A file name is letters and digits starting with a lower-case letter, like `campaigns` or
  `fieldErrors` (`scripts/i18n-index.mjs:21-22`, `:27`); both languages must hold the same files
  (`:36-40`).
- **After adding or removing a section file run `npm run i18n:index`** (`package.json:16`). It
  rewrites `lib/i18n/messages/index.ts`, which begins "Written by `npm run i18n:index` … Do not
  edit by hand." (`scripts/i18n-index.mjs:44`). Adding keys to an existing file needs no run.
- `npm run check:conventions` (`package.json:15`) fails when a key exists in one language only
  (`scripts/check-conventions.mjs:74-77`), when the index is out of date (`:78-84`), and when a
  `.ts` or `.tsx` file under `app`, `components` or `lib` contains an Arabic character outside a
  comment (`:34-38`, `:51`).
- The nineteen sections today: `account adminModel application auth common envBanner errors
  fieldErrors gallery meta notFound panel permissions platforms requests roles site status team`.

## 4.4 Shared sections

DG:220-222 names the shared ones: `common`, `errors` (one sentence per error code),
`fieldErrors` (one per field name), `status`, `platforms`, `roles`, `panel`; "Keep a feature's
own texts in the feature's file."

| Section | What it holds | Notes for campaign screens |
|---|---|---|
| `common` | `brand`, `skipToContent`, `demoData`, `simulated`, `currency` («ر.س»), `switchLanguage`, `optional`, `of`, `close`, `cancel`, `sending`, `saving`, `loading`, `budget.spent|reserved|remaining`, `source.platform|manual`, `chart.item|clip|day|value|approved|review` (`ar/common.json:2-31`) | No "save", "edit", "back", "open", "yes/no": each feature has written its own so far |
| `errors` | one sentence per code of `lib/errors.ts` (21 today) | the campaign commands' codes are not there yet (Part 9) |
| `fieldErrors` | one sentence per field name (24 keys, `ar/fieldErrors.json:2-25`) | `status` and `note` are in the file but not in `fieldNames`, so they can never be shown through `fieldError()` |
| `status` | `approved review accepted needsEdit rejected active draft paused settled new in_progress closed pending` (`ar/status.json:2-14`) | no key for `in_review`, `completed`, `cancelled`; `approved` reads «معتمد» (masculine) while the campaign words in the file are feminine («نشطة», «متوقفة مؤقتاً», «مسوّاة مالياً») — check the wording before reusing it for a campaign (inferred) |
| `platforms` | `tiktok instagram youtube snapchat x` (`ar/platforms.json`) | matches `platforms` in `lib/validation/site.ts:6` |
| `roles` | the five agency roles and the two brand roles (`ar/roles.json`) | |
| `permissions` | `<permission>.label` and `.hint` | |
| `panel` | `navLabel account signOut greeting yourRoles menuOpen menuClose`, `<panel>.eyebrow`, `<panel>.nav`, `<panel>.home.*`, `<panel>.sections.<key>.nav|what`, `clipper.status.*`, `clipper.statusLead.*`, `planned.*`, `modules.<n>` (`ar/panel.json`) | the campaign sections already have `nav` and `what` (`ar/panel.json:17-28`, `:97`, `:155`) |

A new dashboard section needs its texts under `panel.<panel>.sections.<key>` (DG:202-203); the
unit test fails if a section has no `nav`, or is unbuilt and has no `what`
(`tests/unit/panel-nav.test.ts:16-28`).

## 4.5 Wording (DS §7)

- DS:164 «مباشرة وبالفعل: «اطلب سحباً»، «سلّم مقطعاً»، «اقبل»، لا «إرسال» ولا «موافق».»
- DS:165 «الأسماء ثابتة: «كليبر»، «معلن»، «مقطع»، «حملة»، «مشاهدات معتمدة»، «مكافأة». لا مرادفات في
  مواضع مختلفة.»
- DS:166 «الخطأ يقول ما حدث وما الحل: «الرابط مسلَّم من قبل. سلّم رابطاً آخر.»»
- DS:167 «لا مبالغة ولا علامات تعجب.»
- DS:168 «الأرقام بفاصل الآلاف (1,284,000) والمبالغ بخانتين (1,240.50 ر.س).»
- DS:169 «التواريخ ميلادية بصيغة «22 ديسمبر 2026»، والأوقات النسبية للقريب («قبل ساعتين»).»
- DG:223-225: Arabic is written first, plainly, for someone who is not a developer; English
  says the same thing; no competitor's wording.
- The texts of the site, the terms and the privacy page are drafts until the owner approves
  them (`../CLAUDE.md` §5); DG:224-225 says the same of legal and marketing copy.

---

# Part 5 — Tests: adding a page, the fixtures, what a journey may rely on

## 5.1 The rule and the machinery

"**Every new page is added to `tests/e2e/quality.spec.ts`** (accessibility rules, text
direction, one `h1`, no sideways scrolling at 360/768/1440, no console or CSP errors) in both
languages, and to `tests/e2e/screenshots.spec.ts`." (DG:246-248)

| Fact | Source |
|---|---|
| Journeys run against the production build: `webServer.command: 'npm run start'` | `playwright.config.ts:35`; DG:249 |
| An already running server is reused (`reuseExistingServer: true`), so an old build is tested until it is rebuilt and restarted (the consequence is inferred) | `playwright.config.ts:37` |
| One worker: "The journeys share one database and one mail catcher, and some change settings." | `playwright.config.ts:20-21`; DG:245 |
| No retries; 90 seconds per test; 10 seconds per expectation | `playwright.config.ts:24-26` |
| Desktop Chrome with its default window, unless the test sets a size | `playwright.config.ts:32` |
| The journey gate is `npm run verify:stack` and needs the local Supabase stack | `package.json:22`; DG:263-264 |

## 5.2 Adding a page to `tests/e2e/quality.spec.ts`

What `check(page, path, locale)` asserts for each path (`quality.spec.ts:10-26`):

1. The answer's status is below 400; the English page is `/en` + path (`:12-13`).
2. `<html>` has the right `lang` and `dir` (`:14-15`).
3. **Exactly one `h1`** (`:16`).
4. At 360, 768 and 1440 pixels the document is not wider than the window (`:8`, `:18-22`).
5. The automated accessibility rules find nothing (`:24`, `:28-40`).
6. The console logged no error and no script error happened (`:25`;
   `tests/e2e/fixtures.ts:136-144`: "Fails the test if the page logs an error or the browser
   blocks something under the CSP"). A `style` attribute, an image or a request the policy
   blocks ends here (inferred from that comment).

Where the path goes — one list per person; the loop at `:45` runs every test in `ar` and `en`,
so a path is written once:

| Panel | The list | Who is signed in |
|---|---|---|
| Client | `:91` — `['/brand', '/brand/team', '/brand/campaigns', '/brand/reports', '/account', '/mfa/setup']` | `makeBrandOwner()` + `signIn(page, owner.email)` (`:84`, `:90`) |
| Clipper | `:102` — `['/clipper', '/clipper/application', '/clipper/earnings', '/account']` | `makeClipper('applied')` (`:100-101`) — **not approved** |
| Agency | `:128` — `['/admin', '/admin/requests', '/admin/team', '/admin/campaigns', '/admin/settings', '/account', '/mfa']` | an owner granted with `grantOwner`, signed in on a second browser context with its own address (`:109-122`) |

The existing brand test, to copy the shape from (`quality.spec.ts:83-91`):

```ts
test(`brand screens (${locale})`, async ({ page }) => {
  const owner = await makeBrandOwner();
  await stackPool().query(
    `insert into public.invitations (org_id, email, roles, token_hash, expires_at, invited_by)
     values ($1, $2::text, '{brand_member}', encode(extensions.digest($2::text, 'sha256'), 'hex'), now() + interval '7 days', $3)`,
    [owner.orgId, uniqueEmail('pending'), owner.id],
  );
  await signIn(page, owner.email);
  for (const path of ['/brand', '/brand/team', '/brand/campaigns', '/brand/reports', '/account', '/mfa/setup']) await check(page, path, locale);
```

What to know before adding a campaign page:

- `/brand/campaigns` and `/admin/campaigns` are **already in the lists**: today they are the
  "not built yet" page. When the real pages replace it the entries stay and start checking the
  real screens; the new addresses (`/brand/campaigns/new`, `/admin/clients`,
  `/admin/campaigns/new`, `/admin/clippers`, `/clipper/campaigns`, … — `../PROGRESS.md:78-80`)
  are added beside them.
- A page with an id in its address needs a row that exists. The two existing ways to seed are
  a plain `insert` through `stackPool()` (`:85-89`) and a call of a database command
  (`:123-127`). No list contains an address with an id yet, so the path has to be built from
  the id the seed returns (inferred).
- Seed what makes the screen hard, not only what makes it pass: the agency test seeds a request
  whose link is `https://example.com/a-long-address/that-must-wrap` (`:123-127`), because DG
  asks that every screen "survives long names and large numbers at 360, 768 and 1440 pixels
  without scrolling sideways" (DG:200-201).
- The lists check a screen as it first appears. A state that only appears after a click gets
  its own short check after the list, as the existing tests do: a form showing its errors
  (`:57-63`, `:103-107`), an open dialog (`:74-80`, `:129-133`), an open inline editor
  (`:93-96`). New forms and dialogs need the same (inferred from DG:200-201: "Every screen has
  its empty state, its error state").
- The clipper in that test has status `applied`. A screen that only an approved clipper sees
  needs its own person: `makeClipper()` gives `approved` by default
  (`tests/e2e/fixtures.ts:51`). A second person in the same test gets a second browser context
  with its own address, as the agency owner does at `:109-110`.
- A page that redirects somewhere under 400 still passes step 1, and is then checked at the
  address it landed on (inferred from `:12-16`). Make sure the list checks the page you meant.

## 5.3 Adding a page to `tests/e2e/screenshots.spec.ts`

- "They are for people to look at: nothing compares them pixel by pixel. Not part of the normal
  run" (`screenshots.spec.ts:1-5`). The test is skipped unless `SCREENSHOTS` is set (`:52`);
  `npm run screenshots` sets it (`package.json:28`). Files go to
  `platform/screenshots/<language>/<width>/<screen>.png` (`:5`, `:12`), a folder git ignores
  (`.gitignore:15`).
- Add a pair `[name, path]` to the array of the person who can open it:

```ts
// tests/e2e/screenshots.spec.ts:79-82 (client), :87-90 (clipper), :95-99 (agency)
await shoot(brandPage, locale, width, [
  ['brand-home', '/brand'],
  ['brand-section-not-built', '/brand/campaigns'],
]);
```

- Names so far: `brand-home`, `brand-section-not-built`, `clipper-home`,
  `clipper-application`, `admin-home`, `admin-requests`, `admin-section-not-built`: the panel,
  then the screen.
- **`['brand-section-not-built', '/brand/campaigns']` (`:81`) stops showing an unbuilt section
  the day brand campaigns is built.** It then needs another unbuilt section of that panel
  (`lib/panel/nav.ts:46-50` lists them) and the campaigns page needs its own name (inferred).
- The people: `makeBrandOwner()`, `makeClipper('applied')`, two seeded requests (`:65-75`), and
  `agencyOwner(adminPage)` for the agency (`:94`). Every page is shot at 360, 768 and 1440
  (`:13`) with reduced motion, after the network is idle, full page (`:36`, `:46-47`).
- The gallery and the admin model are already in the public list (`:28-29`), so a component
  added to the gallery is photographed without any change here.

## 5.4 Fixtures: who creates whom (`tests/e2e/fixtures.ts`)

| Fixture | Lines | What it creates | Signed in? |
|---|---|---|---|
| `test` (use this, not Playwright's) | `:13-24` | Gives every test its own visitor address (`198.18.x.x` in `x-forwarded-for`): "request limits are counted per address" | — |
| `uniqueEmail(label)` | `:26` | `<label>-<8 characters>@example.test` | — |
| `makeBrandOwner(orgName?)` | `:41-49` | An account with a profile, a brand organisation (`name_en` is `'Test Brand'`) and a membership `{brand_owner}`. Returns `{ id, email, name, orgId }` | No — `signIn(page, owner.email)` |
| `makeClipper(status = 'approved')` | `:51-55` | An account with a profile and a `clipper_profiles` row whose status is `'applied'` or `'approved'` | No |
| `agencyOwner(page)` | `:57-68` | The agency owner, granted "exactly as the person installing the system would" (`:84-87`), password set in the database, signed in on `page`, authenticator set up, standing on `/admin`. Returns `{ email, secret }` | Yes |
| `agencyMember(page, roles)` | `:70-82` | An account with a profile and a membership of the agency with those roles, signed in, second step set up, standing on `/admin` | Yes |
| `signIn(page, email, password = PASSWORD, prefix = '')`, `attemptSignIn` | `:89-101` | Fills and sends the sign-in form; `signIn` waits until the address is no longer `/login` | — |
| `freshCode`, `setUpAuthenticator`, `followEmailLink` | `:106-134` | The second step and emailed links | — |
| `watchConsole(page)` | `:136-144` | The list of console errors that `check` expects to be empty | — |
| `setSetting(key, value)` | `:146-150` | Changes a row of `public.settings` and returns the previous value | — |
| `ar`, `en` | `:152-165` | Every message file of a language, keyed by section | — |
| `alertOf(page)` | `:167-168` | `page.locator('main').getByRole('alert')` | — |
| `expect`, `PASSWORD`, `latestEmail`, `stackPool` | `:11` | Re-exported | — |

**No fixture creates**: a client organisation made by the agency, a brand member who is not the
owner (so no fixture exercises `request_campaign` or the other permissions), a suspended or
banned clipper, a campaign in any state, a published version of instructions, a content item, a
participant, or a funding record. The database tests have `createBrand`, `createClipper` and
`createCampaign(db, orgId)` (`supabase/tests/helpers.ts:65-86`), but those take a client of the
plain test database, not the stack the journeys use; `createCampaign` is one `insert` into
`public.campaigns` with a title and one platform (`:79-86`), which shows the smallest row the
table accepts. Whoever writes the first campaign journey adds the campaign fixtures; several
people adding them separately will collide in `fixtures.ts` (Appendix B).

## 5.5 What a journey may rely on

| It may rely on | Example |
|---|---|
| People from the fixtures: "people are created directly in the database unless the journey is about creating them" (DG:239-243) | `tests/e2e/site.spec.ts:228-229` |
| The interface's own texts, from `ar` and `en` | `page.getByRole('button', { name: ar.site.joinBrand.submit })` (`site.spec.ts:29`); `page.getByText(ar.fieldErrors.goal)` (`:30-32`); `row.getByText(ar.status.new, { exact: true })` (`:116`) |
| A sentence with a value in it, by its fixed part | `alertOf(page)` … `toContainText(ar.errors.RATE_LIMITED.split('{')[0]!.trim())` (`site.spec.ts:90`) |
| Roles and names | `page.getByRole('heading', { level: 1 })` (`site.spec.ts:112`); `page.getByRole('dialog')` (`:122-125`); `page.getByRole('link', { name: ar.panel.brand.sections.campaigns.nav })` (`:230`) |
| A form control by its `name` | `input[name=…]`, `textarea[name=…]`, `select[name=…]` (`site.spec.ts:9-17`); the submit button as `main form button[type="submit"]` (`fixtures.ts:94`) |
| One row among many, by something unique to this test | `page.getByRole('row').filter({ hasText: email })` (`site.spec.ts:114`) |
| The error the page shows | `alertOf(page)`, or `page.locator('main').getByRole('alert')` (`quality.spec.ts:106`) |
| What the database holds afterwards | `stackPool()` queries, including the audit log (`site.spec.ts:44-53`, `:132-133`) |
| A setting changed for the test and put back | `setSetting` inside `try … finally` (`site.spec.ts:80-98`) |
| A second person at the same time | `browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': '198.18.201.7' } })` then `agencyMember(reviewer, ['reviewer'])` (`site.spec.ts:136-143`) |
| The answer to someone who may not open a page | status `404` (`site.spec.ts:140-142`, `:237-239`) |
| That typed values survive an error, and that the field is marked | `toHaveValue(…)` and `aria-invalid` (`site.spec.ts:33-34`) |
| More time for a long journey | `test.setTimeout(180_000)` (`site.spec.ts:102`) |

| It may not rely on | Why |
|---|---|
| A sentence typed into the test | "a test never repeats a sentence that may be reworded" (DG:242-243; `fixtures.ts:163`) |
| An empty database, the number of rows in a list, "the first row", or data another test made | One worker and one shared database (DG:245; `playwright.config.ts:20-21`); no fixture empties a table between tests (inferred from `fixtures.ts`), so lists hold what earlier tests left |
| `getByRole('status')` or `getByRole('alert')` on the whole page | "Next.js keeps an announcer with the same roles" (DG:244-245); the toast regions also carry both roles outside `main` (`components/ui/toast.tsx:65`, `:68`) |
| A cell's text being in the page once | `DataTable` keeps the table and the card list in the page together (`components/ui/data-table.tsx:12-16`, `:36`). Find the row by role, then look inside it (`site.spec.ts:114-116`). At the default window a `tableFrom="desk"` table is shown as a table (inferred: the Desktop Chrome window is wider than 1200px) |
| The menu link being the only link with the section's name | `getByRole('link', { name: … })` is how the tests find a section (`site.spec.ts:230`, `:235`); a second link on the page whose name contains the same words would make it ambiguous (inferred) |
| How things behave under `next dev` | Journeys run on the build (`playwright.config.ts:35`); the development policy allows inline styles and the production one does not (`proxy.ts:22`, `:28`) |
| `NEXT_PUBLIC_APP_ENV` changing at run time | "fixed at build time" (DG:250-251); `/dev/components` and `/dev/admin-model` exist only when the build is not a production one (`app/[locale]/(dev)/layout.tsx:10`, `lib/env.ts:18`) |
| A second try | `retries: 0` (`playwright.config.ts:24`) |
| A browser context made by hand having its own address | Only the test's own context gets one (`fixtures.ts:20-23`); every hand-made context passes `x-forwarded-for` itself (`quality.spec.ts:109`, `screenshots.spec.ts:37`) |
| A server started with `-H 127.0.0.1` | "Arabic pages then redirect in a loop" (DG:249-250) |

## 5.6 Existing tests that name the campaign sections

Whoever builds these pages changes these lines; they are in files several people will touch
(Appendix B).

| Test | What it says today | What happens when campaigns are built |
|---|---|---|
| `tests/unit/panel-nav.test.ts:31` | `expect(plannedSection('admin', 'campaigns')).toBeTruthy();` | Fails as soon as `campaigns` gets `built: true`; it needs another unbuilt section |
| `tests/unit/panel-nav.test.ts:16-28` | Every section has `nav`; every unbuilt one has `what`; every module number has a name | Keeps passing; the `what` texts may stay |
| `tests/e2e/site.spec.ts:227-240` | Opens `/brand/campaigns` from the menu and expects the "not built" chip and `panel.brand.sections.campaigns.what` (`:230-235`) | The first half must move to a section that is still unbuilt. The three `404` checks (`:237-239`) stay true |
| `tests/e2e/screenshots.spec.ts:81` | `['brand-section-not-built', '/brand/campaigns']` | See 5.3 |
| `tests/e2e/quality.spec.ts:91`, `:128` | The lists already hold `/brand/campaigns` and `/admin/campaigns` | They start checking the real pages |

A throwaway spec for looking at a screen while building it can be named
`tests/e2e/zz-look-<anything>.spec.ts`: `.gitignore:16-17` ignores that pattern ("Throwaway specs
written while looking at a screen during development; never committed."). That line was an
uncommitted change of the working tree on the day this was written.

---

# Part 6 — Adding a shared component to `/dev/components`

The rule: "every component with all its states is on `/dev/components`. **Look there before
writing a component**, and add a new shared component to that gallery." (DG:174-176);
«قبل كتابة مكوّن جديد ابحث هناك» (`README.md:96`); «كل مكوّن يُبنى مرة واحدة في `components/ui/`
بحالاته كلها.» (DS:105).

The page is `app/[locale]/(dev)/dev/components/page.tsx`: "Every component of design system §4,
in all its states, in both languages." (`:28`).

Steps:

1. **Write the component in `components/ui/<name>.tsx`.** Start it with a comment that says
   what it is for and which rule of the design system it serves; every existing component does
   (for example `components/ui/clip-columns.tsx:15-20` names "design system §4.2, §4.3").
   Texts come in as props; the component holds none (DG:207). The words every screen shares
   may be read inside it from `common`, as `DemoChip` does (`components/ui/chips.tsx:5-8`).
2. **Choose its kind on purpose** (1.0): plain when it only renders; `'use client'` only when
   it keeps state or listens (the client ones today are `Tabs`, `ConfirmDialog`, `Disclosure`,
   `SubmitButton`, `ActionButton`, the toasts and `LanguageSwitch`); async server when it must
   read the request, like `ScopedRules`. An async server component cannot be imported by a
   client form (inferred from React's rule).
3. **Add a block to the gallery** that shows every state: usual, with an error, empty, long
   text, disabled, loading — whichever apply. A group is a `Card` with a title:

```tsx
// app/[locale]/(dev)/dev/components/page.tsx:112-126
<Card title={t('fields')}>
  <div className="grid gap-5 md:grid-cols-2">
    <Field name="g_text" label={t('fText')} hint={t('fTextHint')} />
    <Field name="g_error" type="email" label={t('fError')} defaultValue="name@" error={t('fErrorMsg')} />
    …
    <FileField name="g_file" label={t('fFile')} hint={t('fFileHint')} />
    …
  </div>
  <Check name="g_check" label={t('fCheck')} hint={t('fCheckHint')} />
</Card>
```

   The groups in order: buttons (`:74-93`), chips (`:95-103`), environment banner (`:105-110`),
   fields (`:112-126`), cards (`:128-134`), table (`:136-169`), tabs (`:171-189`), dialogs
   (`:191-200`), toasts and alerts (`:202-218`), empty state and skeletons (`:220-230`), clip
   columns (`:232-245`), budget bar and sourced number (`:247-257`), review rows (`:259-272`),
   icons (`:274-282`).
4. **Put its texts in `lib/i18n/messages/ar/gallery.json` and `en/gallery.json`**, same keys
   (the page reads `getTranslations('gallery')`, `:31`). No run of `npm run i18n:index` is
   needed for new keys in an existing file (4.3).
5. **A demonstration that needs a click handler goes into a small client wrapper** in
   `components/dev/`, because the gallery is a server page and cannot hand a function to a
   client component (the reason is inferred). The existing wrappers:
   `ToastButton` and `DemoConfirm` (`components/dev/demo-pieces.tsx:8-16`, `:18-56`: "A confirm
   dialog that changes nothing: confirming only says so"). `DemoReviewActions`
   (`components/dev/review-actions.tsx:10-68`) is a server component that composes
   `DemoConfirm` with fields: "Here they carry nothing out" (`:5-9`). Nothing in the gallery
   calls the server.
6. **Keep ids unique.** Every gallery field has a name that starts with `g_` (`:114-125`), so
   its automatic id `field-g_…` cannot meet another one on the page (the purpose is inferred;
   the id rule is `components/ui/field.tsx:69`). A demonstration repeated per row passes an
   explicit `id` (`:268` passes `id={handle}` to `DemoReviewActions`).
7. **Invented figures come from `lib/demo.ts`** and the screen says so: "Wherever they are
   shown, the screen carries the «بيانات تجريبية» chip (CLAUDE.md rule 10)" (`lib/demo.ts:1-6`).
   The gallery's stage carries it: `<Stage title={t('stageTitle')} titleAs="h2" eyebrow={<DemoChip />}>`
   (`:62`). Money in demo data is in halalas like everywhere else (`lib/demo.ts:5`).
8. **Do not add a second `h1` or a second `Stage`.** The gallery has its own `h1` (`:58`) and
   one stage (`:62-72`). Group titles are `h2` (the `Card` title, or a plain
   `<h2 className="t-h3">`, `:222`); anything with a title under them takes level 3
   (`<EmptyState level={3} …>`, `:223`).
9. **Icons need no gallery change**: the last card walks `iconNames` (`:274-282`), so a shape
   added to `components/ui/icon.tsx` appears by itself.
10. **Nothing to add to the tests**: `/dev/components` is already checked in both languages at
    three widths, with a dialog opened (`tests/e2e/quality.spec.ts:71-81`), and photographed
    (`tests/e2e/screenshots.spec.ts:28`). That check opens the *first* element in `main` with
    `aria-haspopup="dialog"` (`quality.spec.ts:76`); a new dialog placed above the existing ones
    becomes the one it opens (inferred).
11. **The page does not exist in production**: the layout of the `(dev)` group answers "not
    found" when the environment is production (`app/[locale]/(dev)/layout.tsx:5-12`).
12. **Add the component's name to the list of building blocks** in DG:180-184, so the next
    person finds it (inferred: that list names every shared block today).

Density is shown separately: `/dev/admin-model` is "the same system at a higher density — a
smaller stage, more tables. Every figure is invented and labelled so; no button carries
anything out." (`app/[locale]/(dev)/dev/admin-model/page.tsx:21-26`). A component meant for the
agency's tables is worth showing there too (inferred).

---

# Part 7 — The rules of DESIGN-SYSTEM.md that bind a dashboard screen

DS = `../docs/specs/DESIGN-SYSTEM.md` (179 lines). Quotes are verbatim; "§" is the section of
that document. The status of the document is in "How to read this file". Each rule is followed
by what already carries it in code, so that a screen built from the existing pieces obeys it
without extra work.

## 7.1 One stage per screen — §1 (principle 1), §4.2

| Rule | Where | In code |
|---|---|---|
| «لوح أزرق واحد في كل شاشة. يحمل أهم رقم فيها. لا لوحان في شاشة، ولا شاشة لوحة بلا لوح.» | §1, DS:8 | `Stage`: exactly one per screen (`components/ui/stage.tsx:3-5`); DG:177-179 |
| «خلفية `--blue-600`، زاوية 28–36، يحوي: تسمية، رقم `stat-xl`، فعل واحد أو اثنان، ورسماً أو بطاقة بيضاء. واحد في الشاشة» | §4.2, DS:126 | `eyebrow`, `num t-stat-xl`, `buttonClass('on-stage')`, `aside` (1.2) |
| «لا ظل داخل اللوح.» | §2.3, DS:81 | Nothing inside the stage takes `shadow-card` |

What the stage carries on the pages that exist: a count with its label and one button
(`app/[locale]/(panel)/admin/page.tsx:33-41`), a count inside its title
(`admin/requests/page.tsx:51-52`), a state as a chip with one sentence
(`clipper/application/page.tsx:48-62`), an identity (`account/page.tsx:24-28`). Tables and
forms are never inside it; they sit in cards below (inferred from every existing page). For a
campaign detail the budget bar has an on-stage form (`<BudgetBar tone="on-stage" …>`,
`app/[locale]/(dev)/dev/components/page.tsx:68`).

Open points about the stage (Appendix A): one or two actions; the radius; whether a stage
must be `compact` under a `PageHeader`; the two existing screens with no stage at all.

## 7.2 Blue is for action and meaning; calm around the number — §1 (principles 2 and 4), §2.1

| Rule | Where | In code |
|---|---|---|
| «الأزرق للفعل والمعنى، لا للزينة. إن لم يكن العنصر زراً أساسياً أو رقماً رئيسياً أو بياناً، فليس أزرق.» | §1, DS:9 | In the shared components blue is: the stage, the primary button and its pressed state, the chart's columns and the budget bar's parts, links, the open tab and the open menu item (`aria-[current=page]:bg-blue-100 … text-blue-700`, `components/panel/panel-shell.tsx:17`), the icon tile of an empty state, and the hover, focus and checked states of controls. **In the dashboard pages themselves a search finds only two blue classes: `text-blue-on` inside the stage and `text-blue-700` on the two links of `admin/requests/page.tsx`.** A page that needs another blue class is probably decorating |
| «الهدوء حول الرقم. أرضية فاتحة، بطاقات بيضاء، ظل خفيف. لا تدرجات ولا زخارف ولا صور مخزّنة.» | §1, DS:11 | `paper` background, `Card` on `surface`, the single `shadow-card`. A search of `app/` and `components/` finds no gradient class; `ClipThumb` is a neutral rectangle (DS:130 «لا تُعرض صورة المقطع الفعلية في الإصدار الأول») |
| «لا قيمة لون أو قياس مكتوبة مباشرة في مكوّن.» | §2, DS:16 | `npm run check:conventions` (8.2) |
| «لا وضع داكن في الإصدار الأول.» | §2.1, DS:47 | A search of `app/` and `components/` finds no `dark:` class; do not add one |
| All measured pairs «فوق 4.5:1» | §2.1, DS:45 | Use the token pairs as they are (2.2); do not put `text-muted` on a state background or `text-blue-on` outside the stage (inferred: those pairs were not measured) |

## 7.3 Every figure with its source; nothing shown as more than it is — §1 (principle 3), §4.2

| Rule | Where | In code |
|---|---|---|
| «كل رقم بمصدره. لا رقم مشاهدات أو مال بلا وسم يبيّن من أين جاء ومتى.» | §1, DS:10 | `SourcedNumber` for views; `SimulatedChip` for money |
| «الرقم + وسم «قراءة من المنصة» أو «إدخال يدوي» + وقت آخر قراءة» | §4.2, DS:129 | `SourcedNumber` (`components/ui/sourced-number.tsx:3-6`) |
| «وسم `wait` بنص «محاكاة» على كل مبلغ لم يتحرك فعلاً» | §4.2, DS:133 | `SimulatedChip` — as a card's `action` (`dev/admin-model/page.tsx:283`) or a `StatCard`'s `chip` (`:173`) |
| «شريط ثابت أعلى الصفحة في غير الإنتاج: «بيئة اختبار — بيانات تجريبية»» | §4.2, DS:132 | `EnvBanner`, placed by the root layout; a page adds nothing |

The same duty comes from outside DS: `../CLAUDE.md` §3 rule 10 «كل بيانات العرض التجريبية توسم
بوضوح «بيانات تجريبية».», rule 9 «لا تُعلن ميزة مكتملة قبل اختبارها فعلياً. التكاملات التجريبية لا
تُسمّى إنتاجية.», D7 (every payment during development is a labelled simulation) and D8 (no
sample data shown as if real). DG:196-199 puts it for screens: "A feature that is not built
says so — it is never drawn as if it worked."

For campaign screens: funding is simulated today (`funding_method` has `'simulated'`,
`supabase/migrations/20261222000100_foundation.sql:61`; D7), so every amount that is shown as
funded, paid or settled carries `SimulatedChip`. Whether a *planned* budget (a figure someone
typed, not money) also needs the chip is not said in any file I read; the admin model marks
its withdrawals (`dev/admin-model/page.tsx:173`, `:283`) and leaves the budget column of its
campaigns table unmarked (`:244-265`), under a page-wide `DemoChip`.

A clipper is never shown a budget amount or a fee: "A view or reader shown to clippers never
selects a budget amount or a fee column (BR-8.3)" (DG:105-106); the view for clippers gives
"the share of the budget still unspent — never the budget itself or the fee"
(`supabase/migrations/20261222001500_campaign_lifecycle.sql:875-886`, column
`budget_remaining_pct`).

## 7.4 Chips and tones — §2.1, §4.1, §6

| Rule | Where | In code |
|---|---|---|
| The five states and their meaning: `ok` «مقبول، نشطة، مدفوع» · `wait` «قيد المراجعة، بيانات تجريبية، محاكاة» · `no` «مرفوض، ملغاة، خطأ» · `info` «بحاجة لتعديل، مسودة» · `mute` «مسوّاة، مؤرشف» | §2.1, DS:37-43 | `StatusChip tone=…`; `Alert tone=…` uses the same pairs |
| «نص دائماً، لا لون وحده» | §4.1, DS:112 | `StatusChip` has no icon-only or dot-only form (`components/ui/status-chip.tsx:13`) |
| «الحالة لا تُنقل باللون وحده: نص أو أيقونة معه دائماً.» | §6, DS:157 | The budget bar writes its three figures as text under the drawing (`components/ui/budget-bar.tsx:5-6`) |
| «لا عرض ثابت لأي زر أو وسم» | §3, DS:101 | A chip does not wrap (`whitespace-nowrap`), so its text must be short in both languages |

What DS decides for the eight campaign states
(`supabase/migrations/20261222000100_foundation.sql:27`: draft, in_review, approved, active,
paused, completed, cancelled, settled): draft → `info`, in review → `wait`, active → `ok`,
cancelled → `no`, settled → `mute`. DS does not name a tone for approved, paused or completed.
The admin model uses `ok` for an active campaign and `wait` for a paused one
(`dev/admin-model/page.tsx:81-82`, `:111-112`). The gallery shows «نشطة» with `info` and
«مسودة» with `mute` (`dev/components/page.tsx:100-101`), which is not what DS:39 and DS:42 say
(Appendix A). The map from state to tone must be written once and shared (Part 9).

## 7.5 Buttons — §4.1, §4.2, §6

| Rule | Where | In code |
|---|---|---|
| «أساسي (أزرق)، ثانوي (أبيض بحد)، نصي، خطر» · «ارتفاع 44px على الأقل. حالات: عادي، مرور، ضغط، تركيز، معطّل، تحميل. زر أساسي واحد في كل منطقة» | §4.1, DS:111 | `buttonClass` variants; `min-h-11`; `Button loading`; `SubmitButton` |
| «هدف اللمس 44×44px على الأقل.» | §6, DS:156 | `min-h-11` on buttons and check rows; a square target is `size-11` (`dev/components/page.tsx:277`) |
| «فعل واحد أو اثنان» on the stage | §4.2, DS:126 | Code allows one white button (`components/ui/button.tsx:13`) — Appendix A |
| «مباشرة وبالفعل: «اطلب سحباً»، «سلّم مقطعاً»، «اقبل»، لا «إرسال» ولا «موافق».» | §7, DS:164 | The label is a verb that names the act; the confirm button of a dialog repeats it |

"One primary button per area" in practice: one `primary` in a page header, one in a form, one
in a dialog; everything else `secondary` or `text` (`PageHeader`: "at most one primary action
opposite it", `components/panel/panel-shell.tsx:129-132`).

## 7.6 Tables — §4.1, §2.1, §9

| Rule | Where | In code |
|---|---|---|
| «على الجوال يتحول كل صف إلى بطاقة، لا تمرير أفقي» | §4.1, DS:115 | `DataTable` (1.8). Nothing scrolls sideways at 360, 768 and 1440 (`tests/e2e/quality.spec.ts:18-22`); a search of `app/` and `components/` finds no `overflow-x-auto` wrapper, so a scrolling table would be the first |
| `--line-soft` «فواصل الجداول» | §2.1, DS:32 | Row dividers are `border-line-soft` |
| «الأرقام لاتينية بعرض ثابت (`tabular-nums`) ودائماً باتجاه LTR» | §2.2, DS:74 | `numeric: true` on the column and `num` on the figure |
| «بكثافة أعلى (جداول أكثر، لوح أصغر)» for the agency | §9, DS:178 | 7.14 |

## 7.7 Forms — §4.1, §2.3, §6, §7

| Rule | Where | In code |
|---|---|---|
| Kinds of field: «نص، رقم، مبلغ، رابط، قائمة، تاريخ، رفع ملف» | §4.1, DS:113 | `Field` (`type="text|number|url|date|…"`), `AmountField`, `SelectField`, `FileField`, `TextAreaField` |
| «تسمية فوق الحقل دائماً. رسالة الخطأ تحت الحقل وتقول كيف يُصلَح» | §4.1, DS:113 | The field frame (`components/ui/field.tsx:30-50`). A placeholder never stands in for the label (inferred from "always") |
| «رسائل الخطأ مرتبطة بحقولها ومعلَنة لقارئ الشاشة.» | §6, DS:159 | `aria-invalid` + `aria-describedby`; the form's own error is an `Alert tone="no"` (`role="alert"`) |
| «النماذج لا تُمسح عند الخطأ.» | §6, DS:160 | `key` + `defaultValue` from `failure.values` (3.7) |
| «الخطأ يقول ما حدث وما الحل: «الرابط مسلَّم من قبل. سلّم رابطاً آخر.»» | §7, DS:166 | Every sentence in `errors.json` and `fieldErrors.json` has both halves, e.g. «صلاحياتك لا تسمح بهذا الإجراء. اطلبه من مالك الحساب.» (`lib/i18n/messages/ar/errors.json:4`) |
| «`1px solid var(--line)` للحقول والأزرار الثانوية.» · radius 14 | §2.3, DS:82, DS:80 | `inputClass` (`components/ui/field.tsx:3-4`) |
| «كل وظيفة تعمل بلوحة المفاتيح، وترتيب التنقل يتبع ترتيب القراءة.» | §6, DS:155 | Native controls only; no positive `tabIndex` and no visual reordering (inferred from the rule) |
| «المبالغ: الرقم ثم «ر.س» بلا انكسار بينهما.» | §2.2, DS:75 | `AmountField` keeps the currency in a box beside the input; in text, wrap the pair in `whitespace-nowrap` (3.10) |

## 7.8 Empty, loading and error states — §4.1, §7

| Rule | Where | In code |
|---|---|---|
| Empty state: «جملة تشرح وزر للخطوة التالية» | §4.1, DS:119 | `EmptyState` (1.10); `DataTable empty=…`. DG:200-201: "Every screen has its empty state, its error state" |
| Loading: «بشكل المحتوى القادم، لا دوّار» | §4.1, DS:120 | `Skeleton*` (1.14). There is no spinner in the code; a busy button shows a dot and words (`components/ui/button.tsx:39-51`) |
| Toast: «نجاح، خطأ، معلومة» «يُقرأ لقارئ الشاشة» | §4.1, DS:118 | `useToast` (1.12) |
| Error wording | §7, DS:166 | 7.7 |

A page a person may not open, or a row they may not see, is "not found", never an error
screen (`lib/auth/guards.ts:11-12`; DG:161-167). There is no error boundary file in the
application (Part 9).

## 7.9 Dialogs — §4.1

«للأفعال التي لا تُعكس: يذكر الأثر بالأرقام، وزر التأكيد يسمّي الفعل («اصرف 1,240.50 ر.س»)»
(§4.1, DS:117), kinds «عادي، خطر». In code: `ConfirmDialog` with `tone="danger"`; `title` and
`children` "name the action and its figures", the confirm button "repeats the verb — never a
bare 'OK'" (`components/ui/confirm-dialog.tsx:7-10`). For a campaign: the dialog that cancels,
settles or removes says how much and whom it affects, in figures. The component's limits are
in 1.9 and 8.10.

## 7.10 Type, spacing, radius, shadow — §2.2, §2.3

| Rule | Where | In code |
|---|---|---|
| «أقل قياس نص 13px.» | §2.2, DS:73 | `text-label` is the smallest class |
| The scale `display, h1, h2, h3, stat-xl, stat, body, small, label` | §2.2, DS:63-71 | The `t-*` and `text-*` classes (2.1); four values differ from DS (Appendix A) |
| «وحدة 4px. المستخدم: 4، 8، 12، 16، 20، 24، 32، 48، 64، 96.» | §2.3, DS:79 | Tailwind's spacing steps `1 2 3 4 5 6 8 12 16 24` (inferred mapping); the habits of existing screens are in 2.6 |
| «10 (وسوم وحقول صغيرة) · 14 (أزرار وحقول) · 20 (بطاقات) · 28 إلى 36 (اللوح)» | §2.3, DS:80 | `rounded-chip`, `rounded-control`, `rounded-card`, `rounded-stage` |
| «واحد فقط للبطاقات» | §2.3, DS:81 | `shadow-card` |
| Cards: «زاوية 20، حشوة 20–24» | §4.1, DS:114 | `Card` pads `clamp(16px,3vw,24px)` (`components/ui/card.tsx:25`) |

## 7.11 Layout and widths — §2.4

| Rule | Where | In code |
|---|---|---|
| Below 768: «عمود واحد؛ القائمة الجانبية تصير شريطاً علوياً من عمودين» | DS:88 | `PanelFrame` + `Disclosure` (1.1) |
| 768–1199: «عمودان» | DS:89 | `md:grid-cols-2` |
| 1200 and up: «قائمة جانبية 240px + محتوى؛ أقصى عرض للمحتوى 1280px» | DS:90 | `desk:grid-cols-[240px_minmax(0,1fr)]`, `max-w-[1280px]` (`components/panel/panel-shell.tsx:51`) |
| «الهوامش الجانبية `clamp(16px, 4vw, 48px)`.» | DS:92 | `gutter`, applied by the shell |

## 7.12 Direction and the two languages — §1 (principle 5), §3

| Rule | Where | In code |
|---|---|---|
| «العربية أولاً. التصميم يُرسم RTL ثم يُعكس، لا العكس.» | §1, DS:12 | Arabic is the default language; DG:223 |
| «خصائص CSS المنطقية فقط … لا `left` ولا `right` في الشيفرة.» | §3, DS:96 | `ms- me- ps- pe- start- end- text-start text-end`; the check in 8.2 |
| «الأيقونات الاتجاهية (أسهم، رجوع) تنعكس. الأيقونات غير الاتجاهية (جرس، بحث) لا تنعكس.» | §3, DS:98 | `<Icon name="arrow" flip />`, `chevron` likewise (1.15) |
| «الرسوم البيانية الزمنية تتبع اتجاه القراءة: الأقدم على اليمين في العربية وعلى اليسار في الإنجليزية.» | §3, DS:99 | `ClipColumns` lays its columns out in reading order (inferred from its being a flex row; no file says it) |
| «أسماء الحسابات والروابط والمعرّفات دائماً LTR.» | §3, DS:100 | `dir="ltr"` or `<bdi dir="ltr">` (8.5). A campaign's code (`CM-0001`, `supabase/migrations/20261222000300_campaigns.sql:30-31`) is an identifier in this sense |
| «النص الإنجليزي أطول غالباً بنحو 20–30٪؛ لا عرض ثابت لأي زر أو وسم.» | §3, DS:101 | No width class on buttons and chips; both languages are checked at three widths (5.2) |

## 7.13 Charts — §4.3

- «الشكل الأساسي أعمدة المقاطع. الخطوط والدوائر لا تُستخدم إلا إن كان العمود لا يصلح.» (DS:137)
- «لون واحد للسلسلة مع إبراز واحد. لا ألوان متعددة للتزيين.» (DS:138)
- «كل رسم له عنوان يقول ما يُظهره، ووحدة مكتوبة، وجدول بديل لقارئ الشاشة.» (DS:139)
- «لا محور يبدأ من غير الصفر في الأعمدة.» (DS:140)

All four are built into `ClipColumns` (`components/ui/clip-columns.tsx:15-20`). A campaign
screen that wants a chart uses it; it does not draw another kind.

## 7.14 Density of the agency's screens, and what DS leaves open — §9, §8

| Text | Where | In code |
|---|---|---|
| «لوحة الإدارة تتبع النظام نفسه بكثافة أعلى (جداول أكثر، لوح أصغر)؛ نموذجها يُعرض عليك قبل بنائها.» | §9, DS:178 | `Stage compact` ("A lower stage, for dense screens such as the agency's", `components/ui/stage.tsx:21`); the model at `/dev/admin-model`: a compact stage with a chart beside it, a row of four `StatCard`s (`grid grid-cols-2 gap-4 desk:grid-cols-4`, `:169`), then tables in cards, then two cards side by side (`:282`) |
| «النسخة الإنجليزية لم تُرسم بعد؛ تُرسم مع أول شاشة في الوحدة ٣ وتُراجع معك.» | §9, DS:177 | No mock-up shows English; the checks in Part 5 are the only guard |
| «الأيقونات: مجموعة خطّية واحدة مفتوحة المصدر (المقترح Lucide) بسماكة 1.75px.» | §9, DS:179 | The code draws its own set and installs no package (`components/ui/icon.tsx:3-8`) — Appendix A |
| The logo is a temporary mark: «لا يُبنى على العلامة المؤقتة شيء لا يسهل تبديله.» | §8, DS:173 | Only the shells place `Logo`; a page never does |

"Higher density" does not mean smaller text: the smallest size stays 13px (DS:73) and targets
stay 44px (DS:156). It means the compact stage, more columns, `StatCard` rows, and
`BudgetBar compact` inside table rows (inferred from the model).

## 7.15 Motion — §5

| Where | Motion | Duration | In code |
|---|---|---|---|
| «ظهور الأعمدة» | «ارتفاع من الأسفل، مرة واحدة عند التحميل» | 600ms (DS:146) | `animate-rise` |
| «الأزرار والروابط» | «تغيّر اللون» | 120ms (DS:147) | `transition-colors duration-100` — Appendix A |
| «الحوار والقوائم» | «ظهور وانزلاق خفيف» | 180ms (DS:148) | `animate-enter` |

«لا حركة متكررة ولا تمرير متحرك. كل الحركة تتوقف عند `prefers-reduced-motion`.» (DS:150). So a
screen adds no animation of its own: no moving hover effects, no page transitions, no smooth
scrolling, nothing that loops (the pulse of a skeleton and of a busy button are the two
existing exceptions, 2.5). New motion would need a new token in `app/globals.css` and falls
under the reduced-motion rule there (`:94-103`).

## 7.16 Accessibility — §6 (all seven rules)

| Rule | Where | In code |
|---|---|---|
| «حلقة تركيز ظاهرة دائماً: `3px solid var(--focus)` بإزاحة 2px.» | DS:154 | The global `:focus-visible` rule (`app/globals.css:89-92`) |
| «كل وظيفة تعمل بلوحة المفاتيح، وترتيب التنقل يتبع ترتيب القراءة.» | DS:155 | Native `button`, `a`, `dialog`, form controls; `Tabs` handles the arrow keys |
| «هدف اللمس 44×44px على الأقل.» | DS:156 | `min-h-11`, `size-11` |
| «الحالة لا تُنقل باللون وحده: نص أو أيقونة معه دائماً.» | DS:157 | 7.4 |
| «رابط «تخطَّ إلى المحتوى» في كل صفحة.» | DS:158 | The root layout's link to `#main` (`app/[locale]/layout.tsx:46-51`); the shell owns `<main id="main">` |
| «رسائل الخطأ مرتبطة بحقولها ومعلَنة لقارئ الشاشة.» | DS:159 | 7.7 |
| «النماذج لا تُمسح عند الخطأ.» | DS:160 | 7.7 |

The machine check is `tests/e2e/quality.spec.ts` (5.2); it does not replace trying the screen
with the keyboard (DG:265-266: "the screens were tried in a browser at phone and desktop
widths").

## 7.17 Wording — §7

The six rules (DS:164-169) are quoted in 4.5. Two of them bind the layout as well as the
text: figures use a thousands separator and amounts two decimals (DS:168 — `formatCount`,
`formatAmount`), and dates read «22 ديسمبر 2026» with relative times for what is recent
(DS:169 — `formatDate` gives the date; nothing gives a relative time, Part 9).

## 7.18 Rules from outside DS that a screen must also obey

- Prices, fees and limits are settings, never constants in a screen: D6 «الأسعار والعمولات
  والحدود قابلة للإعداد؛ لا تُثبَّت أي قيمة وردت في الدراسات.» (`../CLAUDE.md` §2); the campaign
  table says the same: "Nothing here has a default value: every figure is entered per
  campaign (D6)" (`supabase/migrations/20261222000300_campaigns.sql:41`). A form shows no
  suggested price, fee or cap as if it were decided.
- Permissions are decided on the server: `../CLAUDE.md` §3 rule 11 «التحقق من الصلاحيات في
  الخادم دائماً، لا في الواجهة فقط.» Hiding a button is a courtesy (8.19).
- No competitor's screen, layout or wording is copied: `../CLAUDE.md` §3 rule 6; DG:224.

---

# Part 8 — Pitfalls already written down in the code

Each item names the comment or line it comes from. Read them as "this has already gone wrong
once".

## 8.1 No `style` attribute, and what else the security policy blocks

- "The Content Security Policy forbids `style` attributes, so such values are written in a
  style element that carries this response's nonce (proxy.ts)" (`components/ui/scoped-rules.tsx:13-18`).
  "Heights come from data, and the page's security policy allows no style attributes, so they
  are written as rules for this chart alone." (`components/ui/clip-columns.tsx:43-44`). The
  budget bar is an SVG "so the widths are attributes, not styles" (`components/ui/budget-bar.tsx:39`).
  DG:188-189; `README.md:98` «لا خاصية `style`».
- **It works under `next dev` and fails on the build**: in development the policy is
  `style-src 'self' 'unsafe-inline'`, in the build it is `style-src 'self' 'nonce-…'`
  (`proxy.ts:22`, `:28`). The journeys run on the build and fail on any console error (5.2).
- The ways out that exist: a Tailwind class; an arbitrary-value class such as
  `p-[clamp(16px,3vw,24px)]` (`components/ui/card.tsx:25`); an SVG attribute; `ScopedRules`
  for a number that comes from data.
- The same policy line by line (`proxy.ts:24-38`): scripts only with the nonce (`:26-27`) —
  no third-party script; `img-src 'self' data: blob:` (`:29`) — a picture served by another
  origin (the storage service, a platform) is not shown (the consequence is inferred; the one
  `<img>` in the code is a data address: "The image is an SVG data URL produced by the auth
  service, not a remote file", `components/auth/mfa-setup.tsx:39-41`); `font-src 'self'`
  (`:30`); `connect-src 'self'` (`:31-32`: "The browser talks to this server only; Supabase is
  called from the server") — a `fetch` from the browser to any other origin is blocked
  (inferred), which is what the planned direct upload runs into (Part 9);
  `form-action 'self'` (`:35`).
- `tests/e2e/quality.spec.ts:160-181` asserts the security headers, among them that the
  policy contains `connect-src 'self'` (`:168`).

## 8.2 Tokens only, and what `npm run check:conventions` rejects

`scripts/check-conventions.mjs` reads every `.ts`, `.tsx` and `.css` file under `app`,
`components` and `lib` (`:16`, `:43`) after removing comments (`:36-38`), and fails on:

| Finding | Message | Lines |
|---|---|---|
| A class that names a side: the pattern begins `ml` `mr` `pl` `pr` `left` `right` `border-l` `border-r` `rounded-l` `rounded-r` `rounded-tl` … | "physical direction class — use ms-/me-/ps-/pe-/start-/end-" | `:29-30`, `:48` |
| In CSS: `margin-left`, `padding-right`, `left:`, `text-align: left`, `float: right` … | "physical CSS property — use the logical one (inline-start/end)" | `:31-32`, `:49` |
| A colour literal anywhere but `app/globals.css`: `/#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch)\(/` | "colour literal — use a design token" | `:33`, `:50` |
| Any character from U+0600 to U+06FF in a `.ts` or `.tsx` file | "Arabic text in code — move it to lib/i18n/messages" | `:34`, `:51` |
| A key present in one language only; a stale `messages/index.ts` | — | `:74-84` |

Things that trip it without being a mistake of taste (inferred from the patterns):

- The colour pattern matches **any** `#` followed by three to eight characters that are all
  digits or letters `a`–`f`, wherever it stands: a fragment link `#add` or `#feed`, a written
  `#1024`, an id `#abc123`. `#main`, `#faq` and `#address` are safe, because they hold a letter
  outside `a`–`f`. Name anchors accordingly.
- The Arabic pattern also covers the Arabic comma «،», the Arabic question mark and
  Arabic-Indic digits. A separator between two translated words is written with `·` or `—`
  (`components/team/team-section.tsx:149`), and `lib/money.ts:36-37` writes the Arabic-Indic
  digits "as escapes so that this file holds no Arabic text".
- Tests are not scanned (`tests/` is not in the list), so fixtures may hold Arabic names.

The default Tailwind palette does not exist (`app/globals.css:6-7`): `bg-white`,
`text-gray-500`, `border-red-500` produce nothing and nothing warns about it (inferred). Only
`md:` and `desk:` are breakpoints (`app/globals.css:52-53`; DG:190-191).

## 8.3 `ScopedRules` takes numbers only and lives on the server

"Only numbers computed here may be put in a rule — never text that came from a person"
(`components/ui/scoped-rules.tsx:16-17`). It awaits the request's headers (`:19-21`), so it
and `ClipColumns` cannot be rendered inside a client component; build the chart in the server
page and pass it down as `children` or as a prop (inferred).

## 8.4 A hidden table needs a hidden wrapper

"A table ignores the 1px width of `sr-only`, so the wrapper carries it."
(`components/ui/clip-columns.tsx:90`): put `sr-only` on a `<div>` around the `<table>`, not
on the table. Otherwise the page gets wider at 360px and the sideways-scroll check fails
(the consequence is inferred).

## 8.5 Mixed directions: `num`, `<bdi>`, `dir="ltr"`

DG:192-195: "Numbers, amounts, dates, handles, links and emails are left-to-right inside
right-to-left text: class `num` for figures, `dir="ltr"` or `<bdi>` for the rest. Digits are
Latin in both languages." DS:74, DS:100.

| Content | Write it as | Source |
|---|---|---|
| A count, an amount, a percentage, a day number | `<span className="num …">` — the class sets the direction and isolates the figure (`app/globals.css:149-154`) | `app/[locale]/(panel)/admin/page.tsx:34` |
| A figure inside a translated sentence | `t.rich('…', { number: () => <bdi className="num">…</bdi> })` | `components/site/site-shell.tsx:77` |
| A name or free text typed by a person | `<bdi>…</bdi>`, so a Latin name inside Arabic (or the reverse) does not reorder its neighbours | `admin/requests/page.tsx:44`, `:77-78` |
| A handle | `<bdi dir="ltr">@{handle}</bdi>` | `dev/components/page.tsx:265`, `dev/admin-model/page.tsx:287-289` |
| An email shown as text | `<span dir="ltr" className="text-small text-start break-all text-muted">` | `components/team/team-section.tsx:94-96`, `:145-147` |
| A long link | `dir="ltr"` on the `<a>`, and `[overflow-wrap:anywhere]` on it or its container so it wraps at 360px | `admin/requests/page.tsx:44`, `:79`, `:109-117` |
| A phone number | `<bdi dir="ltr" className="num …">` | `admin/requests/page.tsx:82-86` |
| A secret or a code shown for copying | `<code dir="ltr" className="… break-all">` | `components/auth/mfa-setup.tsx:44-46` |
| An input that holds any of these | `dir="ltr"`: `Field` does it by itself for `email`, `password`, `url`, `number`, `tel`, `date` — "Addresses, links, numbers and dates read left to right in both languages." (`components/ui/field.tsx:70`); for a text field pass it by hand | `components/panel/application-form.tsx:89` |
| An amount with its currency | the pair inside `whitespace-nowrap`; the currency word from `common.currency` | `dev/components/page.tsx:162-164`; DS:75 |

`break-all` is for addresses; `[overflow-wrap:anywhere]` for links and free text that may
hold one. A campaign title, a client's name and an external link are all long-text risks at
360px: DG:200-201.

## 8.6 `role="status"` and `role="alert"`: who has them

- `Alert` is `role="alert"` for `no` and `role="status"` for every other tone: "Errors are
  announced at once; the rest politely" (`components/ui/alert.tsx:12-16`). An `Alert` used as
  a plain note ("no pending invitations", `components/team/team-section.tsx:162`) is therefore
  a live region.
- The toast regions always exist, outside `main`, with both roles
  (`components/ui/toast.tsx:64-70`); the skeleton cards are `role="status"` (1.14); a form's
  success block is `role="status"` (`components/site/inquiry-form.tsx:37`).
- "Next.js keeps an empty announcer with the same role" (`tests/e2e/fixtures.ts:167`).
- So in a test: `alertOf(page)` or `page.locator('main').getByRole(…)` (DG:244-245). In a
  screen: do not give `role="alert"` to something that is not an error, and do not render an
  error `Alert` that is empty (inferred).
- A success that replaces the form moves focus to the confirmation: `ref`, `tabIndex={-1}`,
  `role="status"` and `done.current?.focus()` in an effect
  (`components/site/inquiry-form.tsx:28-37`).

## 8.7 The space after a label

"The space matters: without it Arabic joins the label's last letter to the next word."
(`components/ui/field.tsx:32`). Any label followed by an inline element (an "optional" note,
a chip, a figure) needs a real space or a gap between them; the team list writes
`{' '}` before a link for the same reason (`components/team/team-section.tsx:80`).

## 8.8 The same `id` twice

- A field's id is `field-<name>` unless `id` is given (`components/ui/field.tsx:69`); a
  `Check`'s error id is `check-<name>-error` (`:218`); a group's ids start `group-<name>`
  (`:257`).
- `DataTable` renders every cell twice: "`view` says which of the two renderings is asking,
  for cells that need unique ids" (`components/ui/data-table.tsx:6`).
- A dialog repeated per row repeats its fields: `id={`note-${view}-${row.id}`}`
  (`admin/requests/page.tsx:169`); the review demo builds ids from the row
  (`components/dev/review-actions.tsx:16`, `:26`, `:51`).
- Two forms on one page with a field of the same name (a "create" form and an inline editor,
  a filter and a form) need explicit ids too (inferred). Labels and error links point at ids,
  so a duplicate breaks them silently.

## 8.9 An error sentence appears only for a listed field

`fieldError(name)` returns text only when the name is in `fieldNames`
(`components/auth/use-form-messages.ts:6-10`, `:32-33`); there is one sentence per field
whatever went wrong (1.17); and the server names a problem by the first part of its path, so
every row of a list shares one name (`lib/validation/auth.ts:52-59`). A field that is missing
from the list fails silently: the form shows no message at all when the only problems are in
unlisted fields (`:27-29`: the form's own sentence is dropped whenever the failure is
`VALIDATION_FAILED` and has fields).

## 8.10 `ConfirmDialog` closes whatever the server says

The form "awaits `action(form)`" and then closes (`components/ui/confirm-dialog.tsx:57-65`);
the action returns nothing, and the one existing action of this kind only logs a refusal
(`lib/site/actions.ts:161`). Six campaign commands refuse without a reason of at least three
characters — `internal.required_reason` raises `REASON_REQUIRED`
(`supabase/migrations/20261222001500_campaign_lifecycle.sql:74-83`), called inside
`cmd_campaign_return` (`:231`), `cmd_campaign_pause` (`:554`), `cmd_campaign_request_pause`
(`:589`), `cmd_campaign_cancel` (`:774`), `cmd_campaign_remove_participant` (`:982`) and
`cmd_clipper_suspend` (`supabase/migrations/20261222001600_clients_clippers_funding.sql:181`).
With the dialog as it is, such a refusal — or any other, such as `INVALID_STATE`, which those
three migrations raise in 22 places — closes the dialog and shows nothing.

What exists that is closest: the dialog's form has no `noValidate` (`confirm-dialog.tsx:57-76`),
so `required` and `minLength={3}` on a field inside it make the browser hold the form back
with its own message (inferred from the missing attribute; no existing dialog uses it). That
message is the browser's, not the project's wording, and spaces alone pass it but not the
database. A dialog that shows the server's answer does not exist (Part 9).

## 8.11 `Card` drops `lead` and `action` when it has no `title`

`components/ui/card.tsx:26-34`. A chip or a link meant for a card's corner needs the title.

## 8.12 The stage's title size follows `compact`; its children stretch

`titleAs` changes the element, `compact` changes the size (`components/ui/stage.tsx:34`).
Children are a flex column, so a button is wrapped in a `<div>` (1.2). The same wrapper is
used under a form for its submit button (`components/panel/application-form.tsx:125-127`).

## 8.13 Money

- "Every amount in the system is a whole number of halalas (1 SAR = 100 halalas) — in the
  database, in every request and in every response. Floating-point arithmetic is never used
  for money" (`lib/money.ts:1-6`).
- Show: `formatAmount(halalas)` → `"1,240.50"`, Latin digits in both languages (`:20-28`);
  it throws on anything that is not a whole number (`:10-14`, `:22`). The currency word is
  `common.currency`. `formatCount` for counts (`:30-34`).
- Read: `AmountField` sends text; the server calls `parseAmountToHalalas`, which accepts
  `1,240.5`, `1240` and the same in Arabic-Indic digits, and "never rounds, because silently
  changing a typed amount is worse than rejecting it" (`:49-62`). It returns `null` for a
  third decimal, a negative or an empty text; the action turns that into a field error.
  DG:158-160: "never `parseFloat`".
- To fill an `AmountField` with a saved value, give it `formatAmount(saved)` as
  `defaultValue`; the parser accepts its own output, separators included (inferred from
  `:41-47`, `:56`).
- No real form has done any of this yet: `AmountField` is used only in the gallery and
  `parseAmountToHalalas` only in its unit test (1.7).
- Not money: the campaign's percentages (`review_reserve_pct`, `close_submissions_pct`,
  `numeric(5,2)`) and its whole numbers of days and views
  (`supabase/migrations/20261222000300_campaigns.sql:45`, `:52-55`). Nothing formats or parses
  a percentage (Part 9).

## 8.14 Chips do not wrap; English is longer

`whitespace-nowrap` on `StatusChip` (`components/ui/status-chip.tsx:17`) and DS:101. A long
state name pushes a 360px row wide; rows that hold chips are `flex flex-wrap`
(`app/[locale]/(panel)/admin/page.tsx:24`).

## 8.15 The line between server and client

- Async server components (`PanelShell`, `DemoChip`, `SimulatedChip`, `ClipColumns`,
  `ScopedRules`, `PlannedSection`, `EnvBanner`) cannot be imported into a `'use client'` file;
  hand their output in as `children` or as a prop, as the dialog takes its fields
  (`admin/requests/page.tsx:159-170`) (the rule is React's; inferred).
- Functions do not cross from a server page into a client component. That is why
  `DataTable` (plain) can take `columns` in a server page, and why a click handler needs a
  client wrapper (Part 6, step 5). A server action is the exception: a server page passes
  `updateInquiryAction` straight to the client `ConfirmDialog` (`admin/requests/page.tsx:165`).
- A client form can read any message namespace with `useTranslations` (4.1).

## 8.16 `Button` is not a submit button; `SubmitButton` must be inside its form

`type` defaults to `'button'` (`components/ui/button.tsx:30`). `SubmitButton` reads the
state of the form around it (`components/ui/submit-button.tsx:26`). Forms carry `noValidate`
so the server's sentences are the ones shown (3.7).

## 8.17 Links and redirects keep the language

"Always import navigation helpers from here." (`lib/i18n/navigation.ts:4-5`). `Link`,
`redirect`, `usePathname` and `useRouter` from `@/lib/i18n/navigation` take addresses without
the language (`/admin/requests`) and add `/en` when needed; `next/link` would not (inferred).
An action that ends by going elsewhere uses the helper `go(path, locale)`
(`lib/auth/actions.ts:52-54`, `:325`).

## 8.18 What the shell already owns

`<main id="main">`, the gutter, the gap between blocks, the navigation, the language switch,
sign-out, the environment banner, the toast regions and the skip link
(`components/panel/panel-shell.tsx:47-127`; `app/[locale]/layout.tsx:46-54`). A page adds none
of them and sets no `export const dynamic` (`app/[locale]/layout.tsx:20-22`). The
"not found" page has its own `main` (`app/[locale]/not-found.tsx:7`).

## 8.19 Guards show; they do not protect

- "They decide what a person is shown; they are not what keeps data safe — Row Level Security
  in the database does that, whatever these functions do. Rule: someone who may not open a
  page gets 'not found', the same answer as for a page that does not exist"
  (`lib/auth/guards.ts:7-13`).
- `requireClipper` checks only that a clipper profile exists (`:53-57`). A clipper who is
  `applied`, `suspended` or `banned` passes it. The database view for clippers returns open
  campaigns only to an approved clipper (`authz.clipper_approved()`,
  `supabase/migrations/20261222001500_campaign_lifecycle.sql:893-897`), so such a person would
  see an empty list unless the page says why (inferred); the pattern for saying it is the
  early return in 3.3.
- `requireBrand` returns the first membership (`:48`). A person who belongs to two client
  organisations cannot choose (Part 9).
- `requireAgency` needs a completed second step (`aal2`, `:39`), and "the owner always
  passes" (`:36`).
- The role list in the menu and the one given to the guard are two lists kept in step by
  hand: "The page guards decide again on their own." (`lib/panel/nav.ts:69`).
- What a page hides, a direct request can still try; the commands refuse on their own
  (DG:164-167; `../CLAUDE.md` §3 rule 11).

## 8.20 Two private copies of the action helpers

`fail`, `typed`, `parse` exist twice (`lib/site/actions.ts:20-43`, `lib/auth/actions.ts:27-50`)
and differ: the account copy of `typed` drops every key whose name contains `password`, `code`
or `token` (`lib/auth/actions.ts:35`) — a campaign field named `code` would not be kept after
an error; the site copy joins repeated keys with commas, and skips files and React's own
`$…` fields (`lib/site/actions.ts:25-32`). A third copy for campaigns would be the natural
mistake (Appendix B).

## 8.21 A cell's alignment must match the table's breakpoint

Cards end-align values and the table start-aligns them (1.8). The class that flips it uses
the same prefix as `tableFrom`: `desk:justify-start` with `tableFrom="desk"`
(`admin/requests/page.tsx:128`, `:140`), `md:justify-start` with the default
(`dev/admin-model/page.tsx:216`).

## 8.22 Dates

- "Times are stored in UTC and shown in Riyadh time (`lib/format.ts`)" (DG:170).
  `formatDate(value, locale)` gives a date only, Gregorian, Latin digits (`lib/format.ts:3-9`);
  there is no helper for a time of day, a range or a relative time.
- Sending a date to the database: "PostgreSQL accepts words such as `'tomorrow'` as
  timestamps. Validate that a date arrives as ISO 8601 with a zone." (DG:99-100). A native
  date input sends `YYYY-MM-DD` with no zone (inferred), so the action has to turn the chosen
  day into a moment; `../PROGRESS.md:121` records, as a provisional decision not yet built,
  that "the screens are planned to treat a chosen day as a day in Riyadh time".
- "Rows created in one transaction share `now()`. Where order matters (events, timelines)
  insert `clock_timestamp()` explicitly." (DG:97-98) — keep it in mind when a test seeds a
  campaign's history.

## 8.23 Plurals and dynamic keys

- An Arabic plural needs every form: `=0`, `one`, `two`, `few`, `many`, `other`
  (`lib/i18n/messages/ar/requests.json:4`).
- A key built at run time is cast and is no longer checked by the compiler (4.2). A missing
  key is then a broken screen, not a compile error (`global.d.ts:4-11` says what the compiler
  normally gives).

## 8.24 A section must not look finished before it is

"`built: true` means the section has its own page today. Every other section opens an empty
state that names the module which delivers it — so a section is never missing from the menu,
and never looks finished before it is (CLAUDE.md rule 9)." (`lib/panel/nav.ts:4-10`). A
campaign screen that links to something later modules deliver (clips, reports, invoices)
links to the planned section or says so; it does not draw a dead button (DG:198-199).

## 8.25 The test run

One worker and one shared database; no server on `-H 127.0.0.1`; `NEXT_PUBLIC_APP_ENV` fixed
at build time (DG:244-251; Part 5).

## 8.26 This Next.js is not the one you remember

"This version has breaking changes — APIs, conventions, and file structure may all differ from
your training data. Read the relevant guide in `node_modules/next/dist/docs/` … before writing
any code." (`AGENTS.md:3-5`). Two visible cases: `params` and `searchParams` are promises
(`lib/auth/page.ts:7-10`), and the request hook is `proxy.ts` ("Runs before every page
request", `proxy.ts:7-16`).

---

# Part 9 — Missing pieces

What campaign screens will need and nothing provides yet. "Needed" is taken from three places
only: the screens listed as pending (`../PROGRESS.md:77-81`), the route list of
`../docs/phase-1/04-SITEMAP.md` (a proposal — its `:3`), and the columns, commands and readers
of the Module 4 migrations. "Not in the code" rests on a search of `app/`, `components/` and
`lib/` on the day of writing. Nothing here is a decision; where a choice is still open, the
item says so.

Short names in this part:

| Name | File |
|---|---|
| **M-base** | `supabase/migrations/20261222000100_foundation.sql` |
| **M-camp** | `supabase/migrations/20261222000300_campaigns.sql` |
| **M-content** | `supabase/migrations/20261222001400_campaign_content.sql` |
| **M-life** | `supabase/migrations/20261222001500_campaign_lifecycle.sql` |
| **M-fund** | `supabase/migrations/20261222001600_clients_clippers_funding.sql` |

## 9.0 The list at a glance

| # | Missing | Closest thing that exists |
|---|---|---|
| 9.1 | File uploader with progress, and the server half of the upload | `FileField` |
| 9.2 | Opening a stored file | nothing; one route handler exists |
| 9.3 | Content row: file or link, visibility switch, who added it | `DataTable` + `ActionButton`, `ReviewRow` |
| 9.4 | Definition list for terms and figures | three hand-written `dl`s, `StatCard` |
| 9.5 | Long text shown with its line breaks; content in two languages | the `detail()` helper, `max-w-[75ch]` |
| 9.6 | Versioned terms and their acceptance | `Alert`, `Check` |
| 9.7 | Timeline | the audit list of the admin model |
| 9.8 | Campaign status: texts and one tone map | `statusTone`, `tones`, `status.json` |
| 9.9 | Single-value progress bar | `BudgetBar` |
| 9.10 | Campaign card; platform marks | `Card`, `ReviewRow`, the admin model's table |
| 9.11 | Amount and currency as one piece | a pattern in the gallery |
| 9.12 | Dates: day to moment and back, time of day, range, relative time | `Field type="date"`, `formatDate` |
| 9.13 | Percentage and whole-number fields; a real amount form | `AmountField`, `Field type="number"` |
| 9.14 | One-of-a-few choice with dependent fields | `Check type="radio"`, `ChoiceGroup`, `SelectField` |
| 9.15 | A long form in steps; drafts | `fieldset` + `legend`, `Tabs`, `MfaSetup` |
| 9.16 | Field names and sentences for campaign fields | `fieldNames`, `fieldErrors.json` |
| 9.17 | Shared helpers for server actions | two private copies |
| 9.18 | Campaign refusal codes; `ActionFailure.detail`; showing what is missing | `errors.json`, `Alert` |
| 9.19 | A confirmation with a typed reason that can show the server's answer | `ConfirmDialog`, `ActionButton` |
| 9.20 | A success message after an action that changes the page | `?saved=1` + `Alert`, `useToast` |
| 9.21 | An idempotency key in a form | nothing |
| 9.22 | Filters, search, sorting, pages; tabs kept in the address | `pageStart().query`, `Tabs` |
| 9.23 | Sub-pages of one campaign; a way back | `Tabs`, `PageHeader eyebrow`, `textLinkClass` |
| 9.24 | Loading and error screens for a whole page | skeletons, `not-found.tsx` |
| 9.25 | Copy to clipboard | a read-only input that selects itself |
| 9.26 | Icons | 34 drawn shapes |
| 9.27 | A second button on the stage; the bell | the `on-stage` variant |
| 9.28 | A guard for an approved clipper; a choice of organisation; client permissions on a page | `requireClipper`, `requireBrand`, the context |
| 9.29 | "On behalf of the client": client picker, who-acted label | `SelectField`, the `…_side` columns |
| 9.30 | Fixtures for campaign journeys | `tests/e2e/fixtures.ts`, `createCampaign` |
| 9.31 | Drawings of campaign screens; English | six artboards, the gallery, `/dev/admin-model` |

## 9.1 File uploader, and the server half of the upload

- **Needed for:** a campaign's content — `campaign_assets` (M-camp:120-128), kinds
  `raw | brief | brand | other` (M-base:31). The planned flow, `../PROGRESS.md:71`:
  "`cmd_campaign_prepare_upload` → the server creates a signed upload URL with the user's own
  session → the browser sends the file straight to storage → the server reads the first bytes,
  recognises the real type, and calls `cmd_file_attest` → `cmd_campaign_add_asset`". DG:144-147
  names this as the one case in which the browser talks to storage.
- **In the database:** `cmd_campaign_prepare_upload(p_campaign, p_mime, p_size)`
  (M-content:204), `cmd_campaign_add_asset` (`:258`); server-only `cmd_file_attest` (`:231`)
  and `cmd_file_release` (`:385`) (`../PROGRESS.md:39`).
- **Closest:** `FileField` (`components/ui/field.tsx:182-209`) — "The browser's own control is
  kept … inside a dashed frame that says what is accepted." It chooses a file and shows label,
  hint and error. It has no progress, no list of what was sent and no removal; inside an
  ordinary form it would post the file to this server, not to storage (inferred).
- **Not in the code:** the client piece (ask for an address → send → show progress and
  failure → ask the server to attest); `attestUpload` and `discardUpload` in
  `lib/supabase/system.ts` (`../PROGRESS.md:72`); the rate-limit bucket `file_upload` and the
  type-recognition helper (`:75`); any call to storage (no `storage.from`,
  `createSignedUploadUrl` or `createSignedUrl`).
- **Blocked by the policy today:** `connect-src 'self'` (`proxy.ts:31-32`).
  `../PROGRESS.md:73` lists the change, `:115` records the whole flow as a provisional
  decision that waits for the owner, and `tests/e2e/quality.spec.ts:168` asserts today's value
  and changes with it.
- **Watch:** progress drawn from a number cannot use `style` (8.1): an SVG attribute as in
  `BudgetBar`, a native `<progress>` (none in the code yet), or words alone. Accepted types
  are "MP4, QuickTime, JPEG, PNG, WebP, PDF" and "Size limits are a setting
  (`upload_limits_mb`), not constants" (`../PROGRESS.md:35`), so the hint under the field
  reads the setting. "Uploaded files are **not scanned for malware**" (`../PROGRESS.md:108`):
  no text may suggest that a file was checked. The four upload refusals have no sentences
  (9.18).

## 9.2 Opening a stored file

- **Needed for:** `campaign_content` returns `file_id`, `mime` and `size_bytes`, not an
  address (M-content:395-415).
- **Not in the code:** "Download route (for example `app/api/files/[id]/route.ts`) that issues
  a short-lived signed link after Row Level Security has let the person see the file"
  (`../PROGRESS.md:74`). The only route handler is `app/api/session/expired/route.ts`.
- **Watch:** `img-src 'self' data: blob:` (`proxy.ts:29`): a picture served by the storage
  origin would not load inside a page (inferred), so a file is opened through a link, not
  previewed; DS:130 keeps real clip pictures out of the first version anyway. The one external
  link in the code is written with `rel="noopener noreferrer nofollow" target="_blank"
  dir="ltr"` (`app/[locale]/(panel)/admin/requests/page.tsx:109-117`). Nothing words a size in
  bytes or a file type: `lib/format.ts` holds dates only.

## 9.3 Content row: file or link, visibility, who added it

- **Needed for:** `campaign_content(p_campaign)` returns `id, kind, title, url, file_id, mime,
  size_bytes, visible_to_clippers, created_at, added_by_name, added_by_side`
  (M-content:395-415); `cmd_campaign_add_link` (`:298`), `cmd_campaign_remove_asset` (`:329`),
  `cmd_campaign_set_asset_visibility` (`:360`). What the switch means: "Clippers see content
  only when it is marked visible **and** they are an approved, joined participant of a running
  campaign" (`../PROGRESS.md:38`).
- **Closest:** a `DataTable` with an actions column (3.10); `ActionButton` with `confirm` for
  removal (3.8); `ReviewRow` for the shape "mark, title, details, actions" (1.13); `ClipThumb`
  or `Icon name="file"` / `"link"` for the mark.
- **Not in the code:** texts for the four kinds and for the sides `agency` and `brand`; a
  two-state switch (no `role="switch"`). The choices today are a `Check` inside a form or an
  `ActionButton` whose label names the change. `Tabs variant="toggle"` only changes what is
  shown; it submits nothing (`components/ui/tabs.tsx:11-13`, `:31`).
- **Open:** content as an external link is a provisional decision (`../PROGRESS.md:114`).

## 9.4 Definition list for terms and figures

- **Needed for:** the terms of a campaign (M-camp:42-60): pricing model; in halalas
  `rate_per_1000`, `fixed_reward`, `clip_cap`, `clipper_cap`, `rewards_budget`, `fee_amount`,
  and `requested_budget`; a count `min_views`; two percentages; two periods in days;
  `client_can_review`; start and end.
- **Closest:** (a) `detail(label, value)` in `admin/requests/page.tsx:41-46` — label and value
  on one wrapping line, strings inside `<bdi>`, `[overflow-wrap:anywhere]`; (b) the card form
  of `DataTable`, `dl.text-small grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-2` with
  `dt.text-label font-semibold text-muted` (`components/ui/data-table.tsx:78-82`); (c) a row of
  `StatCard`s for the three or four figures that matter most
  (`app/[locale]/(dev)/dev/admin-model/page.tsx:169-174`).
- **Not in the code:** one shared component, so that eleven screens do not write it eleven
  ways; texts for the pricing models `cpm | fixed | hybrid` (M-base:30) and for
  `completion_reason` `ended | budget_exhausted | manual` (M-camp:63).
- **Watch:** a clipper's list never holds a budget amount or the fee (7.3). "Nothing here has
  a default value: every figure is entered per campaign (D6)" (M-camp:41): a figure that is
  not set is shown as not set, never as zero (inferred). `fee_model` and `audience_rule` are
  `jsonb` (M-camp:51, `:57`); I read no description of their shape, so no pattern is proposed
  for them here.

## 9.5 Long text read-only; content in two languages

- **Needed for:** `objective`, `audience_note` (M-camp:34-35) and the texts of a terms
  version: `body_ar`, `body_en`, `requirements`, `terms` (M-camp:100-118).
- **Closest:** `<bdi>` with `[overflow-wrap:anywhere]` (`admin/requests/page.tsx:44`); a
  reading width of `max-w-[75ch]` (`components/site/legal-page.tsx:25`) or `max-w-[65ch]`
  (`components/panel/panel-shell.tsx:154`).
- **Not in the code:** anything that keeps typed line breaks — no `whitespace-pre…` class is
  used, so a text typed on several lines in a `TextAreaField` would be shown as one paragraph
  (inferred). No rich-text or Markdown package is installed (`package.json:30-40`).
- **Open:** a campaign has `title_ar` (required) and `title_en` (optional) (M-camp:32-33),
  `body_ar` and `body_en`. Which one each language shows, and what is shown when one is
  empty, is not said in any file I read. A text shown in the page's other language needs its
  own `lang` and `dir` (inferred from DS:97; today `lang` is set on `<html>`,
  `app/[locale]/layout.tsx:44`, on the language switch and on two `<option>`s,
  `components/auth/profile-form.tsx:45-48`).

## 9.6 Versioned terms and their acceptance

- **Needed for:** terms are versioned and never edited (M-camp:100-118: `change_note`,
  `published_at`); a participant records `accepted_terms_version` (M-camp:131-139), and the
  view for clippers returns it beside the campaign (M-life:874-897); `cmd_campaign_set_terms`
  (M-life:286), `cmd_campaign_publish_terms` (`:391`), `cmd_campaign_join` (`:901`); refusals
  `TERMS_OUTDATED`, `TERMS_FROZEN`, `TERMS_INCOMPLETE`.
- **Closest:** `Alert tone="info"` for "the terms changed since you accepted"; a `Check` with
  its error for the acceptance (`components/panel/application-form.tsx:119-123`). `terms` is
  already in `fieldNames`, but its sentence is about the site's terms — «وافق على الشروط وسياسة
  الخصوصية لتكمل.» (`lib/i18n/messages/ar/fieldErrors.json:23`) — so a campaign's acceptance
  box needs a name of its own (9.16).
- **Not in the code:** a version label and history; the pattern "accept the new version to go
  on".

## 9.7 Timeline

- **Needed for:** `campaign_timeline(p_campaign)` → `at, from_status, to_status, reason,
  actor_name, actor_side`, the side being `system | agency | brand` (M-life:1000-1016), over
  the append-only `campaign_state_events` (M-camp:142-151).
- **Closest:** the audit list of the admin model (`dev/admin-model/page.tsx:300-309`):
  `ul.flex flex-col`; each row `flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1
  border-b border-line-soft py-3 last:border-0`, the sentence in `text-body`, the time in
  `text-label text-muted`. Also the team list, `ul.flex flex-col divide-y divide-line-soft`
  (`components/team/team-section.tsx:86`).
- **Not in the code:** the component; sentences for "from → to", for the three sides and for
  a reason; a time of day (9.12). An arrow between two states is a directional icon:
  `<Icon name="arrow" flip />` (DS:98).
- **Watch:** the order of events written in one transaction (8.22).

## 9.8 Campaign status: texts and one tone map

- **Closest:** a map per page — `statusTone` (`admin/requests/page.tsx:18`), `tones`
  (`app/[locale]/(panel)/clipper/page.tsx:11`); `status.json` has 13 keys, among them `draft`,
  `review`, `approved`, `active`, `paused`, `settled`
  (`lib/i18n/messages/ar/status.json:2-14`).
- **Not in the code:** keys named as the database names them — the value is `in_review`
  (M-base:27) and the key is `review`, so `ts(row.status)` breaks on it (8.23); `completed`
  and `cancelled` have no text. No texts for participant states `joined | left | removed`
  (M-base:32), funding states (M-base:62) or funding methods (M-base:61). One map from the
  eight states to tones, shared by the three panels; DS fixes five of the eight (7.4).
- **Watch (inferred, from Arabic grammar):** «حملة» is feminine. `active` «نشطة», `draft`
  «مسودة», `paused` «متوقفة مؤقتاً» and `settled` «مسوّاة مالياً» agree with it; `approved`
  «معتمد», `closed` «مغلق» and `new` «جديد» are masculine. A shared status word does not fit
  every noun, so a campaign may need its own set.

## 9.9 Single-value progress bar

- **Needed for:** `budget_remaining_pct`, a whole number from 0 to 100 and the only thing a
  clipper learns about the budget (M-life:875-886).
- **Closest:** `BudgetBar` — but it takes three amounts in halalas
  (`components/ui/budget-bar.tsx:8-25`), which a clipper's page does not have and must not be
  given.
- **Named in the design:** `--blue-300` «المحجوز، الأعمدة الثانوية، مسار شريط التقدم» (DS:24);
  the clipper mock-up draws a thin bar under «المتبقي من الميزانية 27%»
  (`../design/direction-01/artboards/Clipper.dc.html:54-55`).
- **Not in the code:** the component. Its width is data: an SVG attribute or `ScopedRules`
  (8.1). The figure is written beside it (DS:157).

## 9.10 Campaign card; platform marks

- **Needed for:** `/clipper/campaigns` «الحملات المفتوحة (تصفية: منصة، فئة، مكافأة)»
  (`../docs/phase-1/04-SITEMAP.md:43`); the client's list «الحملات (حالية / سابقة)» (`:25`).
- **Closest:** for a table, the admin model's campaigns table is the nearest thing to a
  finished pattern — name over client, spent "of" budget over a compact bar, views, status
  (`dev/admin-model/page.tsx:226-279`). For cards: `Card` (title, lead, action), `ReviewRow`,
  and what `DataTable` shows below its breakpoint.
- **Not in the code:** a campaign card; a platform mark — the five names exist
  (`platforms.json`) and are joined with `Intl.ListFormat` (`admin/requests/page.tsx:37`,
  `:104`), but none of the 34 icons is a platform, and whether the platforms' own logos may be
  drawn is settled in no file I read.

## 9.11 Amount and currency as one piece

- **Closest:** the pattern at `app/[locale]/(dev)/dev/components/page.tsx:162-164`:

  ```tsx
  <span className="whitespace-nowrap">
    <span className="num font-bold">{formatAmount(row.reward)}</span> <span className="text-muted">{tc('currency')}</span>
  </span>
  ```

- **Not in the code:** a component that writes the pair, and takes a `SimulatedChip` when the
  money has not moved, so that DS:75 and DS:133 do not depend on each author's memory. No
  wording for a rate "per 1,000 views".

## 9.12 Dates

- **Needed for:** `starts_at`, `ends_at` (`timestamptz`, M-camp:59-60, with
  `ends_at > starts_at`, `:73`); `published_at`; the `at` of events.
- **Closest:** `Field type="date"` — in the gallery only (`dev/components/page.tsx:120`),
  never yet in a form; `Field` makes it left-to-right (`components/ui/field.tsx:70`).
  `formatDate` gives a date without a time (`lib/format.ts:3-9`).
- **Not in the code:** turning a chosen day into a moment and back, in Riyadh time
  (`../PROGRESS.md:121`: "Not built yet"); checking that what is sent is ISO 8601 with a zone
  (DG:99-100); a start–end pair with "end after start"; a formatter for a date with its time,
  and for a range; relative time — DS:169 asks for «قبل ساعتين» and `SourcedNumber` wants
  `readAt` "already worded" (`components/ui/sourced-number.tsx:20-21`), while a search for
  `dateStyle`, `timeStyle` and `RelativeTimeFormat` finds only `lib/format.ts:6`.
- **Open:** whether "ends on the 30th" means the first or the last moment of that day is
  written in no file I read. The calendar that a native date field opens is the browser's own
  (inferred).

## 9.13 Percentage and whole-number fields; a real amount form

- **Needed for:** `review_reserve_pct`, `close_submissions_pct` (`numeric(5,2)`, between 0
  and 100, M-camp:52-53); `min_views` (≥ 0, `:45`), `earning_window_days` (> 0, `:54`),
  `hold_days` (≥ 0, `:55`); the amounts of 9.4 (each > 0 when set; `fee_amount` ≥ 0, `:50`).
- **Closest:** `AmountField` with `parseAmountToHalalas`; `Field type="number"`.
- **Not in the code:** a form that actually reads an amount (8.13); a percentage field and
  its parser; a parser for whole numbers that accepts Arabic-Indic digits as the amount
  parser does — `normaliseDigits` is private to `lib/money.ts:41`; a unit beside the input
  ("%", days, views) such as `AmountField` has for the currency.
- **Watch:** D6 — no default and no suggested figure in any of these fields (7.18).

## 9.14 One-of-a-few choice with dependent fields

- **Needed for:** `pricing_model` decides which of `rate_per_1000` and `fixed_reward` are
  required (M-camp:83-87: `cpm` → rate, `fixed` → fixed reward, `hybrid` → both).
- **Closest:** `Check type="radio"` inside a `fieldset` (`components/team/invite-form.tsx:70-84`,
  `components/team/member-editor.tsx:58`); `ChoiceGroup` (`components/ui/field.tsx:243-274`);
  `SelectField`. Several-of-many exists the same way (`Check name="permissions"`,
  `invite-form.tsx:86-91`).
- **Not in the code:** a form that shows or hides fields according to a choice (inferred from
  the existing forms, none of which does). It needs client state, and a field that is hidden
  cannot show its error (8.9).

## 9.15 A long form in steps; drafts

- **Needed for:** `/brand/campaigns/new` «طلب حملة جديدة (متعدد الخطوات)»
  (`../docs/phase-1/04-SITEMAP.md:26`).
- **Closest:** sections as `fieldset` + `legend.t-h3` in one form
  (`components/panel/application-form.tsx:55-123`) — the longest form today, and it is one
  page; the two-step `MfaSetup`, which keeps its step in component state
  (`components/auth/mfa-setup.tsx:13-58`); the numbered badge of `InfoCard`
  (`components/site/site-shell.tsx:146-156`); `Tabs`, which renders every panel and hides the
  inactive ones with `hidden` (`components/ui/tabs.tsx:86-89`), so fields in a hidden panel
  still belong to the form (inferred) but their errors are out of sight.
- **In the database:** a draft is saved and completed over time — `cmd_campaign_create_draft`
  (M-life:127), `cmd_campaign_update_draft` (`:169`), `cmd_campaign_submit` (`:201`) — and
  `CAMPAIGN_INCOMPLETE` names what is missing (9.18).
- **Not in the code:** a stepper (no `aria-current="step"`), validation per step, "save and
  continue later".
- **Open:** steps or one page with sections. The sitemap is a proposal and no drawing exists
  (9.31).

## 9.16 Field names and sentences for campaign fields

`fieldNames` (22 names) and `fieldErrors.json` (24 keys) cover the account, team, inquiry and
application fields (1.17). Each campaign field needs its name in the list and a sentence in
both languages; and because there is one sentence per name, a name must be unique to its rule
— a `title` of a campaign and a `title` of a content item would share one sentence, and
`code` is dropped from the kept values by one of the two `typed` helpers (8.20). The existing
sentences state their limit («اكتب اسم العلامة أو الجهة (حتى 160 حرفاً).»,
`ar/fieldErrors.json:5`); a campaign title has the same kind of limit (1 to 160 characters,
M-camp:32).

## 9.17 Shared helpers for server actions

`fail`, `typed`, `parse` and their companions are private to `lib/site/actions.ts:20-43` and
`lib/auth/actions.ts:27-50`, and the two `typed` differ (8.20). `lib/campaigns/actions.ts`
(`../PROGRESS.md:69`) needs them a third time; no shared module exists.

## 9.18 Campaign refusal codes, and the detail they carry

- `../PROGRESS.md:68` lists 24 codes that the Module 4 commands raise and `lib/errors.ts:5-27`
  (21 codes) does not know. Until they are added, `errorCodeOf` turns each into `INTERNAL`
  (`lib/errors.ts:30-34`) and the person reads «تعذّر تنفيذ الطلب من جهتنا. حاول بعد قليل.»
  (`lib/i18n/messages/ar/errors.json:7`) — for a campaign that is simply not funded yet.
- "Three of them carry a list in the error detail (`CAMPAIGN_INCOMPLETE`, `TERMS_INCOMPLETE`,
  `SETTLE_BLOCKED`); `ActionFailure` needs a `detail` field so the screen can name what is
  missing" (`../PROGRESS.md:68`). `ActionFailure` has `code`, `fields`, `retryAfterSeconds`
  and `values` (`lib/errors.ts:36-44`); nothing reads the error's `details`. The detail "is
  for naming *what* is missing, never free text for the user" (DG:70-72), so every item it
  can name needs a key and a sentence in both languages, and something has to turn the list
  into text.
- **Closest:** `Alert tone="no"`; field errors, where the missing thing is a field of the
  form on screen.

## 9.19 A confirmation with a typed reason that can show the server's answer

- **Needed for:** the six commands that demand a reason (8.10); the acts that cannot be
  undone — cancel (`cmd_campaign_cancel`, M-life:770), settle (`cmd_campaign_settle`, `:810`),
  remove a participant (`:978`) — whose dialog "states the effect in figures" (DS:117).
- **Closest:** `ConfirmDialog` — a real dialog that takes fields, but it closes whatever
  happens and shows nothing (1.9, 8.10). `ActionButton` — it shows the server's sentence
  beside the button (`components/ui/action-button.tsx:29-36`, `:48`), but takes only hidden
  fields (`:49-51`), so no typed reason. `DemoReviewActions` shows how "a reason and a
  sentence" looks and carries nothing out (`components/dev/review-actions.tsx:5-9`).
- **Not in the code:** a dialog built on `useActionState` that stays open on a refusal, shows
  the form's error and the field's error, keeps what was typed, and closes on success.
  `fieldNames` has no `reason`.

## 9.20 A success message after an action that changes the page

- **What exists:** the page is read again after every action (`revalidatePath('/', 'layout')`,
  3.6); a form can replace itself with a confirmation (`components/site/inquiry-form.tsx:28-45`);
  the account page shows a message from a flag in the address
  (`saved={query('saved') === '1'}`, `app/[locale]/(panel)/account/page.tsx:35`); toasts are
  fired from client handlers (`components/dev/demo-pieces.tsx:8-16`).
- **Not in the code:** a toast after a server action; a message that survives a redirect
  other than the address flag. For "campaign submitted", then back to the list, the flag with
  an `Alert tone="ok"` is the only existing pattern.

## 9.21 An idempotency key in a form

"Anything that moves money takes an idempotency key (or is keyed by the thing itself)"
(DG:74-75). A campaign is funded and settled once, keyed by itself, but "Recording a payment
keeps a caller-supplied key" (`../PROGRESS.md:119`; `cmd_funding_record`, M-fund:289;
refusal `IDEMPOTENCY_KEY_REUSED`). No existing form creates or carries such a key (inferred
from the forms read). Where it is made, so that a retry after a failure repeats the same key
and a new attempt gets a new one, is written nowhere.

## 9.22 Filters, search, sorting, pages

- **Needed for:** «حالية / سابقة» (`../docs/phase-1/04-SITEMAP.md:25`); filters by platform,
  category and reward (`:43`); the agency's lists of clients, campaigns and clippers
  (`:63-68`).
- **Closest:** `pageStart(props)` gives `query(name)` for reading the address
  (`lib/auth/page.ts:13-23`); the one list reader takes `limit = 100` and has no paging
  (`lib/panel/data.ts:53-61`).
- **Not in the code:** a filter bar (no `method="get"` form); tabs whose choice is kept in
  the address — `Tabs` keeps it in memory (`components/ui/tabs.tsx:31`), so it is lost on
  reload and cannot be linked to (inferred); sortable headers (no `aria-sort`); pages or
  "show more"; a count of results; and the second empty state, "nothing matches this filter",
  beside "nothing yet" (`EmptyState` can draw both; the texts differ). `category` is free text
  in the table (M-camp:36), so a filter by category has no list to offer yet.

## 9.23 Sub-pages of one campaign; a way back

- **Needed for:** the client's campaign has overview, clips, content, report and spend
  (`../docs/phase-1/04-SITEMAP.md:27-32`); the agency's has settings, budget, prices,
  instructions and attachments (`:67`).
- **Closest:** `Tabs` (one page, state in memory); the menu's `aria-current="page"` link
  style (`components/panel/panel-shell.tsx:17`, `:28-31`); the contents list of the legal
  page — anchors in a card that sticks from `desk` up (`components/site/legal-page.tsx:29-40`).
- **Not in the code:** link-based sub-navigation; a breadcrumb or a back link. `PageHeader`'s
  `eyebrow` is a string (`components/panel/panel-shell.tsx:140`, `:149`), so a link cannot go
  there without changing the component; `textLinkClass` and `<Icon name="arrow" flip />` are
  the parts at hand.
- **Watch:** clips, reports and billing belong to later modules (`lib/panel/nav.ts:46-48`):
  8.24.

## 9.24 Loading and error screens for a whole page

Under `app/` there are layouts, `not-found.tsx` and one route handler; no `loading.tsx`,
`error.tsx` or `global-error.tsx`. So nothing of the project's is shown while a slow page is
prepared or when a page throws (inferred). Closest: `SkeletonCard` and `SkeletonRows` (1.14),
and DS:120 on their shape.

## 9.25 Copy to clipboard

No `navigator.clipboard` anywhere. Closest: a read-only input that selects itself on focus
(`components/team/invite-form.tsx:47-54`). A campaign's code or link would be copied the same
way until something better exists.

## 9.26 Icons

The 34 names are in 1.15. Not among them: calendar, plus, pencil, bin, download, external
link, play, pause, lock, copy, filter, "more". Nearest shapes: `clock`, `upload`, `link`,
`check`, `close`, `file`, `search`, `sliders`. A new shape is drawn in
`components/ui/icon.tsx` — one file for every author (Appendix B).

## 9.27 A second button on the stage; the bell

The clipper mock-up has two buttons on the stage, one white and one outlined
(`../design/direction-01/artboards/Clipper.dc.html:39`), and a bell (`:37`). The code has one
stage variant, "The one button allowed on the blue stage" (`components/ui/button.tsx:13-14`),
and no bell in the shell; notifications are a planned section of Module 10
(`lib/panel/nav.ts:50`, `:64`).

## 9.28 Who may see the page: three gaps in the guards

- **An approved clipper.** `requireClipper` passes anyone with a clipper profile (8.19). The
  status is at hand (`context.clipper.status`, `lib/auth/context.ts:32`). Missing: a guard or
  a shared early return for "not approved yet" on the campaign pages, with its texts;
  `CLIPPER_NOT_APPROVED` is one of the codes without a sentence.
- **Which organisation.** `requireBrand` returns the first of `context.brands`
  (`lib/auth/guards.ts:46-51`; `lib/auth/context.ts:31`). No switcher, and no written rule for
  which organisation a list or a "new campaign" form uses.
- **A client member's permissions.** A membership carries `request_campaign`, `review_clips`,
  `view_billing`, `manage_team` (`lib/auth/context.ts:7`, `:14`). Only `manage_team` is read
  by a page today (`app/[locale]/(panel)/brand/team/page.tsx:13`, `:27`), and the client's
  menu has no per-item rule (`lib/panel/nav.ts:43-52`). Hiding "request a campaign" from a
  member without `request_campaign` has no helper; the command refuses anyway (8.19).

## 9.29 "On behalf of the client"

D3: «الوكالة تستطيع إدارة الحملات نيابةً عن العميل» (`../CLAUDE.md` §2);
`/admin/campaigns/new` «إنشاء حملة (لنفسها أو نيابةً عن عميل)»
(`../docs/phase-1/04-SITEMAP.md:66`). The readers say which side acted (`added_by_side`,
`actor_side`). Missing: a client picker — `SelectField` is the closest, and no searchable
select exists; a label that says who acted, with texts for the sides; a person picker for
`managed_by` (M-camp:66).

Agency roles for these sections: `clients` and `campaigns` are for `campaign_manager`
(`lib/panel/nav.ts:25-26`); `clippers` belongs to `community` and to Module 8 (`:27`), while
`../PROGRESS.md:79-81` plans a minimal `/admin/clippers` now and to "let campaign managers
open Clippers" (Appendix A).

## 9.30 Fixtures for campaign journeys

`tests/e2e/fixtures.ts` makes a client owner with an organisation, a clipper (`applied` or
`approved`), the agency owner and an agency member with chosen roles (5.4). It has nothing
for: a client created by the agency, a campaign in a given state, published terms, a funded
campaign, a participant, a client member with chosen permissions, a stored file. Closest:
`createCampaign(db, orgId)` of the database tests (`supabase/tests/helpers.ts:79-86`), which
inserts a bare draft; `stackPool` is exported to the journeys (`tests/e2e/fixtures.ts:11`), so
a fixture could run SQL or call the commands (inferred). `../PROGRESS.md:82` lists the tests
still to write, "a real upload" among them.

## 9.31 No drawing to match; English

`../design/direction-01/artboards/` holds six artboards: `Main`, `Main-Mobile`, `Brand`,
`Clipper`, `Clipper-Mobile`, `Foundations`. None is a campaign list, a campaign page, a form
or the agency's dashboard. DS:177 and `../docs/phase-1/06-VISUAL-DIRECTION.md:80-81` say the
English version and the remaining screens were left for later. Campaign screens are therefore
composed from the components, the gallery and `/dev/admin-model`; what keeps several authors
alike is this file and the reference screenshots (5.3).

<!-- ui-kit:continue-6 -->
