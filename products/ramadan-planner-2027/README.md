# Ramadan Planner 1448 AH / 2027: Arabic & English (printable)

This is the quick-test version of the #1 product from `research/etsy-autocomplete-saudi/REPORT.md`.

## Files to sell (instant download)
- `dist/Ramadan-Planner-2027-Arabic-English-A4.pdf`: 13 pages, A4
- `dist/Ramadan-Planner-2027-Arabic-English-US-Letter.pdf`: 13 pages, US Letter

## Pages
1. Cover
2. How to use + contents
3. Ramadan at a glance: 30 days, with the last ten and the odd nights marked
4. My Ramadan goals: worship, Quran, habits, family, du'a list
5. Daily page, to print 30 times: prayers, Quran, dhikr & water, top 3, meals, good deed, du'a, gratitude, reflection
6. Quran khatam tracker: 30 juz' × 8 quarter-hizb boxes
7. 30 good deeds
8. Fasting & charity: fasting tracker, qada' days, sadaqah log, Zakat al-Fitr
9. Weekly meal planner + shopping list, to print 4 times
10. Iftar hosting planner, with the du'a for breaking the fast
11. The last ten nights, with the du'a for Laylat al-Qadr
12. Eid preparation checklist + Eidiyah list + Eid visits
13. Ramadan reflection + six days of Shawwal

No Gregorian dates are printed, because the start of Ramadan depends on the moon sighting. The buyer writes them in.

## Rebuild after editing `planner.html`
```bash
npm install
node build.cjs
```
The build fails if any text or box overflows its page, in either paper size.

## Fonts
Amiri, Cormorant Garamond, IBM Plex Sans and IBM Plex Sans Arabic, installed from npm (`@fontsource/*`). All are under the SIL Open Font License, which allows embedding in a commercial PDF. All the artwork (arch, lanterns, crescent, stars) is original SVG drawn in `planner.html`.
