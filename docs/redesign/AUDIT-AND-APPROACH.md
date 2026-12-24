# Redesign: audit, approach and what is needed from you

Phase 1 and 2 of the redesign. The interactive preview is `platform/redesign/`; the running platform in `platform/app/` is untouched.

## What was weak

Looked at 27 screens of the running app at 1440 and 390 pixels wide.

1. **No video anywhere.** A platform about short clips showed links and text.
2. **One layout for everything.** The same blue slab over white cards on every screen, with 28 to 36 px corners.
3. **The homepage never showed the model.** 17 near-identical cards; nothing that shows one episode turning into many clips.
4. **Advertiser home:** 4,074 px long on a phone, clips shown as raw links, no trend, no filter or sort.
5. **Clipper cards** without a picture, without an estimate, without when the money becomes available.
6. **Admin:** 21 menu items without groups, 14 equal boxes, a review page without a player and with the decision buttons below the fold.
7. **Phones** got the desktop stacked in one column.

## How the three skills are used

| Skill | Used for | Limit kept |
|---|---|---|
| GSAP (core, React, ScrollTrigger, timeline, performance) | The six-step scroll story, the hero entrance, sections arriving once | Transform and opacity only; everything is cleaned up when leaving the page |
| Lenis | Smooth wheel scrolling on the homepage | Mouse and trackpad only. Off on phones, in dashboards, and under reduced motion |
| React Bits | Patterns for the clip carousel, counting numbers, stacked media and button feedback | Rewritten for this design. Its letter-by-letter text effects are not used: they break joined Arabic letters |

**Where it departs from the approved rule.** `DESIGN-SYSTEM.md` §5 forbids smooth scrolling and repeating motion. Your brief asks for scroll-driven motion, so on the homepage only: (1) smooth wheel scrolling, (2) a story whose steps change as you scroll, (3) clips that play and repeat. The dashboards keep the old rule except for clips. The motion switch in the preview bar shows the page without all three. If you approve, §5 is changed for the public site; until then it stands.

## What was kept

Colors, the primary blue, Zain and Noto Sans Arabic, the mark, all business rules, all permissions. Amounts are whole halalas through the platform's own `lib/money.ts`; colors come from the platform's own `app/globals.css`. Changed: type sizes and weights, spacing, tighter corners (6 to 20 px), layouts.

The name follows your brief: «لقطة / Laqta». The running platform still says «Clip Mode». It is one constant (`BRAND` in `src/app/state.tsx`).

## Reference sites: read, not seen

The workspace cannot open these six sites in a browser, so **only their page text was read**: section order, wording, buttons, forms, what is and is not offered. Colors, layout, motion and phone behaviour were not seen, and nothing here is based on them.

| Read in the text | Taken from it |
|---|---|
| Clipping and reward sites split brands and clippers early, each with its own button | Two buttons in the hero, two views of the calculator |
| Finished clips come right after the opening | Hero made of clips; the clip showcase follows the story |
| Verified views are the main promise, often without saying how they are verified | A clip whose number can be followed: readings, source, rate, reward |
| None of the pages read offered a working budget or reward calculator, or campaign filters | Both are on the homepage |
| Several show earnings without a period or a condition; some counters read zero without scripts | No earnings claims; every example says «demo data»; numbers are in the page before any motion |

## What is needed from you

The clips in the preview are **temporary 3D scenes made for it** with free software, at no cost. Their sound is a simple original loop. They are not campaigns, and the names, numbers and accounts are invented and labelled as demo data.

1. **8 to 12 finished vertical clips** (1080 × 1920, MP4, 10 to 45 seconds) from campaigns you may show, from at least three fields. With sound.
2. For each clip: the original post's address, the account to credit, and **written permission** to show it from the content's owner and the clipper.
3. **One long episode** or part of one (1920 × 1080, 5 minutes is enough), and the clips cut from it. It drives the scroll story and the before and after.
4. Poster pictures if you have better ones than a frame of the clip.
5. The final name, and the contact details and commercial registration number for the footer.
6. Approved real campaign figures, only if you want them on the homepage. Otherwise it stays without any.

## What was checked, on the built preview

24 December 2026, in Chromium inside the workspace. Laboratory readings, not measurements from real visitors or real phones.

| Check | Result |
|---|---|
| 28 screens × 390, 820 and 1440 px × Arabic and English (168 views) | No sideways scrolling, no console errors, no failed requests, no WCAG 2.2 AA violation that axe can detect |
| Keyboard alone, 9 main screens and 2 dialogs | Every stop named, visible and ringed; dialogs hold focus, close with Escape and give focus back |
| Video | One clip at a time, muted, only in view; poster and a working button when autoplay is refused; a message when the file is missing |
| LCP on 5 main pages, phone size with a 4× slower processor and 10 Mbps | 0.9 to 1.0 s (target 2.5 s) |
| CLS on the same pages, phone and laptop size | 0.08 or less (target 0.1) |
| Slowest reaction to the taps the script made | 96 ms (target 200 ms) |

Not checked: a screen reader with a person, Safari or Firefox, a real phone.

## Limits of the preview

- Everything runs on demo data in the browser. Nothing is sent, saved or paid.
- TikTok, Instagram and YouTube players are built, but the private preview page blocks outside players, so there they open the original post instead.
- Each dashboard has its own demo state: a clip accepted in the admin panel does not change in the clipper's.
- New server features are listed separately in `BACKEND-PROPOSAL.md` and are not built.
