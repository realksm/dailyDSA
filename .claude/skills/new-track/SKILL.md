---
name: new-track
description: Create a complete dailyDSA pattern track — the 5-problem ladder (easy to hard, with 3 hints each), at least 2 weekend problems of the same pattern, the lesson, and the pattern's animated diagram — then validate, check, import, look at it on the site and update the docs. Use when the user asks to create, write or add a track / weekly pattern / ladder (e.g. "make the sliding window track"). For a single daily problem use the daily-problem skill.
---

# Create a track

A track is one DSA pattern taught over a week (PLAN.md §2):
- **Monday:** the lesson goes up.
- **Mon–Fri:** one ladder problem opens per day (#1 … #5).
- **Sat–Sun:** the daily problem is one of the track's **weekend** problems (harder, tag hidden).

A track is finished only when **every piece below exists**. Some of them don't come from the CLI scaffold, so they're easy to miss; the monotonic stack track shipped without its diagram and README entry because of that. The checklist in "Done when" covers all of them.

| Piece | Where | Made by |
|---|---|---|
| Ladder order | `problems/_tracks/<pattern>.yaml` (`ladder:` = 5 slugs, easiest first) | scaffold (§2) |
| Lesson | `problems/_tracks/<pattern>.md` | scaffold outline, written in §4 |
| 5 ladder problems | `problems/<slug>/` with `kind: track`, **no** pool/pattern/position, 3 hints | scaffold, written in §3 |
| ≥ 2 weekend problems | `problems/<slug>/` with `kind: daily`, `pool: weekend`, `pattern: <pattern>` | scaffold, written in §3 |
| Pattern diagram | one entry in `DIAGRAMS`, `apps/web/src/components/PatternDiagram.tsx` | **by hand, §5** |
| Template-test bodies | `packages/cli/test/templates.test.ts`, for any new input/return shape | **by hand, §6** |
| Docs | PROGRESS.md, README.md, `.tastemaker/style-lock.md` | **by hand, §8** |

Where a track shows up on the site, so you know what to look at:
- **Tracks library** (`/tracks`): a row (or this week's feature card) with the diagram and the first **2** spot-it leads.
- **Lesson page** (`/tracks/<pattern>`): "See it work" (the diagram as a step-through), then the lesson, whose `[Ladder n](#ladder-n)` links become "Ladder n · Title".
- **Today**, in the track's week: "This week's pattern" band with the first **3** spot-it leads.
- **Solve reveal**: after a weekend problem's first Accepted, the pattern name and its diagram.
- **Landing page**: a track card (built from git by `apps/web/scripts/landing-tracks.ts`) with the diagram, the **first** spot-it lead as the clue and the 5 ladder titles. It appears once the ladder file, the lesson and all ladder problems exist.

Every one of those diagram spots is guarded by `hasDiagram(slug)`, so a missing diagram fails silently: nothing errors, the picture is just absent.

The finished example is **two-pointers**: `problems/_tracks/two-pointers.{yaml,md}`, the ladder `budget-pairs` → `nearest-readings` → `cable-cars` → `shared-free-time` → `even-stacks`, the weekend problems `exact-gap` and `three-platforms`, and `twoPointers` in `PatternDiagram.tsx`. Read them before starting. The format reference is `problems/README.md` → Tracks.

## 1. Plan the track (show it to the user before writing)

- The pattern slug and display name come from `STARTING_PATTERNS` in `packages/shared/src/problem.ts`. Check PROGRESS.md for tracks that already exist.
- **Check for an agreed plan.** PROGRESS.md → "Next tracks plan" may already list this track's ladder and weekend ideas. Start from it, and say where you depart from it and why.
- **List the pattern's existing daily problems** and don't repeat their core idea in the ladder or weekend:
  ```sh
  grep -l "pattern: <pattern>" problems/*/problem.yaml
  ```
  (The monotonic stack plan's #1 and #2 turned out to repeat the weekday dailies `signal-towers` and `price-span` and had to be replaced.)
- **Ladder, easy → hard, each teaching a different shape of the pattern**, not five variations of one problem.
  - #1 is the pattern in its plainest form.
  - #5 needs a real insight on top of it.
  - Example (two pointers): count pairs from both ends → walk two sorted lists → greedy pairing from both ends → interval lists → running sums from both ends.
- **Weekend problems (≥ 2):** harder than #5, solvable with the pattern but not a copy of a ladder problem, since they test applying it unaided. The tag is hidden on the site, so the statement mustn't name the pattern.
- **Keep it inside this pattern.** Avoid problems that really belong to a neighbouring track (e.g. a window over contents is sliding window, not two pointers).
- **Every problem must be original** and meet the design rules of the daily-problem skill (§1): sizes where naive $O(n^2)$ times out, an intended $O(n)$/$O(n\log n)$, unique answers unless a checker is planned, and input that fits the editor template.
- **Sketch the diagram's example too** (§5): one tiny input that shows the core idea.

Present the plan as a short table: # · slug · one-line task · technique · naive. Add one line for the diagram's example. Then proceed unless the user objects.

## 2. Scaffold everything at once

```sh
pnpm dsa track new <pattern> <s1> <s2> <s3> <s4> <s5> --weekend <w1> <w2>
```

This writes the ladder file, the lesson outline, and every folder from `_template`:
- ladder folders get `kind: track` plus three `TODO:` hints;
- weekend folders get `pool: weekend` and the pattern;
- every folder's refs are already the editor template.

It refuses (before writing anything) if the ladder would exceed 5, if a slug is in another ladder, or if an existing folder doesn't fit.

- **Later changes:** `pnpm dsa track add <pattern> <slug>... [--weekend <slug>...]`.
- **Reorder:** edit the `ladder:` list. It needs no re-validation, but check the lesson's `[Ladder n]` links still point at the right problems.
- **Never** put `pattern:` or `position:` in a track problem's `problem.yaml`.

## 3. Write each problem

For every folder, follow **the daily-problem skill, steps 2–8**: problem.yaml `input:` → statement → gen.py (a unique seed base) → refs regenerated from the template (`node_modules/.bin/tsx packages/cli/src/main.ts template <slug> <lang>`) with only `solve()` filled in → naive.cpp → checker if needed → `pnpm dsa validate <slug>`, with the samples checked by hand.

Ladder problems differ from daily ones in two ways:
- `problem.yaml` keeps `kind: track` and has **no** `pool`, `pattern` or `position`.
- **Hints**, written as `hints:` with three YAML `>-` folded strings, revealed one at a time. The solver already knows the pattern (the track is the pattern), so:
  1. **How the pattern applies here**: what to sort / where the pointers start / what the window is. No algorithm yet.
  2. **What to keep track of**: the state, the indices, the running value.
  3. **The key idea**: the decisive rule (which pointer to move and why, what to add), nearly the algorithm. Mention 64-bit if needed.

Weekend problems are ordinary daily problems (`pool: weekend`, `pattern: <pattern>  # hidden until solved`), with no hints.

Validate each problem as you finish it, not all at the end. Fixing one is cheaper while it's fresh.

## 4. The lesson (`problems/_tracks/<pattern>.md`)

The required structure is checked by the CLI:
- the first line is `# <Title>`;
- then these sections in order: `## How to spot it`, `## Core idea` (with a `### Worked example`), `## Template code`, `## Common mistakes`.

The site draws the practice ladder itself. What a good lesson has (see `two-pointers.md`):

- **How to spot it:** bullets of statement clues → why each points here, plus a "not this pattern" line pointing to the neighbouring track it's confused with.
  - **Every clue bullet starts with a bold lead**, `- **<the clue>** → …`. The site pulls these leads out (`lessonSpotIt` in `packages/shared/src/lesson.ts`): the first one is the landing card's clue, the first two go on the Tracks row, the first three on Today. A bullet without a bold lead is skipped.
  - So **put the most recognisable clues first**, and keep each lead short enough to stand alone (one line on a card).
  - The landing page shows the first lead as plain text: `$…$` maths becomes text, and only `\le \ge \cdot \times \ne \to \log` turn into symbols. Keep that lead to simple maths or none.
- **Core idea:** why the technique is correct (the invariant / what each step rules out), its typical shapes, and its complexity.
  - **Link every rung.** End each shape with `On the ladder: [Ladder 2](#ladder-2), [Ladder 4](#ladder-4).` The lesson page turns these into links to the problems. Each of `#ladder-1` … `#ladder-5` must appear at least once.
- **Worked example:** a small input traced step by step in a Markdown table.
- **Template code** follows strict rules:
  - Each group is C++, Java and Python fences (` ```cpp `, ` ```java `, ` ```python `) one after another, each **exactly a ladder problem's editor template** with `solve()` filled in. The check enforces this.
  - **Solve a different example task**, never a ladder problem's actual answer: keep the ladder problem's input shape but do something else with it. Say in a sentence before the group which ladder problem's template it uses and what the example task is.
  - One or two groups, showing the main shapes of the pattern.
  - **Keep every line you write ≤ ~70 characters**: the lesson's code viewer cuts longer lines. Put explanations on their own comment lines.
- **Common mistakes:** concrete pitfalls such as off-by-one, `<` vs `<=`, overflow, ties/duplicates, and loops that never advance.
- **No em dashes** in the lesson or statements (house style, see `.tastemaker/style-lock.md`); use a colon or a full stop.

**Building the template code.** Generate each template with `node_modules/.bin/tsx packages/cli/src/main.ts template <ladder-slug> <lang>` and replace the `// your code here` (+ `return 0;`) with the example body.

**Run the example code before shipping**, since no test judges it. Copy the three files into the judge container and run them on a small input with a known answer:

```sh
MSYS_NO_PATHCONV=1 docker exec dailydsa-judge-1 mkdir -p /tmp/lesson-<pattern>
MSYS_NO_PATHCONV=1 docker cp Main.cpp dailydsa-judge-1:/tmp/lesson-<pattern>/   # also Main.java, Main.py
MSYS_NO_PATHCONV=1 docker exec dailydsa-judge-1 sh -c 'cd /tmp/lesson-<pattern> && g++ -O2 -o m Main.cpp && javac -d . Main.java && echo "<input>" | ./m && echo "<input>" | java Main && echo "<input>" | python3 Main.py'
```

Don't put `rm -rf` inside the `sh -c` script; Claude Code's safety check blocks it. Use a fresh directory name instead.

## 5. The pattern diagram (required)

Add one entry to `DIAGRAMS` in `apps/web/src/components/PatternDiagram.tsx`, keyed by the pattern slug exactly (`"monotonic-stack": monotonicStack`). The existing five are the models; `monotonicStack` is the most data-driven one.

- **The example:** tiny (6–12 values) and showing the pattern's core move, in about 5–10 frames. Include the moment that makes the pattern worth it (for monotonic stack, an arrival that pops several elements at once).
- **Frames computed from the data** where possible: a small simulation in an IIFE that pushes a frame per step, rather than hand-typed states. Then changing the example can't make the frames wrong.
- **Captions** per frame, built from the frame: what happens and why, in one sentence (`3 is bigger than 1 and 2 on top: their next greater is 3. Pop.`). The last frame states the result and the cost (why it beats brute force). Same house style: no em dashes.
- **`summary`:** one sentence for screen readers describing the whole animation.
- **Drawing:** reuse `Cell` (tones `idle` / `dead` / `soft` / `on` / `found` / `blank`) and `Ptr`. Size it to `w` ≈ 300–320 and `h` ≈ 70–84 so it fits the 340px track row and the 250px reveal. A new shape gets a small `.pd-*` rule in `apps/web/src/styles.css` next to the other `.pd-*` rules, **colours from tokens only** (`--line-strong`, `--primary`, …) so dark mode works. Motion stays transform/colour only; the component handles looping, reduced motion and the step-through.
- **Look at every frame, in light and dark.** Render the frames to a static page and screenshot it:
  1. Make a temporary folder `apps/web/src/__tmp/` (it must be inside `apps/web` so the imports resolve). Copy `PatternDiagram.tsx` into it as `pd.tsx` with `export { DIAGRAMS };` appended.
  2. Write `render.tsx` next to it. It maps `d.frames` through `renderToStaticMarkup(<>{d.draw(s, i)}</>)` inside `<figure class="pd"><svg viewBox="0 0 w h">…</svg><figcaption class="pd-cap">caption</figcaption></figure>`. It inlines `../styles.css` and writes one page with `<html data-theme="light">` and one with `"dark"` into the scratchpad, using `body { background: var(--bg) }` and a 3-column grid of 340px.
  3. Run it with `node_modules/.bin/tsx --tsconfig apps/web/tsconfig.json apps/web/src/__tmp/render.tsx <scratchpad>`, then **delete `apps/web/src/__tmp/`**.
  4. Screenshot both pages with the Playwright Chromium (`~/AppData/Local/ms-playwright/chromium-*/chrome-win64/chrome.exe --headless=new --hide-scrollbars --force-device-scale-factor=1.5 --window-size=1120,560 --screenshot=<png> file:///<html>`). Read the PNGs.
  5. Check that nothing overlaps or is clipped, that the tones read clearly in both themes, and that each caption matches its picture.

## 6. Check, test, import

```sh
pnpm dsa track check <pattern>     # must end "✔ ready": ladder 5/5, all valid, no TODO hints, weekend ≥ 2, lesson ok
pnpm typecheck && pnpm test        # also covers the diagram (web typecheck) and the landing-tracks build script
pnpm web:build                     # the landing page builds its track cards from problems/ at this point
pnpm dsa track import <pattern>    # ladder + weekend problems, ladder order, lesson → dev DB
pnpm dsa list
```

- Fix every `✘` error **and** every `⚠` warning (not validated, `TODO:` hints, ladder < 5, weekend < 2) before calling the track done.
- If a new input shape or return type appeared, add it to `BODIES` in `packages/cli/test/templates.test.ts` (daily-problem skill §9).
- The dev stack needs Docker running (see the memory notes on the dev environment).

**Don't schedule the track.** Choosing its week is the admin's job on the site (Admin → Schedule), and the API only allows future weeks.

## 7. Look at it on the site (required)

Start the server on a free port (`PORT=3007 pnpm server` in the background) after `pnpm web:build`, sign in as an admin, and check in headless Chromium, light and dark. The memory notes describe the setup: `playwright-core` in the scratchpad plus the installed `chromium_headless_shell`.

- `/tracks/<pattern>`: "See it work" shows the diagram, and its back / play / next buttons step through it. The lesson's table, KaTeX and language tabs render, no code line is cut off, and the `Ladder n` links read "Ladder n · Title".
- `/tracks`: the track's row has the diagram and two spot-it leads.
- The landing page (signed out, `/`): the track has a card with the diagram, the clue and five ladder titles.

Stop the server afterwards, including its node child process on the port.

## 8. Docs and commit

- **PROGRESS.md:**
  - "Problems so far": one row per new problem (ladder position or weekend, one-line idea);
  - the step/status table (step 6: the track count and list) and the bank counts in "Next up";
  - "Next tracks plan": mark this track done with the date and any departures from the plan;
  - the "Diagrams for the next patterns" line under Next up: drop this pattern;
  - Decisions, if anything new was decided;
  - a session-log entry.
- **README.md:** under Features → Tracks, add the track to "Tracks so far" and update the counts (ladder / weekend / weekday dailies). Update the track count in "Status" too. Count with:
  ```sh
  for f in problems/*/problem.yaml; do grep -h "^kind: track\|^pool:" "$f"; done | sort | uniq -c
  ```
- **`.tastemaker/style-lock.md`:** add the pattern to the diagram list in the "Pattern diagrams" paragraph.
- `problems/README.md` and PLAN.md: only if the process itself changed.
- **Commit** the ladder file, the lesson, all problem folders (with `validation.json`), the diagram, any test or style changes, and the docs together. Leave unrelated files such as `.openidea/settings.toml` out. **No Claude co-author or attribution line**: the message ends with its own text. Check with `git log -1 --format=%B`.

## Done when

Every box holds. Run this check with `p=<pattern>` and `name="<Display name>"`. It prints only the problems it finds:

```sh
grep -q "\"$p\": " apps/web/src/components/PatternDiagram.tsx || echo "no DIAGRAMS entry"
for n in 1 2 3 4 5; do grep -q "#ladder-$n)" problems/_tracks/$p.md || echo "lesson doesn't link Ladder $n"; done
[ "$(sed -n '/^## How to spot it/,/^## /p' problems/_tracks/$p.md | grep -c '^- \*\*')" -ge 3 ] || echo "fewer than 3 bold spot-it leads"
grep -qi "$name" README.md || echo "README doesn't list the track"
grep -qi "$name" .tastemaker/style-lock.md || echo "style lock doesn't list the diagram"
grep -q "—" problems/_tracks/$p.md && echo "em dash in the lesson"
```

- [ ] `pnpm dsa track check <pattern>` says ready with no warnings.
- [ ] `pnpm typecheck`, `pnpm test` and `pnpm web:build` pass.
- [ ] The track is imported into the dev DB.
- [ ] The lesson code was run in all three languages.
- [ ] The `DIAGRAMS` entry exists and every frame was looked at in light and dark.
- [ ] The lesson page, the Tracks row and the landing card were looked at on the running site.
- [ ] PROGRESS.md, README.md and the style lock are updated.
- [ ] Everything is committed, with no Claude attribution.
