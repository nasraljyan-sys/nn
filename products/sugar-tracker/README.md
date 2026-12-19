# دفتر متابعة السكر: Arabic Blood Sugar Tracker (test version)

The #1 product from the Amazon.sa autocomplete research (`research/`), built as a quick test.

## Files

| File | What it is |
| --- | --- |
| `output/sugar-tracker-30-days.pdf` | Paid product: 23 A4 pages (cover, my info, how to use, 30 daily pages, 4 weekly summaries, 30-day summary, readings chart, doctor visit) |
| `output/sugar-tracker-free-7-days.pdf` | Free lead magnet: 8 pages (cover, my info, how to use, days 1–7, week 1 summary, upgrade page) |
| `previews/*.png` | Page images for a store listing or social posts |
| `research/` | The Amazon.sa autocomplete report and the raw query/suggestion data |
| `build.mjs` | Generates both PDFs and the previews |
| `fonts/` | IBM Plex Sans Arabic + Noto Kufi Arabic (SIL Open Font License, licenses included) |

## Rebuild / change the store link

The free sample's last page says «ضع رابط متجرك هنا» (put your store link here) until you set your link:

```bash
STORE_URL="https://your-store.com/sugar-tracker" node build.mjs
```

Needs Node and Playwright with Chromium. All wording, slots and colors are in `build.mjs`.

## Before you sell

- Have a licensed professional (for example a diabetes educator or dietitian) review the wording, especially the "my info" page (hypo signs, doctor questions).
- The tracker deliberately gives **no target numbers and no dosing advice**. Targets and the hypo plan are filled in by the user's doctor.
- Print test: print a few pages at home (A4, "actual size") and write in it with a pen to check box sizes.
