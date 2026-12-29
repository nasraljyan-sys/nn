# Proposal: homepage content without code changes

**Status, 29 December 2026.** The owner approved four items of this file (decision D16): the public read of open campaigns, the cover of a real campaign, the correction of the ledger check, and the fast read of views by day. They are built in migration `0032`; each is marked below. **Everything else is still a proposal and is not built.** The preview's «Homepage content» screen (`#admin-content`) keeps its changes in the browser's memory.
No table, storage area, permission or command has been added or changed.

## What it is for

The team changes the homepage's clips, wording, featured campaigns and questions from the admin panel, with a preview, a publish step and a way back.

## What already exists and is reused

| Need | Already in the platform |
|---|---|
| Uploading a file, with type and size checks, a scan state and a one-time upload ticket | `public.files`, `internal.upload_tickets`, the `campaign-assets` bucket's pattern |
| Who did what | `public.audit_log` |
| Text in both languages with a published flag and an order | `public.learning_articles` is the pattern |
| Refusing by default, one role check per command | the command and policy pattern in `access-matrix.ts` |

## What would be added

**1. Two tables**

- `site_content_versions`: one row per saved version of the homepage. State (`draft`, `published`, `archived`), the content as checked JSON (hero text, order of clips, featured campaigns, questions, in both languages), who saved it, who published it, when. Exactly one row can be `published`.
- `site_media`: one row per homepage clip. Either an uploaded file or the address of a post on TikTok, Instagram or YouTube, never both. Poster, title in both languages, the credited account, the campaign it belongs to, and **the approval to show it**: who gave it, when, and the evidence file. A clip without that approval cannot be published.

**2. One storage area** `site-media`, private. Published files are served through short-lived addresses or a cached route on our own domain. Limits: MP4 or WebM, 20 MB, 60 seconds.

**3. Four commands** `site_content_save`, `site_content_publish`, `site_content_restore`, `site_media_review`. Each checks the role in the database, writes to `audit_log` and refuses a stale version number.

**4. One public read** `site_home()`, the published version only: no internal notes, no amounts, no names of people who saved it.

**5. Permissions** (new lines in `access-matrix.ts`; no existing line changes)

| | Read drafts | Edit | Publish | Approve a clip |
|---|---|---|---|---|
| Owner, admin | yes | yes | yes | yes |
| Campaign manager | yes | yes | no | no |
| Reviewer, finance, support | no | no | no | no |
| Client, clipper, visitor | published only | no | no | no |

**6. Outside video.** TikTok, Instagram and YouTube allow their official players on other sites. The security headers would name exactly those three player addresses under `frame-src`. The player loads only after the visitor presses play, so nothing is sent to those companies before that. This changes the privacy text, which still needs the legal review.

## Smaller items the preview shows that also needed approval

These appear in the preview with demo data. Everything else on the redrawn screens uses figures and actions the server already has.

| What the preview shows | What the server has today | What it would need |
|---|---|---|
| Clips that play inside the review, client and clipper screens | The address of each post, not a video file | The platforms' official players inside the dashboards (the same three addresses as part 6), or an optional file upload with each clip. Until then a poster and «open on TikTok» do the job |
| Views day by day, split by platform. **Approved and built (D16).** Before that, for campaigns of up to 200 read clips, from readings the person may already see | Dated readings for each clip, and totals by platform | For larger campaigns, one read-only function that adds the readings up by day and platform: read one by one, each is checked for access, which takes seconds on thousands. No new data is collected |
| One work list for the admin, with each item's waiting time | Counts and the oldest date for each queue | One read-only function that lists the items of the existing queues, limited by role exactly as the queues are |
| «Past its target» marks | Nothing. The target hours in the preview are examples | Your target times, as settings |
| Handing a clip or a reading to a teammate | Only support tickets can be handed over | An «assigned to» field on clips and readings, with one command |
| Where in the episode each clip was cut from | Not recorded | Two optional fields when a clip is submitted: start and end second |
| Open campaigns listed for visitors on the homepage. **Approved and built (D16)** | Visible to approved clippers only | One public read with the title, category, rate, platforms and the percentage left. Never the budget in riyals (BR-8.3) |
| A cover picture for a **real** campaign, in the dashboards and on `/campaigns`. **Approved and built (D16)**, as an uploaded image | No picture field. The dashboards show a plain tile with the platform's sign; only the nine demo campaigns, which live in a file, have real covers | One optional field on `campaigns` (the address of a published video, or an uploaded image through the existing upload ticket), who allowed it, and one command to set it |
| Real campaigns in the public market `/campaigns`, in place of the nine demo ones. **Approved and built (D16)** | Visible to approved clippers only | The public read of the row above: title, category, rate, platforms and percentage left. The demo cards show riyals because the owner's brief asks for them; for real campaigns BR-8.3 keeps the amounts private |
| Clips and approved views on the homepage | Not public | Covered by parts 1 to 4, and only with the approval to show each clip |
| Raising the budget of a running campaign, or its end date. Not in the preview: the agency's campaign page carried a note that it would come, and the note is gone since the closed trial's rehearsal of 29 December 2026 | The budget, the fee, the pricing model and the days are fixed once the campaign is approved; prices and limits change with a new version of the instructions. The way today is a second campaign with its own terms | One command that offers the client a larger budget with its own fee and tax, funded and confirmed as the first was, and written to the ledger beside it. The first terms stay as they were for clips already sent |

## Size and order

Migration, commands and tests first; then the admin screen; then the homepage reads from it. The homepage keeps built-in content, so it works if nothing is published. No paid service is needed.

## Your decision on parts 1 to 6

Approve all, approve part 1 to 5 without outside video, or leave the homepage content in code for now.

## A false alarm in the ledger check

Found by the browser tests on 25 December 2026. It has nothing to do with the redesign. **Approved and corrected (D16), migration `0032`.** The text below is the finding as it was written.

- **What happens:** a campaign is approved and funded, then cancelled before it runs. The client gets everything back, the agency's fee included, which is right. From then on the hourly ledger check reports «المصروف من حملة لا يساوي مكافآتها», with a difference equal to the fee.
- **Is any amount wrong?** No. The entries balance and the refund is complete. Only the check is wrong. The harm is that a real difference could hide behind a false one.
- **Cause:** `internal.campaign_returned()` adds up the whole amount returned at settlement, fee included, and `internal.campaign_ledger_spent()` subtracts it from the rewards budget alone.
- **Fix:** in `campaign_ledger_spent()`, subtract only what came back from the campaign's own budget (`campaign_budget`), in one new migration, with a database test for a campaign cancelled before it runs. No stored amount changes.
