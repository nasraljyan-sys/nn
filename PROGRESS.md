# PROGRESS — Clip Mode

> Read this together with `CLAUDE.md` before resuming. Decisions live in `CLAUDE.md` §2; everything in §6 here is **provisional** and waits for the owner's review. Details of every closed module are in its report (`docs/reports/`).

## الخلاصة بالعربية

- **أين نحن:** المرحلة ٥ (الإطلاق). اخترت في 29 ديسمبر 2026 أن نبدأ **بتجربة مغلقة** (القرار D16 في `CLAUDE.md`). كل ما يلزمها من جهتنا مبني ومختبر، وبقيت مفاتيحك الخمسة: `platform/docs/LAUNCH-GUIDE.md`.
- **التصميم الجديد دُمج في الفرع المستقر** في 29 ديسمبر 2026 بموافقتك: `docs/redesign/BEFORE-AND-AFTER.md`. لم يُنشر شيء.
- **الوحدات ٤ إلى ١٢ مبنية ومختبرة ولم تعتمدها أنت بعد.** تجربتها بيدك هي غرض التجربة المغلقة: `docs/ACCEPTANCE-LIST.md`.
- **الملاحظات الأمنية الثلاث أُصلحت**، ولكل منها اختبار فشل قبل الإصلاح ونجح بعده.
- **كل المبالغ محاكاة، والنظام غير منشور، ولا ربط حقيقياً بأي منصة أو مزود دفع.**
- **قرارات مؤقتة تنتظر مراجعتك:** القسم ٦. **أسئلة مفتوحة:** القسم ٨، وأقربها أثراً: هل يجوز أن يكون الشخص نفسه عضواً في فريق عميل وكليبراً؟

## Launch (phase 5, decision D16)

- **Decided by the owner, 29 December 2026:** a closed trial first, on Vercel and Supabase, in accounts the owner opens and pays for themselves. Also approved with it: merging the redesign into the stable branch, four database changes, hiding the nine demo campaigns when the site opens to the public (unless their owners agree), and every payment staying simulated. **Opening to the public needs a second approval.**
- **Waits for the owner:** two free accounts and five keys, pasted on the repository's Actions secrets page. The steps, with every button's name: `platform/docs/LAUNCH-GUIDE.md`. Nothing is hosted yet, and no key has been given to anybody.
- **Built and tested, all on the stable branch:**
  - **The four database changes** (migration `0032`) and what shows them. Real open campaigns stand first in `/campaigns`, on the homepage, in its three steps and in the calculator, each with its own page `/campaigns/<code>`, labelled «حملة مفتوحة»: the reward, the platforms and the percentage left; never the budget in riyals, the fee or the client (BR-8.3). A real campaign may have a cover (BR-8.6): the agency picks a picture from the campaign's content and writes who allowed it. The ledger check no longer raises a false alarm for a campaign cancelled before it ran. The chart of views by day works for a campaign of any size.
  - **The switch of the nine demo campaigns**, `DEMO_CAMPAIGNS`: shown everywhere but in production, hidden there unless it is set to `on`.
  - **The closed trial's door** (`TRIAL_CODE`): no page is seen before the code, search engines are kept out, and changing the code sends everybody back to the door.
  - **A real mail sender** (any SMTP server), the **schedule** of the periodic work (every five minutes, `platform/vercel.json`) and the **health check** `/api/v1/health`.
  - **Search and sharing data** (sitemap, titles, sharing pictures) and error pages in the approved design.
  - **The launch tool** (`platform/scripts/launch.mjs`), run by GitHub with the owner's own keys (`.github/workflows/closed-trial.yml`). It makes the database and the site, sets the sign-in rules and the mail, deploys, checks the site from outside, and makes the first owner. Run again it renews the site and keeps the data. **A line added to `docs/TRIAL-RELEASES.md` on the stable branch starts it, so that file is touched for nothing else.**
- **How it was tested, 29 December 2026:** GitHub's own gates on the stable branch: 1,005 unit, 1,258 database and 2,051 stack tests and 118 browser journeys. The launch with the real tools against stand-ins of Vercel, Supabase and Gmail: six complete launches and nine failures, each answered with what to do. **The first day** on the copy it made, from an empty database: the owner's first password and second step, five team members, a client, a clipper, a campaign with its video, terms, funding, a clip, its review and views, the reward, a withdrawal paid by two people, the report, the invoice and the balanced ledger. Its pictures showed five untrue or leftover texts, corrected the same day, and the journey passed again on a sixth launch. **The site as the public would first meet it** (production mode, an empty database, no code, no demo campaigns): every public page in both languages, wide and on a phone, looked at; whoever opens the link of a campaign that has ended is now told so inside the site.
- **Not tested, because it needs the owner's accounts:** the real Vercel, Supabase and Gmail.
- **Backups:** none are kept in the closed trial (the free database plan has none; the guide says so). A paid database plan with a tried restore comes before opening to the public.

