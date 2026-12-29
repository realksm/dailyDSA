# dailyDSA style lock

Surface: app shell (laptop tool for ~50 people; phones get a read-only week + lessons view), with an editor/canvas on the problem page.
Mood: **"Streak"** — the daily habit, played loud. Chunky ink outlines with hard offset shadows, a heavy grotesque for headings. Palette **Ultraviolet + Lime**: cool lilac-grey paper, grape ink, ultraviolet as the brand colour, acid lime for the streak. The problem page stays calm (hairline panels, no hard shadows near the editor) so the statement and code still come first.
Source: picked by the user on 2026-11-11 from three previewed directions (A · Puzzle page, B · Console, C · Streak); it replaced the earlier quiet teal look. Palette changed 2026-11-12 from coral on cream (it read as Claude's own colours at first glance) to Ultraviolet + Lime, picked from three previews (A · Cobalt + Signal Yellow, B · Ultraviolet + Lime, C · Ink + Highlighter); shapes, type and layout unchanged. The tokens live in `apps/web/src/styles.css` `:root`; the Streak component rules are at the end of that file.

## Color contract (WCAG, checked with a script)

| token | light | dark |
|---|---|---|
| bg | #f2f0f8 | #110e1b |
| surface | #fcfbff | #1a1628 |
| sunk | #e8e4f3 | #0b0914 |
| text | #1a1430 | #f3f0fc |
| muted | #574f6e | #b0a8c8 |
| line / line-strong | #dcd6eb / #827a9b | #2d2743 / #6d6590 |
| ink (outlines, hard shadows) | #1a1430 | #000000 |
| primary (fill: ultraviolet) | #6a4cff | #6e50ff |
| primary-hover (fill) | #5838f0 | #5a3cf5 |
| primary-soft (fill) | #e6e0ff | #261c52 |
| primary-text (brand-coloured text) | #5230e0 | #bba9ff |
| on-primary | #ffffff | #ffffff |
| accent (fill: lime, streak only) / accent-soft | #c6f432 / #ecfabf | #c6f432 / #263010 |
| on-accent | #1a1430 | #1a1430 |
| ok / bad / warn / info | #176a39 / #b4251d / #935000 / #3a55a0 | #6fdc98 / #ff8a80 / #f5b862 / #9db4f5 |

Always-dark panels (`--pn-*`: the landing's judge section, the auth side panel, the hero code card): bg #1a1430 (#08060f in dark), surface #251d40, sunk #150f27, line #352c54, line-strong #6d6590, text #f3f0fc, muted #b0a8c8, brand text #bba9ff, primary fill #6e50ff; verdicts use the dark-theme tones. `--c-ink` #1a1430 / `--c-paper` #fcfbff are the same in both themes (buttons on the final CTA card, the signup "Day 1" stamp). `--mark` / `--mark-text` style the hero's accent line (`--mark` is a highlighter swipe behind it; transparent in this palette).

`--primary` is a fill colour with white text on it. Anything that is brand-coloured *text* (links, the brand's "DSA", today's day, big stats) uses `--primary-text`. `--accent` (lime) is only for the streak and habit: Today's streak card (accent-soft), solved / review 30-day squares, the landing's week strip and month, the login panel's month. Never put text in lime; ink text goes on top of it (`--on-accent`). Ladder bars and buttons stay `--primary`.
Text-safe (>= 4.5:1, checked with a script): text, muted, primary-text and the four verdict tones on bg, surface, sunk, primary-soft and accent-soft, in both themes (lowest: warn on primary-soft, light, 4.86). Each verdict tone on its own `-soft` badge >= 4.5. on-primary on primary: 5.13 light, 4.94 dark (and on primary-hover, for button hovers). on-accent on accent and every `--pn-*` text pair also pass.
Decorative only: `line` borders. Inputs use `line-strong` instead.
Dark mode: black ink vanishes on the dark surface, so card outlines use `line-strong`, the top bar's rule uses `line`, and today's week cell is outlined in ultraviolet. Hard shadows stay black.
Verdict tones: AC → ok; WA, RE → bad; TLE, MLE, OLE → warn; CE, IE → info. Each tone has a `-soft` background for badges.

## Type

Headings, the brand and big numbers: Bricolage Grotesque 800 (`--display`), letter-spacing −0.035em. UI text: IBM Plex Sans 400/500/600; code, numbers and limits: IBM Plex Mono 400/500. All self-hosted via @fontsource. Body 15px, tables 14px, meta 13px. h1 40px on page heads, 54px for today's title, 34px on the problem page; stat numbers 64px.

## Density and spacing

Scale 4 / 8 / 12 / 16 / 24 / 32 / 48. Cards pad 24px, page gutter 24px, section gap 32px. Radius 9px for controls, 14px for panels, pills (999px) for nav items. Top bar 58px.
Outlines: buttons 2px `--ink`; cards 1.5px `--line-strong`. **Elevation has one meaning (2026-11-12):** the hard shadow (`.card-hero`: 2px ink + `--hard`) marks the one thing on a screen you act on: today's problem on Today, this week's track on Tracks. Every other card is flat. Hover on a clickable card may add a shadow as feedback (track rows, the landing's track cards). Buttons keep their own shadows: large 3px 3px, buttons 2px 2px, small none. On the problem page (`.solve`) buttons drop the shadow and go to 1.5px borders.

## Layout rules (2026-11-11 UI pass)

- One primary button per screen state. Today: the daily until it's solved, then the ladder's next problem.
- Progress is shown as numbered steps or day squares, never thin dashed pills (they turn to noise in dark mode).
- **One status mark (2026-11-13):** solved = a lime square (`--accent`, `--edge` outline), tried = half lime (a run, a submit or a hint taken), not tried = hollow (`line-strong`). `StatusDot` (`components/ui.tsx`), the 30-day squares, ladder numbers (`.ml-n`) and the week's steps (`.ws-n`) all use it; numbered marks show "tried" as a lime band along the bottom so the number stays readable. Green (`--ok`) is for verdicts only.
- The streak card sizes to its content; its key lists only the looks on the grid; the next milestone (3, 7, 14, 30, …) sits under the number.
- The week band's ringed step is always the one its button leads to; the button says "Today's rung: Ladder N · …" for today's rung, "Continue" / "Start" otherwise. Rungs are always "Ladder N" (no "#", no "of 5").
- Problem page: statement/editor split is draggable (28–62 %), the panel under the editor stays folded to its tab bar until opened or until Run/Submit; both sizes are remembered in localStorage. Shortcuts live inside the Run/Submit buttons.
- A Submit result lists only failing tests; passing ones are the coloured squares (hover for time/memory), with "Show all N tests".
- Read-only code (lessons, solutions, submissions) is as tall as the code, 13px, with no inner vertical scrollbar.
- Week views are grids with one column per day (Today: Daily + Ladder rows; admin schedule: one card per week).

## Overlays and controls (2026-11-11)

- `--edge` is the outline of floating things: `--ink` in light, `--line-strong` in dark.
- Never `window.confirm()` / `alert()`: use `useConfirm()` from `components/Confirm.tsx` (one native `<dialog>`: 2px edge, 6px hard shadow, display-type title, Cancel + one action). `danger: true` gives a filled `.btn-bad` (surface text on `--bad`) and starts focus on Cancel.
- Never a native `<select>`: use `components/Select.tsx` (Radix Select). Trigger looks like an input with a chevron; the menu is surface with a 2px edge, 3px hard shadow, `primary-soft` highlight, a `primary-text` check on the chosen item, uppercase group labels.
- Top-bar Log out is a pill like the nav items; hover gives primary-soft fill, edge outline, a 1px lift with a 2px shadow, and the arrow moves 2px.

## Motion

The solve reveal (2026-11-12, `components/SolvedReveal.tsx`): on the first Accepted, a daily's "Pattern hidden" card flips (700ms, slight overshoot, once per problem) to the pattern name and its diagram, and "Today's square is filled" pops a lime square; a ladder problem shows its rung instead. The statement's pattern badge flips in with it. These are the only UI motions over 300ms, earned as a once-a-day moment. Diagrams loop only on screen, in a visible tab and without reduced motion (then they show the last frame). Page changes crossfade 160ms via View Transitions (top bar stays put; skipped under reduced motion).

App-shell track only: buttons lift 1px on hover (shadow grows to 4px) and press flat on click; track cards lift 2px on hover (6px shadow); 120ms ease-out transform/shadow/color/border transitions (drag handles show a 2px primary line on hover/focus/drag), a 160ms fade-in on results, spinners and a skeleton shimmer. All of it collapses under prefers-reduced-motion. No scroll animation. Only transform and opacity animate (2026-11-13): shadows change without a transition, the tab underline is a fixed-width bar scaled with `scaleX` (and jumps under reduced motion), pops start from `scale(0.6)`.

## Assets

Mark (2026-11-12): three day squares stepping up like a ladder, two ultraviolet and the top one lime (today's square), each with a 1.5px outline in `--edge` (ink in light, line-strong in dark, so it doesn't vanish on the dark bar; the favicon switches too), no tile behind them (`apps/web/public/favicon.svg`, `BrandMark` in `components/ui.tsx`). It replaced three bars in a rounded square, which read as an analytics app. No photos or illustrations; this is a tool.

Icons: Lucide everywhere (2026-11-13, replaced Solar), stroke 1.75, via `components/Icon.tsx` reading `src/icons.ts` (generated by `scripts/icons.mjs`; add names there). ISC: the licence notice sits in the generated file; no credit line on the page.

Share image: `public/og.png` (1200×630: the mark, the headline, a week of squares). The server puts APP_URL in front of `/og.png` in index.html.

Pattern diagrams (`components/PatternDiagram.tsx`): one small data-drawn diagram per pattern (two pointers, sliding window, prefix sums, binary search on the answer, monotonic stack, BFS / DFS, simple 1D DP, heaps / top-k), the pattern working on a tiny example frame by frame. Cells use the tokens: idle surface, dead sunk, soft primary-soft, on primary (white text), found accent (lime, ink text). Same diagram on the Tracks rows and feature card, at the top of the lesson ("See it work", step-through), in the solve reveal and on the landing's track cards. New pattern = new entry in `DIAGRAMS`; patterns without one simply show none.

## Phones, theme (2026-11-12, phones reworked 2026-11-13)

At ≤760px (`src/phone.ts`) a signed-in member gets a small read-only app: Today becomes `pages/PhoneHome.tsx` (an info note, the week at a glance on accent-soft: streak, the 7 dailies, the ladder; then this week's lesson as the one hard-shadow card; then earlier lessons as rows). Lesson pages show the ladder without links. Account works (Log out lives there on phones). Every other page shows "Open this on a laptop". The phone top bar has no nav: brand, streak chip, theme, account icon. Phone pages carry `.fluid` (`body:has(.fluid)` lifts the 1024px floor). The top bar has a theme toggle (system → light → dark, `src/theme.ts`, per browser).

## Landing page (2026-11-11)

The one exception to "laptop-only" and "no scroll animation": `apps/web/src/landing/`. Same tokens and fonts (the dark judge section and code card use the `--pn-*` panel tokens); display type goes bigger (hero clamp 48–84px, section h2 clamp 36–60px so the hero stays the loudest, −0.045em), cards are flat (2026-11-13: the hard shadow is for the CTA buttons; track cards get one on hover), and the judge section is always dark (dark-theme tones). Motion there is GSAP + Lenis, all skipped under reduced motion; the one pinned, scrubbed scene is the week (Mon→Sun). Still no photos or illustrations: visuals are the app's own interface (day squares, test squares, verdict badges). Interface icons are Solar via `src/landing/solar.ts`. Section eyebrows: only the dark judge section has one ("The judge"), unnumbered; the numbered "01 · …" eyebrow on every section was a template tell (2026-11-12). The hero's problem card chip turns over from "pattern hidden" to the pattern when the verdict lands; each track card carries its pattern diagram.

Certificate section (2026-12-29): on the sunk ground, the certificate drawing is its one picture; weeks are ultraviolet squares (not lime, which is for solved days). Two track cards in full, the rest compact (name + clue). The closing card holds the invite form on `--surface`, with the primary button.
Certificate story (2026-12-29, replaces the layout above): 12 numbered squares in one line, ultraviolet, week 12 in ink; the final test gets an h2-sized line and a sample test panel; the price comes after the certificate. Ticks and dashes in tables, chevrons on questions.
Landing flow (2026-12-29): day = steps beside one sticky problem screen; tracks = tabs and one panel (no more 2 full + 6 compact cards); order is day, week, tracks, judge, streak, certificate, invite.
