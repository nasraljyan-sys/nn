# Proposal: homepage content without code changes

**Status: proposal only. Nothing here is built.** The preview's «Homepage content» screen (`#admin-content`) keeps its changes in the browser's memory.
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

## Smaller items the preview shows that also need approval

These appear in the preview with demo data. Each needs a small server addition before phase 3 can build it for real.

@@ITEMS@@

## Size and order

Migration, commands and tests first; then the admin screen; then the homepage reads from it. The homepage keeps built-in content, so it works if nothing is published. No paid service is needed.

## Your decision

Approve all, approve part 1 to 5 without outside video, or leave the homepage content in code for now.