## Redesign (merged into the stable branch on 29 December 2026)

- **Approval:** on 25 December 2026 (Riyadh) the owner approved the preview, except its homepage: that one is to follow the homepage of clippingculture.com. Reading chosen and told to the owner: the same layout, order and flow, with our own colours, fonts, words and clips. The approval covers building; it does not cover merging into the stable branch or publishing.
- **Branch:** `claude/project-thread-dpvw8h`, from the stable `5bcbf66`, merged with the owner's approval. The old website is untouched. Every commit message on it starts with `[CF-Pages-Skip]`, because Cloudflare Pages otherwise publishes a public copy of any pushed branch.
- **Done:** every screen of `platform/` in the approved design, Arabic and English. What changed, the measurements and what was fixed on the way: `docs/redesign/BEFORE-AND-AFTER.md`.
- **Gates, 25 December 2026:** 1,248 database, 2,051 stack and 861 unit tests, types, lint, conventions and build pass. End-to-end on the production build: 89 of 89 across the runs, the last ones after fixing what they found; 39 of them (every screen, the public site, a settled report) run again after the last two speed fixes. The three speed runs on the large data set pass. After the stack run only screens, texts and one read (`lib/results/data.ts`) changed.
- **Homepage refinement and the clipper experience** (the owner's brief of 26 December 2026, decision D15), built, tested and pushed. The owner on 29 December 2026: «كل شيء ممتاز».
  - Two equal audiences. Order: hero with two entrances, the band of clips, six of nine demo campaigns, the clipper section, the earnings calculator, nine fields, the advertiser section, questions, the two entrances again, footer. Three advertiser sections, the pricing link and `/example-campaign` are gone (it leads to `/campaigns`).
  - Nine demo campaigns with the owner's exact figures, in `platform/content/demo-campaigns.ts` (`isDemo: true`): `/campaigns` with search, fields, platforms, sorting and saving; a page for each, `/campaigns/<slug>`; «جرّب طريقة المشاركة», which sends nothing and stores nothing. No database table, command or money rule was touched.
  - The new logo everywhere the old one was. The small mark (two dots and the play sign) is derived from it by us, not drawn by the owner.
  - No generated picture is left in the application. Pictures and clips come from the creators' own published accounts: 31 clips in the band (15 TikTok, 10 Instagram, 6 YouTube, 3 of them podcasts), nine for the fields (`platform/content/content-fields.ts`), 41 for the campaigns, nine covers.
  - Checked on 26 December 2026 on the production build: 921 unit tests; 113 browser tests (all public and dashboard screens in both languages with the accessibility rules, the earlier functions, and the new ones); 21 public pages at 1920, 1440, 1280, 768, 390 and 375 pixels in both languages; types, lint, conventions; every clip still published. Not run again, because nothing under them changed: the database and stack tests. Not run: the speed measurements on a slow phone.
  - Not checked: YouTube's moving picture and sound (its video servers are blocked in this container), the sound of the clips in general, a real iPhone.
  - Known limits: demo cards show the remaining budget in riyals because the brief asks for it, while BR-8.3 shows real clippers only a percentage; real campaigns have no cover field, so the dashboards show plain tiles (`docs/redesign/BACKEND-PROPOSAL.md`); the creators' permission is needed before launch.
- **How the clips play:** TikTok's and YouTube's official players start by themselves without sound while in view and stop outside it, with a sound button beside them; Instagram's starts only on the visitor's tap (Instagram offers no other way). Nothing starts for a visitor who asked for less motion or less data. Covers of TikTok and Instagram are asked for every hour and never stored. A player that refuses leaves the cover and the button to the post. TikTok limits how often one site may ask for its player. The draft privacy text says that these players may set their own cookies. `npm run check:clips` asks the platforms whether every clip is still there.
- **Provisional:** the name لقطة / Laqta (one text key changes it back); booking a call is stored as a contact message (no calendar behind it), Sunday to Thursday, not the same day, up to three months ahead; in the work list a wait turns amber after one day and red after three.
- **Waits for the owner:** the final name; the creators' permission, or Laqta's own campaigns and clips in place of the examples, before launch; the homepage-content part of `docs/redesign/BACKEND-PROPOSAL.md`.
- **Preview package:** `platform/redesign/` (its own README) holds the approved preview and is not part of the application. It can be deleted at any time.

## 1. Where the project stands

| Module | State | Report |
|---|---|---|
| 1–3 | Approved by the owner | `MODULE-01` … `MODULE-03` |
| 4 campaigns | Closed by its gate; not yet approved | `MODULE-04-REPORT.md` |
| 5 clip review | Closed by its gate; not yet approved | `MODULE-05-REPORT.md` |
| 6 views and rewards | Closed by its gate; not yet approved | `MODULE-06-REPORT.md` |
| 7 clipper and client dashboards, appeals | Closed by its gate; not yet approved | `MODULE-07-REPORT.md` |
| 8 administration | Closed by its gate; not yet approved | `MODULE-08-REPORT.md` |
| 9 ledger and reports | Closed by its gate; not yet approved | `MODULE-09-REPORT.md` |
| 10 notifications and support | Closed by its gate; not yet approved | `MODULE-10-REPORT.md` |
| 11 integrations | Adapter built and off; the roadmap's gate (running against the platform itself) is **not met** and waits for the owner | `MODULE-11-REPORT.md` |
| 12 full testing | Done; the acceptance trial by the owner is pending | `MODULE-12-REPORT.md` |

Branch: `claude/sharp-newton-sby8nt` is the stable one; work is done on `claude/project-thread-dpvw8h` and merged into it when its gates pass. No pull request unless asked.

## 2. Last full gates

Module 12, 24 Dec 2026: 825 unit, 1,248 database and 2,051 stack tests, types, lint, conventions and build pass; full end-to-end run: 89 passed, none failed, 9 skipped because they run on request (six screenshot runs, and three speed measurements that were run on their own). The daily upload limit for proofs came after that end-to-end run; the account file was run again after it (2 of 2). Lighthouse on the home page, locally: 98 to 99.

Module 11, 23 Dec 2026: 825 unit, 1,208 database and 1,983 stack tests, types, lint, conventions and build pass; of the end-to-end tests only the views and flags screens were run again (2 of 2).

Module 10, 23 Dec 2026: 817 unit, 1,184 database and 1,949 stack tests, types, lint, conventions and build pass, and the end-to-end run: 87 passed, none failed, 6 skipped (the screenshot tool, which runs on request). The last correction of Module 10 (internal notes) came after the full database and stack runs; the support file was run again after it (11 of 11).

## 6. Provisional decisions — need the owner's confirmation

Taken to keep the work moving (D12). Each is easy to change and none is recorded as a decision in `CLAUDE.md`.

**Module 4 — carried over from the previous checkpoint**
1. Content may be an external link, not only an uploaded file.
2. The browser uploads directly to private storage with a one-time signed address; the server inspects the file before it is registered. The page's security policy gains exactly the storage origin in `connect-src`.
3. Simulated funding (record and confirm) is built now, because activation (BR-2.4) depends on it. Invoices, refunds and withdrawals stay in Module 9.
4. VAT is not computed in simulation while its base is undecided, and the screen says so; a live ledger refuses.
5. Deciding clipper applications, suspending and reinstating a clipper are built now (minimal), because BR-8.1 and BR-8.4 are in this module's gate.
6. A campaign is funded and settled exactly once, keyed by the campaign itself; recording a payment carries a caller-supplied key.
7. Cancelling a running campaign (agency owner only): fees stay, what clippers earned stays, the remainder returns at a later settlement; the status stays `cancelled`.
8. A chosen day is a day in Riyadh time.

**Module 4 — new**
9. Any member of a client reads its campaigns' budget and agreed fee; the `view_billing` permission guards the funding block only.
10. Instructions are plain text shown with their line breaks; no formatting.
11. A client sees how many clippers joined, never who. (Row-level access still lets a client's members read participation rows without names; the screens show only a count.)
12. A person who belongs to two clients acts for the first one; a switcher comes with Module 7.
13. A client edits its own organisation details in Module 7; inquiries are turned into clients by hand.
14. Cancelling by the client follows BR-2.9: in draft, in review and approved, by the owner or a member with `request_campaign`, with a reason.
15. Tones for the three states the design system does not name: approved = info, paused = wait, completed = mute.
16. Until a scheduler exists, the periodic work (complete due campaigns, sweep stale uploads, at most 10 objects a run) is triggered when an agency campaign page is opened, at most once every 5 minutes per server process.
17. A stale upload is a stored object with no file record older than 6 hours.
18. A member whose only client is suspended is sent to `/account/suspended`, which names the organisation. A person with one active and one suspended client is told nothing about the suspended one.
19. The screens offer less than the database allows: remove a participant and leave only while active or paused; show or hide content only while the campaign takes content; payment method "simulated" only; a suspended clipper is offered nothing.
20. A file whose bytes are of another type than the one it was stored as is refused, even if both are accepted types; a valid MP4 of an unusual brand is refused too, and the person is told to add a link instead.
21. Category stays free text; the only filter on the clipper's list is the platform.
22. Upload tickets live 15 minutes; an abandoned upload holds its place for up to 2 h 15 min; the content cap of 50 is a setting.
23. Every opening of a stored file writes one audit row, with no de-duplication.
24. The campaign's client can read why a clipper was removed (without the clipper's name in the history).
25. In the terms form every figure is typed per campaign; the agency's defaults are shown as hints only. Forms refuse a single amount above 1,000,000,000 SAR as a technical ceiling.
26. In the admin menu, finance sees Campaigns and a campaign manager sees Clippers.
27. When a dashboard page fails, the person sees a plain screen with "try again" and a link to the start page, and nothing about the cause.
28. All new interface texts are drafts in both languages.

**Module 4 — taken while the screens were built**
41. Only the agency owner is offered cancelling a campaign that is active or paused; a campaign manager can cancel only before activation.
42. While a client's pause request is waiting, pausing is offered only inside the request's own card, so that the request is answered. When an approved campaign's end day has passed, a sentence replaces the activate button.
43. A cancelled campaign shows terms, instructions and funding only if it had reached them; on it the client's funding balance is not shown and the amount is titled "Amount that was due".
44. Finance sees the unspent budget beside the settle button, so that they know what returns to the client.
45. Clippers read the campaign's objective, target audience and category as the client wrote them, before joining.
46. A removed clipper reads the agency's written reason word for word, and a clipper on hold reads the written reason for the hold.
47. The clipper's list mixes open campaigns with the ones the clipper joined, left or was removed from, newest start day first.
48. A client put on hold is not notified and no screen shows it the reason (the audit record keeps it). Its running campaigns go on until the agency pauses each one.
49. In the clippers list "Applicant" covers everyone not accepted yet, including people who sent no application or were rejected; the page says so.
50. The uploader advises adding long footage as a link. One person may prepare 20 files an hour (an existing setting) while a campaign holds up to 50 items.
51. A clipper who accepted an older version of the instructions is told that a newer one exists and accepts it on the campaign's page.
52. Wording: the client's returned money is «الرصيد القابل للاسترداد» / "refundable balance" everywhere; a confirming button repeats the act without «نعم»; the neutral way out of a dialog is «تراجع» / "Go back"; a browser tab reads "<page, campaign or client name> — Clip Mode".

**Module 5 — taken before its build **
29. "Start review" is a soft claim (submitted → in review); it blocks nobody.
30. A clipper whose accepted instructions version is behind accepts the current one before submitting.
31. A short link whose clip id cannot be read from its text is refused with a sentence asking for the full address; the server never opens a submitted link. Resolving short links waits for an official platform adapter (Module 11).
32. An unverified claim on a social handle lapses after a set time (setting, proposed 72 hours) and may then be taken over.
33. Reviewer and campaign manager (and the owner) review clips. The agency never waits for the client's optional opinion, and the opinion never changes a clip's state; clippers do not read it.
34. A rejected clip keeps its link reserved (an appeal may revive it). No undo of approve or reject outside suspension, reversal and appeal.
35. A suspended clipper cannot resubmit, and the fix window keeps running.
36. New reason code R7 "not published from the verified account"; the window-expired code R6 can never be chosen by hand.
37. A new agency menu entry for verifying social accounts by hand (reviewer and community).
38. "Same social account" for staff (BR-1.3) cannot be enforced, because staff handles are not stored: reported, not built.

**Module 5 — taken while its database was built**
59. The accepted forms of a clip address were written from knowledge of the five platforms, not checked online (the list is `platform/supabase/tests/clip-links.ts`, 150 forms). An address that is not in an accepted form is refused with its reason, never repaired; a reason code is compared exactly as sent.
60. Nobody outside the agency can read who checked a social account or who opened a clip for review, not even as an id in the table (column-level grants; stricter than Module 1's matrix).
61. A decision on a clip that nobody opened is recorded as passing through "in review", because BR-3 draws no direct arrow from "submitted" to a decision.
62. Starting values, all editable settings: 10 accounts per clipper; 10 account additions a day; 120 submission attempts an hour.
63. One handle rule for the five platforms: 2 to 60 letters, digits, dot, underscore, hyphen.
64. A direct caller can learn whether a link was already submitted (never by whom); attempts are limited in the application only.
65. The client has a list of its clips but no page for a single clip, and never reads the note written to the clipper, only the decision and the reason code. A note written with an acceptance is shown to the clipper like every agency note.
66. A client's members can still read the internal ids of a clip's clipper and account directly from the clips table (Module 1's grant); the ids resolve to nothing a client can read.
67. An expired clip is rejected with reason R6 and R6's label as its note; R6 cannot be switched off or change kind, and a reason a decision already carries cannot change kind. The reason list is managed by the campaign manager and the owner through a command; its screen belongs to the settings of Module 8.
68. The expiry task runs every 5 minutes where the scheduler exists; a resubmission after the deadline is refused even if the task has not run yet. The claim of a person who later left the agency still shows on a clip they opened.
69. Notification titles for accepted, needs-a-change, rejected and expired clips are drafts in both languages.
70. The consent text for linking a social account is a draft (version `draft-2026-12`, marked as draft wording on the screen) and needs legal review before launch. The words for clip states, account states and refusals are provisional in both languages.
71. Refused attempts to add a social account are not limited, only accepted ones (10 a day): an approved clipper could test many names and learn which are already linked. The names are public; an attempt limit would need a new setting.
72. In a clip's history the client's word reads as an opinion ("the client would accept / would reject"), never as a decision, and an expired clip reads "fix time ran out" under "the system" without repeating the reason.
73. **Applied** (security finding 1): the client's opinion is refused to agency staff, even when they are also members of the client, and to a clipper with a stake in that campaign (a clip or a participation in it). Joining a campaign of one's own client stays allowed until the owner answers the open question in §8.
74. **Applied** (security finding 3): a YouTube id must end in one of the 16 characters its encoding allows; any other is refused, never repaired. This comes from knowledge of the encoding, not from a check against the platform.

**Module 6 — views, rewards and flags**
75. Rounding happens once, on a clip's cumulative views, downwards to the halala; what is lost (under one halala per clip) stays in the campaign's budget.
76. A clip is paid by the terms of the instructions version it was submitted under. A version without terms computes nothing, and a reading for it is refused.
77. `min_views_mode` (threshold, or only the views above the minimum) is read at each run; a change never takes anything back.
78. A reading counts when it was *taken* inside the earning window and approved before settlement; a later one is kept as approved and not counted.
79. While a clip is under review its possible reward is set aside from the budget; acceptance turns it into a reward, rejection gives it back.
80. Every accrual waits its own hold time. It is released only while the clip is accepted, has no open flag, and its clipper has no open flag of high severity.
81. What the budget cannot cover is recorded as "not counted" and picked up only at that clip's next higher reading, not when money returns to the budget.
82. Two people: whoever entered a reading cannot approve it; whoever raised a flag by hand can neither confirm it nor reverse on it. A flag the system raised may be handled by one campaign manager from start to end. The setting `require_dual_control` turns this off, and the audit then says that it was the same person.
83. Reviewers enter, approve and reject readings; any agency role raises a flag; campaign managers decide flags, put clips on hold and reverse.
84. No reading is approved on a clip on hold; it waits. Nothing ends a hold by itself.
85. The ladder: flag, clip on hold, each flag decided, then reinstated or reversed on one confirmed flag.
86. A reversal takes the held part and then the available part, as far as the clipper's balance goes; the rest is recorded as a shortfall and finance is told. The clipper reads the reason and the note of a reversal, never the flag, its note, or the note of a hold.
87. A reversal on a settled campaign goes on to the client's refundable balance.
88. Settling also waits for undecided readings and clips on hold.
89. Proofs of readings live in a private bucket of their own; only agency staff open them.
90. Automatic signals: a drop in views always; a jump only once the agency sets `fraud_thresholds.view_jump_pct` (not set). Engagement ratio, shared account and duplicate link are raised by hand only.
91. Clippers and clients can read approved readings only, without who entered or approved them.
92. Starting values: 120 proof uploads an hour (setting); ceilings that are technical, not business figures: 1,000,000,000,000 views, 500 releases a run.
93. The client is told when 70% and 90% of the rewards budget is used.
94. The same signal raised again on a clip is the same flag; the second person's note goes to the audit record.

**Module 7, dashboards and appeals**
95. An appeal is text only (10 to 2,000 characters); there is no evidence file, although the specification names one.
96. One appeal for each decision. A withdrawn one does not count, so another may be sent while the time lasts. A clip closed because the time to fix ran out may be appealed too.
97. Whoever took the first decision, or confirmed the flag behind a reversal, never judges the appeal, even where the agency has switched off the two-person rule (BR-1.2).
98. An accepted appeal pays from what the campaign has left. What it cannot cover, and everything on a settled campaign, is recorded as owed by the agency (`appeals.owed`); Module 9 must pay it, once.
99. A clipper whose reward waits past its date reads that checks are not complete, not that there is a flag.
100. Every active member of a client reads the views and what was spent, as they already read the campaign and its budget; invoices and funding keep their own permission.
101. The client's owner edits the organisation's details; the choice between several organisations is kept in a cookie (`cm_org`) that gives no right.
102. Charts show one column per clip, not per day as in the approved picture, because readings are not taken daily.

**Module 8, administration**
103. The owner changes 22 settings on the screen, each within limits written in the database (`internal.setting_rules()`); every change needs a recent identity check and is audited with the previous value.
104. Closed on the screen and in the command: ledger mode and payment provider (need the owner's approval), the three withdrawal settings (open with Module 9), leaderboard and referrals (not approved).
105. `min_views_mode` is fixed in each campaign when it is approved (replaces the reading of decision 77), and clippers and clients read which way applies.
106. Proofs of views are deleted for good N months (setting, 6) after the campaign is settled, never while an appeal is open; the reading stays. Shortening the setting deletes what is past it.
107. A campaign manager bans a clipper, with a reason the clipper reads. Only the owner lifts a ban, with a reason kept in the audit log, and the account comes back as suspended. A ban changes no clip and no reward: each has its own decision.
108. The community role reads a clipper's file without the figures of flags.
109. A campaign can be handed to another campaign manager until it is settled or cancelled; it changes who is told, not who may act.
110. The operations room shows each role only its own queues; the money and running campaigns go to campaign managers and finance.

**Module 9, withdrawals, refunds, reports and the ledger**
111. The only payout method is the simulated one: a name, no IBAN. One method is in use at a time; one that replaces another waits 48 hours (setting). A clipper turns on the second step of sign-in before adding one.
112. One open withdrawal for each clipper; the daily limit counts requests that succeeded.
113. Whoever accepted any of the clipper's clips whose reward was released takes no part in approving or paying that clipper. The approver counts as the preparer; somebody else pays.
114. Any open flag, a clip on hold with released rewards, a clipper who is not in good standing, or the general freeze stops approving and paying. Refusing always works and returns the whole amount.
115. A reversal that needs money already being withdrawn waits until finance refuses that withdrawal.
116. What is left goes back to the client, or on to their next campaign, by two people; one open refund for each client.
117. One non-tax invoice when a campaign is funded and a credit note for what is left at settlement. VAT on that remainder is left to the accountant.
118. Only the owner corrects the ledger, always against `adjustments`, and only on five kinds of account (client funding, client refundable, clipper available, agency fees, VAT).
119. After settlement the owner alone pays what an accepted appeal is still owed, once.
120. Reports and invoices are printed or saved as PDF from the browser; the server makes no PDF.
121. A report lists at most 500 clips and says so. The ledger export covers at most 400 days and is audited.
122. The ledger check runs at most hourly and tells finance once for each new difference; clean results are kept 90 days.
123. Every member of a client reads its reports; fee, VAT and total only with the billing permission.

**Module 10**
124. The owner may rewrite the text of any event, with `{code}` as the only variable; an absent or inactive text means the built-in one.
125. Events cannot be switched off.
126. An email goes out only for events that have an email text, and only once a provider is chosen (the setting is locked at `none`). The only adapter reaches the local mail catcher.
127. A ticket is between its writer and the agency: other members of the client do not see it, and a writer who left the client loses access.
128. Tickets of clippers go to community; those of clients also to campaign managers. Only community, campaign managers and the owner can be assigned.
129. Whoever answers first holds the ticket.
130. The writer never sees staff names or internal notes.
131. Text only, no attachments.
132. The writer may mark a ticket solved; only the agency closes it.
133. At most one unread notice for each ticket.
134. Articles are written by community, saved as drafts and then published; English is optional. The learning centre is for clippers; clients read theirs on the messages page. No article was written in advance.
135. Clippers are told that a campaign paused, resumed or ended, without the reason.

**Module 11**
136. YouTube is the only platform with an adapter: public figures, no consent of the clipper needed. The others need an app review or a paid plan.
137. It works only with a key **and** the setting `platform_sync`, which no screen changes.
138. A platform reading counts without a person (BR-4.3) unless the clip is suspended or has an open flag; then a reviewer decides. Each clip is read once a day.
139. A clip that the platform no longer shows, or that belongs to another account, gets a flag. What a manager cleared is not raised again at every reading.
140. A platform that fails is tried again after 1, 2, 4 hours and so on up to a day; the clip stays on the list of those read by hand.
141. No payment provider interface was written, because its shape follows the provider that is chosen.

**Module 12**
142. A proof of audience is one picture or recording at a time; a refused one may be followed by another. It changes neither the clip's state nor its reward, and does not hold up a decision or a settlement.
143. A reviewer or a campaign manager judges it. The clipper reads the answer, not who gave it.
144. Anybody but the agency's staff asks to be erased from their account page and may take it back. Only the owner carries it out, after confirming their identity. It waits while there is a balance, an open withdrawal or appeal, a clip in an unsettled campaign, or a client left without an owner.
145. Erased: name, phone, email and sign-in, profile, application, social handles, payout names, notifications, own support conversations, notes and appeal texts. Kept without a name: the ledger, the audit log, clips with their links (a link may show the platform's own account name), and what the person wrote for a client. Needs the lawyer.
146. A banned person may be erased too; if they return with a new email the system does not know them.
147. A clipper may ask for ten upload places a day for proofs.
148. The long lists of the agency are cut to a page inside the database, and "all clips" is ordered by submission, newest first.

**Working method**
39. The working papers of the module in progress are kept in `docs/build/` so that work can resume from GitHub. A module's folder is removed when the module closes.
40. A module's own migrations may be corrected in place until its report is committed; migrations of closed modules are never edited (developer guide).
53. **How D13 is applied** (the team's reading of the owner's instruction, not a decision of the owner): one planning pass per module; one security-and-money pass instead of several review angles (a second reader on the money path for Modules 6 and 9); no test layer that proves again what the database tests prove; no reference screenshots; each gate run once per stage. The rules every slice follows are in `docs/build/pipeline/lean-rules.md`; what a module left out is named in its report.
54. Module 5: the database is built in two halves (two migrations); review rows (`clip_reviews`) are read directly by agency staff only, and clippers and clients read them through readers that carry no reviewer identity — this narrows what Module 1's access matrix allowed.
55. A campaign file belongs to the client, not to the person who uploaded it: someone removed from the client's team, or whose client is on hold, can no longer open files they sent; agency staff always can.
56. Nobody signed in can fetch a campaign file from storage directly; every download goes through the server, which first records who opened the file.
57. The fraction of an amount is written with a dot. A comma or a space is accepted only as thousands grouping (`1,240.50`, `1 240.50`); `1,5` or `5000,50` is refused with a sentence that says how to write it (12 provisional sentences per language).
58. A prepared upload path whose file never arrives is remembered for one day after its time ran out (it was two hours), so that a very slow upload can still be attached; it stops counting against the campaign's limit after two hours, as before. A storage path is used once: after an item is removed, the same address can never be registered again.

## 7. Known limits found so far (to be confirmed in the module report)

- Hosting: the project-wide upload limit of a hosted storage service must be at least the largest configured limit (1,024 MB for video). This may need a paid plan; **not confirmed, nothing chosen or spent**.
- Money recorded against one campaign of a client can fund another campaign of the same client, because confirmation checks the client's funding balance.
- After a file is removed, its signed upload address stays alive for up to 2 hours and can still store an object at that path; nothing can be registered there any more, the object counts against the campaign's limit until it is swept after 6 hours.
- No attempt limit on attaching an upload, although each attach makes one secret-key read of storage. `GET /api/files/<id>` writes its opening record even when reached by a cross-site navigation.
- No rate limit on actions other than uploads (creating drafts, links, clients, decisions).
- The list of pending clipper applications stops at 200 rows.
- The sign-in, sign-up, password and two-step pages keep the plain browser title "Clip Mode".
- Statements in the approved specifications that disagree with the code and were left as they are (the specifications are the owner's): API-SPECIFICATION §1 names `lib/services/commands` and §2 says every command that changes money or state accepts an idempotency key (in Module 4 only the funding record takes one; the other commands are guarded by the campaign's state); DATABASE-SCHEMA shows the rewards budget and the fee as required although they are empty until terms are set; several specification files still say "awaiting approval" although D11 approved them; BR-2.1 asks for a raw file while a link is also accepted (decision 1).
- Later modules: notifications to participants and the client for several events (10), invoices at funding and refund of the remainder (9), settings screen (8), ban and reassigning a manager (8), top-up or extension of a running campaign, virus scanning.

- **Module 5:** noted by the database reader, not counted as findings: a client's members can also read `link_named_account`, `review_started_at`, `resubmission_count` and `fix_deadline` directly from the clips table (the same class as decision 66); a claim on a handle whose check is pending never lapses, and a refused holder may ask for a check again at once, so a squatter keeps a handle until the agency suspends them; the client's opinion can be rewritten without limit, each time adding rows; a note made only of line breaks passes the "reason required" check, because the text cleaner trims spaces only.
- **Module 5, address forms:** whether Instagram and Snapchat serve the same clip under more than one code is not known; check the platforms by hand before real rewards depend on the duplicate rule. The accepted forms of all five platforms were written from knowledge, not checked online (decision 59).

- **Module 6:** the moment of a reading is chosen by whoever enters it; only the second person's look at the proof checks it. The release task runs from the scheduler, or when an agency campaign page is opened.

- **Module 7:** a client's overview works out its figures on every visit (measured in Module 12: under 0.7 s on 10,000 clips).

- **Module 8:** without a scheduler (a developer's machine, the preview) periodic work, the deletion of proofs included, runs when an agency page is opened. A hosted copy has the scheduler. The audit log shows field names as the database has them.

- **Module 9:** an amount paid for an accepted appeal is not taken back when the same clip is reversed later; the owner corrects it by hand. (Measured in Module 12: the check takes 0.22 s on 240,000 entries.)

- **Module 10:** an email leaves only for an event whose email text the owner has written; a new database has none. Invitation links are still handed over by hand.

- **Module 11:** the YouTube adapter was written from Google's published description of the interface and tested against sample answers, never against YouTube itself. Its views count from the first moment of playback, so a campaign's instructions must say which figure counts.

- **Module 12:** the list of campaign reports takes up to 270 ms in the database on 200 campaigns (target 200). An erased person remains in earlier backups (operations guide §5). The five journeys are covered in parts, not in one continuous run. Engagement ratio, shared account and duplicate link (BR-7.1) are raised by hand.

## 8. Questions still open from earlier reports

- A sending service with the agency's own domain, before opening to the public (the closed trial sends from a Gmail account).
- Making the repository private.
- May one person be both a member of a client and a clipper (currently allowed). It now has a practical effect: decision 73 closes giving the client's opinion, not the joining.
- Minimum clipper age (setting defaults to 18) and the legal review of the terms and privacy texts.
- Approval of the site copy, contact details and commercial registration number.
- Which digits to display.
- Whether the «Cloudflare Pages» check that deploys a public preview of the repository is intended.
- Prices, commissions, payment provider, launch platforms, referral programme, VAT base (`docs/phase-1/05-OPEN-QUESTIONS-AND-DECISIONS.md`).

## 9. Exact next step

0. **Saved and stopped on 1 January 2027 at the owner's request** («احفظ كل شي و توقف»). The pre-launch review is complete and written in `docs/reports/PRE-LAUNCH-REVIEW.md`: the entry code's hole and the sign-in link are fixed. Next, before the first launch: its list "To fix, no database change", then the owner's answer on its list "Needs the owner's approval".
1. **The owner's turn:** the five keys (`platform/docs/LAUNCH-GUIDE.md`, steps 1 to 4), then the word that they are in place.
2. **Then ours, at once:** add the first line to `docs/TRIAL-RELEASES.md` on the stable branch, follow the run at https://github.com/nasraljyan-sys/nn/actions/workflows/closed-trial.yml, mend what the real accounts show, and give the owner the address and the first sign-in steps.
3. The owner and the team try `docs/ACCEPTANCE-LIST.md` on it. Their remarks are the next work, and Modules 4 to 12 are approved or sent back there.
4. **Before opening to the public**, which needs a second approval: the final name and domain, contact and registration details, the lawyer (terms, privacy, retention, licence, minimum age), the accountant (VAT base), the creators' permission, a sending service, a paid database plan with a tried restore, something that watches `/api/v1/health` (operations guide §8).
5. Waiting for approval and a developer account: YouTube. Waiting for approval as a proposal: `docs/redesign/BACKEND-PROPOSAL.md`.
6. Still in force: no real payments, no real platform or payment provider, nothing open to the public, no paid tools (`CLAUDE.md` §3).
7. After every push, look at the result of the automatic check on GitHub.

## 10. Resuming the environment

```bash
cd platform
```

```bash
npm ci
```

```bash
npx supabase start
```

```bash
npm run env:local
```

```bash
npm run verify
```

```bash
npm run verify:stack
```

- `npm run verify` needs a plain PostgreSQL 16 reachable at `TEST_DATABASE_URL` (see `platform/.env.example`); `npm run verify:stack` needs the local Supabase stack.
- Where the network refuses the stack's default image registry: `SUPABASE_INTERNAL_IMAGE_REGISTRY=ghcr.io npx supabase start` (the same official images from GitHub's registry).
- After pulling new migrations into a stack that is already running: `npx supabase db reset`, then `npm run db:types` if the schema changed.
- In the cloud session used so far, Docker and PostgreSQL do not start by themselves after the machine restarts: start the Docker daemon, run `pg_ctlcluster 16 main start`; the stack's containers then come back by themselves (otherwise `npx supabase start`).
- To look at screens while building: `npx next dev -p 3100`, opened as `http://localhost:3100` — under `http://127.0.0.1:3100` the development server does not run the pages' JavaScript.
- Do not run `npm run verify` while a development server is still starting: the type check reads files the server is regenerating.
- `npm run test:stack` and `npm run verify:stack` empty the local Supabase database; tests make their own people and campaigns (`platform/tests/support/campaign-world.ts`).
- If the type check reports message keys that do exist as missing, the incremental cache `platform/tsconfig.tsbuildinfo` is stale: delete it and run again.
- Secrets are never committed: `platform/.env.local` is generated locally and ignored by git.
- The rules every module follows are in `docs/build/pipeline/lean-rules.md`.
