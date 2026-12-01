# DESIGN.md: Mohammad Hamza, "The Trace"

Binding design document for the redesign of erhamza.tech. Inputs: `01-concepts.md` (concept B
won), `02-architecture.md` (engine port, budgets, keep/delete), `03-content.md` (copy, IA,
guardrails). Where this file and 03-content.md disagree on copy, **03-content.md wins**. Where
this file and 02-architecture.md disagree on a number, **this file wins** (it is newer and
re-checked the loader and font budgets).

Stack: existing Vite 6 + React 19 + react-router 7 + build-time prerender. Add `gsap`, `lenis`,
`ogl`. Styling moves to plain CSS with tokens (Tailwind is removed; see the implementation plan).

Audience: freelance clients first, hiring teams second. Done bar: every blind critic score of 8
or higher, zero audit FAILs, throttled mobile LCP under 2.5 s, CLS under 0.05.

---

## 1. Brief

- **Subject:** Mohammad Hamza, senior frontend engineer, India, remote. Freelance since
  January 2026. 6+ years. 18 projects (count derived from `PROJECTS.length`, never typed).
- **Job of the site:** get freelance enquiries ("Start a project"), then hiring interest
  ("Hiring? Read the résumé", falling back to "Hiring? See my LinkedIn" until the phone-free
  PDF exists).
- **Assets:** 12 real captures (`public/projects/<slug>/hero-640|1280.(avif|webp)`, 16:10);
  6 projects with no capture (ERPNext, Unified Trading CRM, NFT Marketplace, Trading Desk and
  Multi-sig, Agent Workflows, BookEase). No portrait yet. No testimonials.
- **Assumptions (placeholders, `placeholder: true` in content):** status line, reply time,
  hours overlap, résumé link, portrait, NAVIG / Lammle's / Solyn case notes.

---

## 2. Concept Card

```
Idea:        Hamza's career drawn as a performance trace: roles and projects are bars on a
             time axis, each bar a slit through the real screenshot, measured against the
             6.94 ms frame he hit on NAVIG.
Metaphor:    the browser profiler's flame chart and network waterfall (time axis, nested spans,
             call stacks, a frame budget line, dropped frames).
Signature:   "Zoom the trace": a pinned OGL scene of screenshot-textured bars with a fisheye
             focus (pointer on desktop, scroll playhead on phone); click a bar and it grows into
             the case-study hero. Recipes: webgl.md module with a custom `traceFragment`
             (crop + slit-scan + duotone-to-color + span reveal), motion.md shared-element
             transition, patterns.md sticky stage + driver module (one `focus` value).
Emotion:     precision with a pulse. Within 3 s: a name, "3D websites, Shopify checkouts and web
             apps", and a beautiful instrument made of real work.
Motion verb: extend like a span: grow from a fixed start edge to full length, then settle.
             Nothing fades in from nowhere.
Screenshot:  the full trace on trace paper, one bar blown open into a window on a live project,
             the red 6.94 ms tick on the frame meter, year ticks in tabular figures.
```

Where the red budget line lives (decided here, it was ambiguous in 01): the career trace runs
on a **years** axis, so a millisecond line drawn across it would be fake data. The 6.94 ms line
appears only where the axis really is milliseconds: (a) the live frame meter in the hero,
(b) NAVIG's annotation flag on its bar ("144 FPS = 6.94 ms per frame"), (c) the NAVIG case
page, (d) the 404 "dropped frame" chart. Everywhere else red is the focus ring and nothing else.

---

## 3. Palette (by role)

Reference world: Chrome DevTools Performance panel printed on pale trace paper; the colors of
the work come only from the screenshots inside the bars.

| Token | Hex | Role | Contrast (measured) |
|---|---|---|---|
| `--c-bg` (trace paper) | `#F3F4F2` | ground of every page | |
| `--c-fg` (ink) | `#0C0D10` | all text, bars outlines, CTA fill | 17.61:1 on paper |
| `--c-muted` | `#596069` | secondary text, meta, ruler labels | 5.76:1 on paper (AA body) |
| `--c-line` | `rgb(12 13 16 / 0.12)` | hairlines, year grid, lane separators | decorative |
| `--c-line-strong` | `rgb(12 13 16 / 0.24)` | dashed "next" bar outline, inline-link band | decorative, 3:1 not required |
| `--c-budget` (red) | `#E2321D` | 6.94 ms line and tick, 404 bar, **focus ring** | 4.04:1 on paper, 4.36:1 on ink (non-text 3:1 passes) |
| `--c-budget-text` | `#C42A17` | the only red **text**: "6.94 ms" label at 12 to 13 px | 5.16:1 on paper |
| `--c-curtain` | `#0C0D10` | page transition panel, loader ground, footer finale ground | |
| `--c-muted-inv` | `#9AA0A8` | muted text on ink (loader, footer) | 7.37:1 on ink |

Rules:
- Pure white and pure black are not used. Selection: `background: var(--c-fg); color: var(--c-bg)`.
- Dark tone is section-local, never scroll-driven: `[data-tone="ink"]` re-declares
  `--c-bg: #0C0D10; --c-fg: #F3F4F2; --c-muted: #9AA0A8; --c-line: rgb(243 244 242 / 0.14)`.
  Used by: loader, curtain, footer finale. All text inside reads tokens, so it follows.
- Red is never decoration: not in hovers, not in headings, not in the CTA.
- `<meta name="theme-color" content="#F3F4F2">`.
- Scrollbar: native (no styling). The GL canvas never sits under text without a DOM ground.

---

## 4. Type system

### Families and sources

| Role | Family | Source | Files shipped |
|---|---|---|---|
| Display + text + UI (all words) | **Archivo** variable (axes `wght` 100 to 900, `wdth` 62 to 125) | Google Fonts, OFL; npm `@fontsource-variable/archivo@5.3.0`, file `files/archivo-latin-wdth-normal.woff2` (90,104 bytes, both axes) | one subset file, preloaded |
| Numbers only (years, ms, counts, durations, percentages) | **Martian Mono** 400 | Google Fonts, OFL; npm `@fontsource/martian-mono@5.3.0`, `files/martian-mono-latin-400-normal.woff2` (10,352 bytes) | one subset file, not preloaded |

Never mono for labels, nav, buttons or captions. Mono appears only around a real number
("6.94 ms", "2026", "25,000+", "1,500+", "35%"). The unit word stays in mono with its number.

**Subsetting (build step, committed output):** `scripts/build-fonts.mjs` runs `subset-font`
(already a devDependency) to produce:
- `src/assets/fonts/archivo-var.woff2`: text = U+0020 to U+007E plus `’‘“”…×é·•` and U+00A0;
  `variationAxes: { wdth: { min: 75, max: 125 }, wght: { min: 400, max: 800 } }`. Target
  60 KB or less. If the installed `subset-font` rejects `variationAxes`, subset glyphs only
  (keep full axes) and accept up to 90 KB.
- `src/assets/fonts/martian-mono-400.woff2`: text = `0123456789.,:+%×/ -msFPSKB` and U+00A0 (numbers plus the
  units that travel with them: ms, FPS, KB).
  Target under 6 KB.

`@font-face` in `src/styles/fonts.css`:
```css
@font-face { font-family: 'Archivo'; src: url('../assets/fonts/archivo-var.woff2') format('woff2-variations');
  font-weight: 400 800; font-stretch: 75% 125%; font-display: swap; }
@font-face { font-family: 'Martian Mono'; src: url('../assets/fonts/martian-mono-400.woff2') format('woff2');
  font-weight: 400; font-display: swap; }
```
Fallbacks with metric overrides through `fontaine` (`Archivo` -> Arial, `Martian Mono` ->
`Courier New`), so the swap causes no layout shift. Prerender preloads exactly one font: the
regex in `scripts/prerender.mjs` becomes `/archivo-var-.*\.woff2$/`.

Tokens:
```css
--f-display: 'Archivo', 'Archivo Fallback', Arial, sans-serif;
--f-body:    'Archivo', 'Archivo Fallback', Arial, sans-serif;
--f-num:     'Martian Mono', 'Martian Mono Fallback', 'Courier New', monospace;
```
Width and weight are set with `font-stretch` and `font-weight` (not raw
`font-variation-settings`) everywhere except the animated name.

### Fluid scale (min at 375 px, max at 1440 px)

| Token | Value | Family settings | Leading | Tracking |
|---|---|---|---|---|
| `--t-name` | `clamp(3.25rem, 15cqi, 15rem)` (container = hero stage) | Archivo wdth 125, wght 800 | 0.86 | -0.035em |
| `--t-xl` | `clamp(2.5rem, 1.2rem + 5.4vw, 6.5rem)` | wdth 112, wght 750 | 0.95 | -0.03em |
| `--t-l` | `clamp(1.625rem, 1.2rem + 1.9vw, 2.875rem)` | wdth 100, wght 600 | 1.08 | -0.02em |
| `--t-m` | `clamp(1.1875rem, 1.05rem + 0.6vw, 1.5rem)` | wdth 100, wght 500 | 1.3 | -0.01em |
| `--t-body` | `clamp(1rem, 0.95rem + 0.2vw, 1.125rem)` | wdth 100, wght 400 | 1.55 | 0 |
| `--t-s` | `0.875rem` (14 px) | wdth 100, wght 500 | 1.4 | 0.005em |
| `--t-xs` | `0.8125rem` (13 px) | wdth 100, wght 500 | 1.35 | 0.01em |
| `--t-num` | `0.75rem` (12 px) | Martian Mono 400, `tabular-nums` | 1.3 | 0 |

- Body measure `max-width: 62ch`. Body 16 to 18 px, never smaller.
- Sentence case everywhere. No uppercase eyebrows. No tracked caps.
- Name: two lines by design ("Mohammad" / "Hamza"), `white-space: nowrap` per line,
  `margin-left: -0.055em` optical alignment to column 1, `text-wrap: nowrap`.
- Typographic characters: ’ “ ” × …; `&nbsp;` between number and unit ("6.94&nbsp;ms",
  "144&nbsp;FPS"); `font-variant-numeric: tabular-nums` on every number.
- Ranges in visible copy are written "2025 to 2026", "30 to 50%". Any source field with an en
  dash is reformatted at render time by `formatRange()` in `src/content/format.ts`.

### Width-axis animation: cost and fallback (open item from 01, resolved)

- Cost: animating `font-stretch`/`wdth` is **not** compositor-only. Each frame re-shapes the
  glyphs and repaints the element (text layout plus paint, roughly proportional to glyph count
  and pixel area). For the 13-glyph name at about 220 px it measured as cheap on desktop in
  comparable builds (under 1 ms per frame), but it is a paint of a very large area, and if the
  box size changed it would also move siblings and count as **CLS** (scroll is not user input).
- Rules that make it safe:
  1. Only the name animates `wdth`. Nothing else, ever.
  2. Each name line is a `span.name__line` inside a box with a fixed size: `display: block;
     height: 0.86em; width: 100%; overflow: clip; contain: layout paint;`. The text may get
     narrower inside the box; the box never changes, so no element moves.
  3. When it runs: the intro (wdth 75 -> 125 over 1.1 s, `span` ease, once) and the hero
     scroll-out (125 -> 100 scrubbed while the hero block leaves, p 0 to 0.18 of the stage).
     Never on idle, never on pointer.
  4. Animate with `gsap.to(line, { '--wdth': n })` and CSS
     `font-variation-settings: 'wdth' var(--wdth), 'wght' 800`; register `--wdth` with
     `@property --wdth { syntax: '<number>'; inherits: true; initial-value: 125; }`.
- Fallback A (phones, `max-width: 767px`): no scrubbed width change; intro only.
- Fallback B (any frame-rate drop): `motion/name.ts` samples `gsap.ticker.deltaRatio()` during
  the intro; if the median delta ratio exceeds 1.4 (below about 43 fps on 60 Hz), it jumps the
  name to wdth 125 and replaces the scroll-out width scrub with a cheaper alternative:
  `clipPath` of each line from `inset(0 0 0 0)` to `inset(0 0 100% 0)` (the line retracts
  upward, still the span verb; clip-path on a fixed box is paint-only, no glyph re-shaping).
- Reduced motion / no JS: static wdth 125, no animation.

---

## 5. Grid and rhythm

- Desktop (>= 1024 px): 12 columns, `--gutter: clamp(1rem, 0.6rem + 1.6vw, 2.5rem)`, outer
  margin = gutter, `max-width: none` (full bleed, the trace wants the width). At 1920 px and
  above, text blocks cap at `max-width: 1600px` centred; the trace stays full width.
- Tablet (768 to 1023 px): 8 columns. Phone (< 768 px): 4 columns, gutter 16 px, outer margin
  16 px.
- **Hang lines:** every text block starts on column 1, 5 or 9 (desktop), 1 or 3 (phone).
  Nothing starts anywhere else.
- **Time axis rule:** anything that represents time is positioned by the axis
  (`x = (t - t0) / (t1 - t0)`), never by the grid. Text that labels a bar starts at the bar's
  start edge (left).
- Unit `--u: clamp(0.5rem, 0.35rem + 0.6vw, 1rem)`. Section rhythm moods:
  tight `8u`, normal `16u`, airy `28u`, full `100svh`. Assignment per section is in section 8.
- Header height `--header-h: 64px` desktop, `56px` phone. A safe zone: no image or GL plane ever
  sits under the header band.

## 6. Shape rule

**Spans are rectangles.** `--radius: 0` for every element: bars, buttons, inputs, cookie panel,
focus ring, images. No pills, no circles, no shadows. Depth is shown by nesting (indent) and
hairlines, like a call stack. The only non-rectangular mark is the 1 px start-edge tick at the
left end of every bar.

---

## 7. Motion language

### Eases (one family)

| Name | GSAP | CSS | Use |
|---|---|---|---|
| `span` | `CustomEase.create('span', 'M0,0 C0.22,1 0.36,1 1,1')` | `cubic-bezier(0.22, 1, 0.36, 1)` | every extend: reveals, bars, fills, underlines |
| `inOut` (engine `ease.inOut`) | `expo.inOut` | `cubic-bezier(0.87, 0, 0.13, 1)` | curtain, shared element, loader exit |
| `soft` (engine `ease.soft`) | `power3.out` | `cubic-bezier(0.165, 0.84, 0.44, 1)` | hover returns, small state changes |

Register `span` once in `src/motion/setup.ts`; expose `--ease-span`, `--ease-inout`,
`--ease-soft` in tokens.

### Durations

| Thing | Duration | Stagger |
|---|---|---|
| Hover in / out | 0.35 s / 0.3 s | letters 0, items 0.03 s |
| Text line reveal (`data-split="lines"`, clip from left) | 0.9 s | 0.06 s |
| Block reveal (`data-reveal="span"`) | 1.0 s | 0.05 s |
| Image span reveal (GL `uReveal`) | 1.2 s | 0.04 s along time order |
| Page transition | 0.8 s leave, 0.8 s enter | |
| Shared element (bar -> case hero) | 0.9 s | |
| Loader | progress 0.9 s floor, 1.9 s cap; exit 0.7 s; total <= 2.6 s | |
| Fisheye follow (pointer) | lerp factor `1 - 0.88^deltaRatio` per tick | |

### The motion verb in practice

- Every entrance is `clip-path: inset(0 100% 0 0)` -> `inset(0 0 0 0)` (left start edge) or
  `scaleX: 0 -> 1` with `transform-origin: left`. No `y` fade-ups, no opacity-only fades for
  content (opacity is allowed only for the ghost hand-off and the 300 ms repeat-visit loader).
- Engine change: `reveal.ts` gains `data-reveal="span"` (from `clipPath: 'inset(0% 100% 0% 0%)'`
  to `'inset(0% 0% 0% 0%)'`, 1.0 s, `span`), and split lines reveal by clip from the left
  (`clipPath` per line from `inset(0 100% -0.1em 0)`), not by `yPercent`.
- Exits retract toward the end edge (right) or up; a span never shrinks back toward its start
  except a hover returning to rest.
- Big moves slow (the trace zoom, curtain), small moves quick (underlines 0.35 s).

### Idle state (decided: the page is alive at rest)

The trace breathes: when the pointer has not moved for 2 s (desktop) or always (phone, on the
focused row only), `focusT` drifts by `0.06 * sin(idle.t * 0.35)` years around its current
value and the lens strength `lens` by `0.08 * sin(idle.t * 0.5)`. The live frame meter updates
4 times a second. Both run on `gsap.ticker`, pause when the stage is off screen
(ScrollTrigger `onToggle`) and stay at zero under reduced motion. The 404 bar's end edge
breathes by 2 px (`sin(idle.t * 0.8)`). No other idle motion exists.

---

## 8. Composition plan (home, then inner pages)

Layout family per section (each at most once per page):

| # | Section | Family | Rhythm |
|---|---|---|---|
| 1 | Hero (inside the trace stage) | **Poster** (name as image) | full |
| 2 | Selected work, "Zoom the trace" | **Index as concept**: pinned flame chart (sticky stage) | full, 360svh of scroll |
| 3 | All projects link row | **Statement** (one line, t-l) | tight |
| 4 | What I build | **Index list** (5 full-width rows) | normal |
| 5 | About | **Asymmetric pair** (statement left, bio and how-I-work right) | airy |
| 6 | Experience | **Data / facts** as a network waterfall | normal |
| 7 | Contact | **Split frame** (two paths, a strong vertical rule) | airy |
| 8 | Footer | **Footer as finale** (ink tone, giant name) | full |

### 8.1 Header (all pages)

```
desktop
+--------------------------------------------------------------------------------+
| [HamzaMark]                                               Work   About  Contact |  64px, fixed
+--------------------------------------------------------------------------------+
phone
| [HamzaMark]                                                             Menu    |  56px
```
- Mark links home (`aria-label="Mohammad Hamza, home"`). Nav: Work -> `/projects`,
  About -> `/#about`, Contact -> `/#contact`. Current page: timing bar stays drawn
  (`aria-current="page"`).
- Steps aside on scroll down past 160 px (`html.frame-away`, translate -220%, 0.6 s soft),
  returns on scroll up. Ground behind header: none; the safe zone keeps images out of the band.
- Phone: "Menu" button opens `Menu` overlay: ink tone full screen, links at `--t-xl`,
  each link line extends from the left (clip, 0.6 s span, stagger 0.05). Focus trap, Escape
  closes, focus returns to the button, `stopScroll()` while open, `aria-expanded`.

### 8.2 Hero + Selected work: one sticky stage

DOM: `div.trace-wrap` (height `calc(100svh + 360svh)`) > `div.trace-stage` (sticky, top 0,
height 100svh, `overflow: clip`, `container-type: inline-size`) containing `section.hero`
(`aria-labelledby="hero-title"`) and `section#work.trace` (`aria-labelledby="work-title"`).

```
desktop 1440, stage at p = 0 (first frame after the loader)
+--------------------------------------------------------------------------------+
| [mark]                                                    Work   About  Contact |
|                                                                                |
| MOHAMMAD                                      <- h1 line 1, t-name, wdth 125   |
| HAMZA                                         <- h1 line 2                     |
| , senior frontend engineer  (h1 tail, t-m, cols 1-6)                           |
|                                                                                |
| I build 3D websites, Shopify       | 6+ years with brands,  | Your last frame  |
| checkouts and web apps that keep   | startups and product   | [=====|---- ]    |
| working offline.  (t-l, cols 1-7)  | teams... (t-s, c8-10)  | 1.8 ms  |6.94 ms |
| [ Start a project ] Selected work  Hiring? See my LinkedIn       (c11-12, num) |
|................................................................................|
| 2020    2021    2022    2023    2024    2025    2026            <- ruler (num) |
| [Founder, D2C store ][THL   ][ITH Technologies             ][Freelance       ] |
| +30% organic traffic ^        35% shorter load times ^                         |
|                                       [|||||||||||||||||||||||| ][ - - - - - ] |
|                                        18 project slits           Next: your   |
|                                        (clipped below fold)       project      |
+--------------------------------------------------------------------------------+
```
- Hero block occupies the top 52svh. The trace box is `height: 78svh`, placed at
  `top: 52svh` inside the stage, so its lower part is clipped at rest: the visitor sees the
  ruler, the four role lanes, annotations and the top of the project row. This is the "whole
  trace at rest" frame.
- The meter (top right of the hero block, cols 11-12, under the nav): label "Your last frame"
  (t-xs), a 120 px scale 0 to 16.7 ms with a 1 px red tick at 6.94, an ink bar extending to the
  visitor's value, values in mono: "1.8 ms" (ink) and "6.94 ms" (`--c-budget-text`), caption
  (t-xs muted): "NAVIG's budget at 144 FPS". Value = milliseconds of work inside this page's
  ticker callbacks in the last frame (see 10.4), smoothed (EMA 0.2), updated every 250 ms.
  `aria-hidden="true"` (decorative live value); a static sentence in the footer colophon says
  what it measures.
- Hero CTAs: "Start a project" (primary, `mailto:` with subject "Project enquiry"),
  "Selected work" (text link, scrolls to `#work`), "Hiring? See my LinkedIn" (utility, t-xs).
  The status line (placeholder) sits under the support line in t-xs muted.

```
desktop, p = 0.18 -> 0.40 (hero gone, zooming)        p = 0.40 -> 1.0 (six chapters)
+------------------------------------------------+   +------------------------------------------+
| Selected work, 2024 to now   (h2, t-s)          |   | Selected work, 2024 to now                |
| NAVIG                        (caption t-xl)     |   | CodesLytic Budget         <- caption      |
| A crypto and AI product site where 25,000+...   |   | A budgeting app that works offline...     |
| Sole frontend developer | 2026 | React, Three.js|   | Built end to end... | 2026 | Next.js ...    |
|------------------------------------------------|   |------------------------------------------|
| 2024 . . . . . . 2025 . . . . . . 2026 . . now |   | 2024 ......... 2025 ........ 2026 ... now |
| [ITH Technologies          ][Freelance        ]|   | [ITH                ][Freelance          ] |
| [|][|][|][  NAVIG window 16:10  ][|][|][|][|]  |   | [|][|][ CodesLytic window ][|][|][|][|]   |
| 144 FPS = 6.94 ms (red flag, NAVIG only)        |   | 1,500+ unit and integration tests (flag)  |
| smaller builds  - -  -  - -   (hairline ticks)  |   | smaller builds - - - -                    |
+------------------------------------------------+   +------------------------------------------+
```
- Driver progress `p` = scroll progress through `.trace-wrap` (0 at top, 1 at bottom).
  - p 0 to 0.18: hero block `yPercent 0 -> -100` with clip from bottom
    (`inset(0 0 0 0) -> inset(0 0 100% 0)`), name wdth 125 -> 100; trace box
    `translate: 0 0 -> 0 -30svh` (so it ends at top 22svh and fills to the bottom).
  - p 0.18 to 0.40: `zoom` 0 -> 1, the axis domain eases from [2020.0, NOW] to [2024.0, NOW].
    NOW = decimal year of `CONTENT_UPDATED`.
  - p 0.40 to 1.0: six chapters, one per featured project in this order:
    `navig, codeslytic-budget, lammles, studio-solyn, unified-trading-crm, gesim`. Chapter `i`
    centre = `0.40 + (i + 0.5) * 0.1`; `focusT` eases between bar centres with
    `gsap.utils.interpolate` over a smoothstep of the local chapter progress (dwell on each).
  - Pointer over the trace (desktop) overrides `focusT` with the pointer's time; leaving
    returns control to the scroll value over 0.6 s.
- Caption block (top 22svh band, cols 1-8): `aria-hidden="true"` mirror of the focused bar's
  text (title t-xl, one-liner t-m, role, year in mono, stack). Text changes only when the
  focused bar index changes; the swap is a span reveal (old retracts right 0.25 s, new extends
  from left 0.45 s).
- The h2 "Selected work, 2024 to now" (t-s, wght 600) is always in the DOM at the top-left of
  the stage.
- Rows inside the trace box (heights in % of the 78svh box): ruler 6%, roles lane 9%,
  annotations 6%, project row 62%, smaller builds row 5%, padding rest.
- Bars:
  - Role bars (lanes): ink outline 1 px, label inside at start edge (t-xs wght 600), dates in
    mono. Founder 2020-01 to 2022-01, House of THL 2022-03 to 2023-01, ITH Technologies
    2023-02 to 2025-12, Freelance 2026-01 to NOW.
  - Project bars: one row, 18 bars, each `a.bar` with the screenshot (or type cover). Start =
    year start + `i / n` of the year, where `n` = projects in that year (stable order: featured
    order first, then `PROJECTS` order); width = `1 / n` year minus 2 px gap. GeSIM spans
    2025-07 to 2026-06 (its range), drawn in a second sub-row of 40% height under the main row
    so it does not overlap. The ruler carries the note "Within a year, order is not to scale"
    (t-xs muted, right end).
  - Smaller builds row: the 5 earlier-work items as 2 px ink hairline ticks at their year with
    no link, labelled on hover/focus of the row only through the full list on `/projects`.
    (`aria-hidden`; the facts live on `/projects`.)
  - Annotations (sourced only): THL "+30% organic traffic" at 2022-09; ITH lane label
    "35% shorter load times on the CRM" at the CRM bar; "Promising Newcomer" at the ITH lane end;
    NAVIG flag "25,000+ particles at 144 FPS = 6.94 ms per frame" (the "6.94 ms" in
    `--c-budget-text`, a 1 px red tick on the flag); CodesLytic flag
    "1,500+ unit and integration tests". Style: 1 px leader line, numbers in mono, words in
    Archivo t-xs.
  - Last item of the project row: the dashed empty bar `a.bar--next` "Next: your project"
    (1 px dashed `--c-line-strong` outline), positioned from NOW to NOW + 0.5 year (the axis
    extends 0.5 year past NOW for it). It is the "Start a project" CTA in the trace (same
    mailto). Fill extends from the left on hover.

Phone (390 px): no sticky stage, no GL. Height auto.
```
+------------------------------+
| [mark]                 Menu  |
| MOHAMMAD                     |  t-name 15cqi ~ 54px, wdth 125 (intro only)
| HAMZA                        |
| , senior frontend engineer   |
| I build 3D websites, Shopify |  t-l
| checkouts and web apps...    |
| 6+ years with brands...      |  t-s
| [ Start a project          ] |  full width, 48px tall
| Selected work   Hiring? ...  |
|------------------------------|
| Selected work, 2024 to now   |  h2
| 2026 |                       |  spine: year ticks + role names (2.25rem column)
| Free-| [====== NAVIG 16:10 ] |  focused row: open window (playhead = viewport middle)
| lance|  NAVIG        2026    |  title and year extend from the start edge
|      |  A crypto and AI ...  |  one-liner t-s
|      | [--- slit ---------]  |  next row closed: 6% slit through the screenshot
|      |  CodesLytic Budget    |
| ...6 featured rows only...   |
| See all 18 projects          |
+------------------------------+
```
- Phone rows: grid `2.25rem 1fr`; left spine shows role name (t-xs, `writing-mode` not used:
  the role name is set horizontal, wrapped, at the row where the role starts) and year in mono.
- Each row is a 16:10 box always in layout (no layout animation). Closed:
  `clip-path: inset(47% 0 47% 0)` (a 6% slit); open: `inset(0 0 0 0)`, 0.6 s span. Title and
  year extend from the left (clip) when the row opens. The row whose box crosses the viewport
  middle is open (ScrollTrigger `start: 'top 55%'`, `end: 'bottom 45%'`, `onToggle`). Tap opens
  the case (shared element still runs). Reduced motion / no JS: every row open.
- Phone home shows the 6 featured; "See all 18 projects" links to `/projects`.

Static desktop (no `html.gl-ok`: reduced motion, Save-Data, no WebGL, no fine pointer, or
< 1024 px wide but > 767 px): the trace renders as a **waterfall** (DevTools network view):
```
| 2024 ........ 2025 ........ 2026 ........ now                       |
| [img 96x56] NAVIG                         2026   [====]              |
| [img 96x56] CodesLytic Budget             2026   [====]              |
| ... 18 rows, 56 px tall, chronological, each row an <a> ...          |
```
Each row: thumbnail (`object-fit: cover`, `object-position` from focal), title, year in mono,
and a bar on the axis. Titles always visible. No pin, no meter (the meter slot shows the static
fact "NAVIG: 6.94 ms per frame at 144 FPS"). This is also what crawlers read.

Layout is decided **before first paint** by the head script (class `gl-ok`, see 12), so no
layout switch happens after boot.

### 8.3 All projects link row

```
| See all 18 projects ->(no arrow glyph; span underline)          (t-l, col 1) |
```
A single `Link` to `/projects` at t-l, inline-link treatment. Count from `PROJECTS.length`.
Tight rhythm (8u above and below). Phone: same, t-l.

### 8.4 What I build (`#capabilities`, h2 "What I build")

```
desktop
| What I build (h2, t-xl, col 1)                                                  |
|---------------------------------------------------------------------------------|
| 3D and interactive      | Scroll scenes, particle systems and   | Seen in        |
| websites   (t-l, c1-4)  | motion that run smoothly... (c5-8)    | NAVIG          |
|                         | Three.js, WebGL, GLSL, GSAP, Framer   | Studio Solyn   |
|                         | (t-s muted)                           | MotionGrid     |
|---------------------------------------------------------------------------------|
| Shopify stores and checkouts | ...                              | Seen in ...    |
| ... 5 rows ...                                                                 |
| Also fluent in accessibility to WCAG 2.2, responsive... (t-s muted, col 5)      |
```
- Rows separated by `--c-line` hairlines; each hairline draws from the left when the row
  enters (scaleX 0 -> 1, 1.0 s span). Copy exactly from 03-content "Capabilities".
- "Seen in" links: inline-link treatment, one per line, cols 9-12 (desktop).
- Phone: title (t-l) full width, promise, tools, then "Seen in" links inline wrapped.

### 8.5 About (`#about`, h2 "About")

```
desktop
| About (h2, t-s, col 1)                                                         |
| Code is my material: shaders     |                                              |
| for the visuals, Liquid for the  |   I started in 2020 by building and running |
| store, TypeScript for the rest.  |   my own D2C store... (body, cols 9-12)      |
| (t-xl, cols 1-7)                 |                                              |
|                                  |   How I work (h3, t-m)                       |
| Quick facts (dl, t-s, cols 1-4)  |   Vague briefs are fine. ... (3 items,       |
| Based in    India                |   bold lead + text, cols 9-12)               |
| Works       remotely             |                                              |
| Education   Bachelor of CS, 2020 |                                              |
| Recognition Promising Newcomer   |                                              |
| Learning    Node.js, Express ... |                                              |
```
- No portrait slot until the owner sends one (03-content: no empty frame). The statement
  reveals by lines (clip from left).
- Phone: statement t-l, then bio, how I work, quick facts.

### 8.6 Experience (`#experience`, h2 "Experience")

```
desktop: a network waterfall on a 2020 -> now axis
| Experience (h2, t-xl)                       2020  2021  2022  2023  2024  2025  2026 |
| Jan 2026 to now   Frontend and ERP developer, freelance        [            ][==]    |
|                   Built CodesLytic Budget end to end...  (body, cols 1-7)            |
| Feb 2023 to Dec 2025  Frontend and Web3 engineer, ITH         [      ===========]    |
|                   Merged several trading platforms... 35% (mono)                     |
| Mar 2022 to Jan 2023  Shopify and frontend developer, THL  [====]                    |
| Jan 2020 to Jan 2022  Founder, Shopify and WordPress      [========]                 |
| 2020  Bachelor of Computer Science, CSJM University, Kanpur                          |
```
- Newest first. Each role: dates (mono numbers, words Archivo), title (t-m wght 600), text
  (body, cols 1-7), and a waterfall bar on cols 8-12 positioned by real dates. Bars extend from
  their start edge when they enter (1.0 s span, stagger 0.08).
- Sourced metrics in mono inside the text: 35%, 30 to 50%, 30%.
- Phone: bar on its own line above the text, full width (axis across 4 columns).

### 8.7 Contact (`#contact`, h2 "Let's work together")

```
desktop
| Let's work together (h2, t-xl, cols 1-12)                                       |
| For clients (h3, t-m)                 ||  For hiring teams (h3, t-m)            |
| Have a site, store or app in mind?    ||  Looking for a senior frontend         |
| Send me a few lines... (body, c1-6)   ||  engineer for React...  (body, c9-12)  |
| 2026 . . . . . . . . . now            ||  Hiring? See my LinkedIn             |
| [Freelance =====][- Start a project -]||  LinkedIn   GitHub                     |
|   Next: your project (t-xs muted)     ||  erhamza.dev@gmail.com                 |
```
- The vertical rule between the two columns is a 1 px ink line at column 8 (split frame).
- The client CTA is the dashed "next" bar: a short Freelance lane ending in a dashed empty bar
  labelled "Start a project" (primary button treatment). The small "Next: your project" text
  sits outside the link, `aria-hidden`.
- No phone number, no form (mailto only).
- Phone: clients first, then a horizontal 1 px rule, then hiring. CTA full width 48 px.

### 8.8 Footer finale (`data-tone="ink"`)

```
| MOHAMMAD HAMZA  (t-name scaled to fill 12 cols, one line, wdth 125, paper on ink) |
| erhamza.dev@gmail.com   LinkedIn   GitHub   llms.txt        Back to top         |
| Set in Archivo and Martian Mono. Built with React, GSAP, Lenis and OGL. The meter |
| at the top measures the work in this page's last frame on your device.           |
| Drawn by your GPU, with a still version when motion is off.      Mohammad Hamza, 2026 |
```
- Name: one line here (`font-size: 9.4cqi` on a container = footer width; check at 390 px that
  it does not overflow; phone uses two lines at 15cqi).
- Links: utility treatment (color/underline). "Back to top" scrolls via `scrollToTarget(0)`.
- Year from `CONTENT_UPDATED`, never `new Date()` at render (hydration mismatch).

### 8.9 Work index `/projects` (h1 "Work")

Families on this page: Poster (heading), Index list (rows), Statement (earlier work list).
```
desktop
| Work (h1, t-xl, col 1)              18 projects, 2024 to 2026 (t-s; numbers mono) |
| [All] [Interactive web] [E-commerce and Shopify] [Web3] [Full-stack and Product]  |
| [AI and Automation] [WordPress and Client]     <- filter buttons, aria-pressed    |
|------------------------------------------------------------------------------------|
| NAVIG                 | A crypto and AI product site...  | 2026 | Live | [|slit|] |
| (t-l, c1-4)           | role line (t-s muted)  (c5-9)    | c10  | c11  |  c12     |
|------------------------------------------------------------------------------------|
| ... 18 rows ...                                                                    |
| Earlier work (h3)                                                                  |
| Louis Cardin, 2026. Shopify store for a UAE perfume brand launching in India.      |
| ... 5 plain lines, no links ...                                                    |
```
- Row = one `a` to `/projects/:slug`. Slit figure at the row's right end: 16:10 box 120 px wide
  (desktop), `clip-path: inset(0 calc(100% - 6px) 0 0)` at rest, extends to `inset(0)` on
  hover/focus (0.45 s span). The title extends a 2 px ink bar under itself from the left
  (0.35 s span). Link kind label: "Live", "Private client work", "Private repository",
  "Repository", "Shut down".
- Filter: buttons with `aria-pressed`; filtering hides rows with `hidden` and announces
  "Showing N projects" in an `aria-live="polite"` region. Without JS all rows show and the
  filter bar is not rendered (render only after hydration; reserve its height with a fixed
  `min-height` so no CLS).
- Phone: row stacks: thumbnail 16:10 full width open (no slit), title t-l, one-liner, meta
  line. Filter becomes a horizontally scrolling row (`overflow-x: auto`, scroll-snap).

### 8.10 Case page `/projects/:slug`, two tiers

Full tier: `navig, codeslytic-budget, erpnext-manufacturing, unified-trading-crm,
dex-cex-multisig-wallet, nft-marketplace, gesim`. Compact tier: all others.

```
desktop, full tier
|------------------------------------------------------------------------------------|
| [mark]                                                     Work   About  Contact    |
| +--------------------------------------------------------------------------------+ |
| |                  case hero image, full bleed (shared-element target)           | |
| |                  top = 64px, height = min(62svh, 62.5vw)                       | |
| +--------------------------------------------------------------------------------+ |
| [Career ..........................................................] call stack     |
|     [Freelance, 2026 .............................................] breadcrumb     |
|         [NAVIG ...................................] (aria-current)                 |
| NAVIG (h1, t-xl, cols 1-8)                         | Role   Sole frontend developer |
| A crypto and AI product site where... (t-m, c1-7)  | Year   2026 (mono)             |
|                                                    | Stack  React, Three.js, GLSL   |
|                                                    | Link   Visit the live site     |
| Brief (h2)          | context, 2-3 sentences (body, cols 5-10)                     |
| What I built (h2)   | highlights list (cols 5-10)                                  |
| How it was built (h2, indented one stack level: left hairline + 1 col inset)       |
|                     | stack frame: stack list + decisions (cols 6-11)              |
| Outcome (h2)        | sourced claims only, numbers in mono (cols 5-10)             |
| Captures (h2)       | [desktop full page, cols 1-8, sticky] [phone full page, c9-11]|
| [Next: CodesLytic Budget ===== slit ===========================================>]  |
```
- Breadcrumb = call stack: `nav aria-label="Breadcrumb"` > `ol`; frame 1 "Career" -> `/`,
  frame 2 "<lane>, <year>" -> `/projects`, frame 3 the project (`aria-current="page"`). Each
  frame is a bar indented 2 columns more than its parent and extends from its left edge on
  load (stagger 0.08).
- NAVIG only: the "Outcome" block carries the 6.94 ms figure: a small ms axis 0 to 16.7 with
  the red line at 6.94 and the label "144 FPS = 6.94 ms per frame" (from the sourced claim
  "25,000+ particles at 144 FPS").
- Projects with no capture: the hero is the type cover (see 11) at the same rect; captures
  block omitted; a line "Private client work: no screenshots can be shown." instead.
- Compact tier: hero, breadcrumb, title + meta, "Summary" (one-liner + synopsis rewritten per
  03), "What I did" (role line + highlights if any), captures, link, next. No Brief/How/Outcome.
- Owner-pending fields (`placeholder: true`) are not rendered in production.
- "Next" bar: full width 96 px tall, slit of the next project's screenshot; on hover/focus the
  slit extends to the full bar width and the label "Next: <title>" extends from the left.
  Click runs the shared-element transition into the next case.
- Phone: hero `height: 56.25vw` (16:10 of the width) under the 56 px header; breadcrumb frames
  indent by 1rem each; meta becomes a stacked dl; captures: phone capture first, desktop
  capture second, both full width, not sticky.

### 8.11 404 ("Dropped frame")

```
desktop
| [mark]                                                  Work   About  Contact |
|                                                                              |
| 0 ms        6.94 ms |                     16.7 ms     (mono axis, ruler)     |
| [==================================|==========================]  red bar     |
|                                    ^ budget line (red, 1 px, full height)    |
| Dropped frame  (t-xs, aria-hidden chart label)                               |
| Nothing rendered here  (h1, t-xl)                                            |
| This address has no page. The link may be old, or the page moved. (body)    |
| Back to home     See all projects  (primary-link treatment)                  |
```
- The chart is `figure aria-hidden="true"`: a red bar extends from 0 past the 6.94 ms line to
  14 ms (1.2 s span, once), its end edge breathes 2 px on idle. Copy from 03-content (binding).
- Meta title: "Page not found | Mohammad Hamza". `noindex`. Prerendered to `404.html`.

---

## 9. Interaction states per role

| Role | Hover (fine pointer, inside `@media (hover: hover)`) | Focus-visible | Press / touch | Reduced motion |
|---|---|---|---|---|
| Primary CTA ("Start a project", dashed next bar) | ink fill extends from the left edge (`scaleX 0 -> 1`, origin left, 0.45 s span), label turns paper; the dashed outline becomes solid | same fill + 2 px red ring, offset 3 px | `:active` fill complete + `scale: 0.98` (individual property) | fill appears instantly, no scale |
| Nav links | 2 px ink timing bar draws under the label from the left (background-size 0 -> 100%, 0.35 s span) | bar drawn + red ring | current page: bar drawn | bar shown instantly |
| Project bars in the trace (desktop GL) | fisheye opens the bar (focus follows pointer), color comes in (duotone -> true color), title extends from the start edge in the caption | keyboard focus moves `focusT` to the bar (same as hover) + red ring around the bar's rect | click/tap: shared-element transition | static waterfall rows: underline under the title + red ring on focus |
| Work index rows | slit extends to the full thumbnail (0.45 s span) + 2 px bar under the title | same + red ring on the row | phone: thumbnail always open; `:active` darkens row background to `--c-line` | slit open, underline only |
| Case "Next" bar | slit extends across the bar, label extends | same + ring | tap: transition | open, underline |
| Inline links in text | underline at rest 1 px `currentColor`; on hover a band of `--c-line-strong` rises to 0.35em (0.35 s span) | band + ring | same as hover | band without transition |
| Filter buttons | 2 px bar extends under the label | ring | pressed = ink fill, paper text (`aria-pressed="true"`) | instant |
| Utility links (social, footer, cookie, legal) | color to `--c-muted` and underline toggles | ring | | |
| Menu button | label underline draws | ring | | |

- Focus ring everywhere: `outline: 2px solid var(--c-budget); outline-offset: 3px;
  border-radius: 0`. Never removed.
- Native cursor always visible. No cursor follower. No magnetic buttons.
- Every hover state is also reachable through `:focus-visible`.

---

## 10. Signature moment spec: "Zoom the trace"

### 10.1 Files

- Driver: `src/motion/trace.ts` (the one driver module; owns `focusT`, `zoom`, `lens`,
  `focusIndex`). Layout math: `src/motion/traceLayout.ts` (pure functions, unit tested).
- GL: `traceFragment` in `src/engine/gl/shaders.ts`; runtime branch for `data-gl="trace"` in
  `src/engine/gl/runtime.ts`; facade function `glUniform(el, name, value)` in
  `src/engine/gl/index.ts`.
- Idle: `src/motion/idle.ts` (motion.md recipe, verbatim).

### 10.2 Driver state and inputs

```ts
type TraceState = { p: number; zoom: number; focusT: number; lens: number; focusIndex: number };
```
- `p`: scroll progress through `.trace-wrap` (ScrollTrigger `start: 'top top'`,
  `end: 'bottom bottom'`, `scrub: true` reading `self.progress`).
- `zoom = smoothstep(0.18, 0.40, p)`.
- Domain: `t0 = lerp(2020.0, 2024.0, easeInOut(zoom))`, `t1 = NOW + 0.5`.
- `focusT` sources, in priority: keyboard focus on a bar (bar centre), pointer over the trace
  box (pointer time), chapter value from `p` (see 8.2), else hero rest value
  `NOW - 0.25` (the freelance cluster) at p < 0.18.
- `lens = smoothstep(0.30, 0.42, p)` on scroll; 1 while the pointer is over the trace;
  0.35 at the hero rest state so the first frame already shows one window (NAVIG) half open.
- Idle terms (section 7) added to `focusT` and `lens` after the source is chosen.
- `focusIndex` = index of the bar whose span contains `focusT` (nearest centre if none).

### 10.3 Layout function (pure, `traceLayout.ts`)

```ts
layoutTrace(bars: { t: number; d: number }[], o: { t0: number; t1: number; W: number;
  rowH: number; focusT: number; lens: number; gap: number /* 2 */; slit: number /* 6 */ })
  -> { x: number; w: number }[]
```
1. Map each bar's start and end to px: `u = (t - t0) / (t1 - t0) * W`.
2. Fisheye on every boundary `u` around `f = map(focusT)` (Sarkar-Brown):
   right side `f + (W - f) * G((u - f) / (W - f))`, left side `f - f * G((f - u) / f)`,
   `G(v) = (D + 1) * v / (D * v + 1)`.
3. Choose `D` by binary search in [0, 80] (12 iterations) so the focused bar's width equals
   `target = lens * min(rowH * 1.6, 0.45 * W)` (16:10 window), or `D = 0` when `lens = 0`.
4. Clamp every width to at least `slit` (6 px) and subtract `gap`; boundaries stay monotonic.
Unit tests: monotonic output, focused width within 1 px of target, total within [0, W].

### 10.4 DOM application (every tick while the stage is on screen)

- Bars are SSR-positioned with `style="--x0r:<f>;--w0r:<f>;--x0z:<f>;--w0z:<f>"` (r = rest
  domain for the flame row, z = zoom domain for the static waterfall) and CSS
  `left: calc(var(--x0r) * 100%); width: calc(var(--w0r) * 100%)` in `.gl-ok`. The driver writes only
  individual transform properties relative to that base:
  `translate: <x - x0r*W>px 0; scale: <w / (w0r*W)> 1; transform-origin: left center`.
  At p = 0 with lens 0.35 the first applied frame is computed **before the loader exits**, so
  the visitor never sees a jump, and transforms never count as layout shift.
- Labels (`.bar__label`, title + year) are siblings positioned with `translate` only (never
  scaled); visible when `w > 56px` (opacity via class, 0.2 s).
- Caption updates when `focusIndex` changes (8.2).
- Meter: `gsap.ticker.add(markStart, false, true)` (prioritised, first) and
  `gsap.ticker.add(markEnd)` added last in `startConcept()`; `work = performance.now()`
  difference; EMA; write text every 250 ms.

### 10.5 Shader: `traceFragment`

Uniforms (in addition to the engine's `uPlane, uTime, uHover, uVelocity, uReveal, uMouse`):

| Uniform | Type | Value |
|---|---|---|
| `tMap` | sampler2D | the bar's image (or a type-cover canvas) |
| `uImage` | vec2 | natural size of the texture |
| `uFocal` | vec2 | `media.focal` of the project (y flipped: `1 - y`) |
| `uFocus` | float | 0..1, this bar's openness: `smoothstep(slit, target, w)`, written by the driver through `glUniform(el, 'uFocus', v)` |
| `uInk` | vec3 | `#0C0D10` -> `(0.047, 0.051, 0.063)` |
| `uPaper` | vec3 | `#F3F4F2` -> `(0.953, 0.957, 0.949)` |
| `uSlitPx` | float | `6.0 * dpr` |

Behavior (in this order):
1. `cover(uv)` with focal: like `imageFragment`, but the crop is centred on `uFocal`, clamped
   inside the image.
2. **Slit scan:** openness `o = clamp((uPlane.x - uSlitPx) / (uPlane.y * 1.6 - uSlitPx), 0, 1)`.
   Sample `x = mix(uFocal.x, coverUV.x, o)`: a closed bar shows the single column of the
   screenshot through the focal point stretched across its width (a scan line); opening the
   bar spreads that column into the real image.
3. **Duotone to color:** `lum = dot(rgb, vec3(0.2126, 0.7152, 0.0722))`;
   `duo = mix(uInk, uPaper, smoothstep(0.08, 0.92, lum))`;
   `col = mix(duo, rgb, smoothstep(0.15, 0.85, uFocus))`.
4. **Lens:** inside the open window only, `uv.x += (uv.x - uMouse.x) * -0.035 * uHover *
   uFocus * (1.0 - abs(uv.x - uMouse.x))`.
5. **Start-edge tick:** `if (vUv.x * uPlane.x < 1.0) col = uInk;` (the 1 px span start).
6. **Span reveal:** `mask = 1.0 - smoothstep(uReveal * 1.02 - 0.02, uReveal * 1.02, vUv.x)`,
   so the bar extends from its left edge as `uReveal` goes 0 -> 1 (fully shown at 1). Bars reveal in time order after the
   loader (stagger 0.04 s, 1.2 s each, `span` ease); `data-gl-instant` is not used on bars.
7. `gl_FragColor = vec4(col, 1.0) * mask;`
Vertex shader: the engine `vertex` with the velocity bend set to 0 for trace planes
(`uVelocity` forced 0 in the trace branch): the trace is an instrument, it does not wobble.

Textures: the DOM `<img>` loads `hero-640` (avif/webp via `<picture>`); the runtime reads
`data-gl-src` (the `hero-1280.webp` URL) after `requestIdleCallback` and swaps the texture, so
open windows are sharp. Type covers: runtime draws a 1024x640 canvas after
`document.fonts.ready` (ground `#0C0D10`; title in `800 96px Archivo` with
`ctx.fontStretch = 'expanded'` where supported; "Private: no capture" in `500 28px Archivo`,
`#9AA0A8`; year in `400 28px "Martian Mono"`).

### 10.6 Idle state of the signature

Pointer idle 2 s (desktop) -> `focusT` and `lens` drift (section 7). The window under focus
"breathes" open and closed by a few pixels; the neighbouring slits shift accordingly. Paused off
screen. Zero under reduced motion (no GL there anyway).

### 10.7 Performance guard

- GL only with `html.gl-ok` (desktop, fine pointer, >= 1024 px, WebGL, no Save-Data, motion).
- 19 planes max (18 bars + next bar is DOM only, so 18), one draw each, DPR capped at 1.75 for
  the trace page, geometry 2x1 segments for trace planes (no bend needed).
- The shoot report must show desktop scroll FPS >= 55.

---

## 11. Loader, page transition, shared element

### 11.1 Loader (first visit per session only; `sessionStorage['loader:v1']`)

Static markup in `index.html` (outside `#root`, React never owns it), ink tone:
```html
<div id="loader" role="status" aria-label="Loading" data-tone="ink">
  <p class="loader__head"><span class="loader__name">Mohammad Hamza</span>
     <span class="loader__count" data-loader-count>0 ms</span></p>
  <ol class="loader__rows" data-waterfall aria-hidden="true"></ol>
  <div class="loader__axis" data-loader-bar></div>
</div>
```
- It is the page's own **network waterfall**: `src/motion/loader.ts` runs a
  `PerformanceObserver({ type: 'resource', buffered: true })` and renders up to 8 rows (newest
  replace oldest): label = shortened file name (basename without the hash, e.g. `index.js`,
  `archivo-var.woff2`, `hero-640.avif`; Archivo t-xs), a bar positioned by `startTime` and
  `duration` on a scale of `max(responseEnd)` (rows re-scale as time grows), duration in mono
  ("84 ms"). Each row extends from its start edge (0.3 s span) when it appears.
- Counter (`setLoaderFormat`): real elapsed time `Math.round(performance.now()) + ' ms'`, not a
  percentage. Progress still comes from the engine (fonts + critical images).
- Engine constants change: `MIN = 0.9`, `MAX = 1.9` (seconds). Exit (`setLoaderExit`) 0.7 s:
  rows collapse (`scaleY 1 -> 0`, stagger 0.02, 0.25 s), the axis line moves to the trace
  ruler's rect (`[data-trace-ruler]` `getBoundingClientRect`, 0.45 s inOut), then the loader
  ground retracts upward (`clipPath inset(0 0 0 0) -> inset(0 0 100% 0)`, 0.45 s inOut,
  overlapping 0.2 s). Total <= 2.6 s. On pages without a ruler, the axis line goes to the top
  of `#main`.
- Repeat visits in the session and reduced motion: 300 ms opacity fade, no waterfall.
- No JS: `html:not(.js) #loader { display: none }`.
- Phone: same loader. If the throttled mobile LCP in QA is >= 2.3 s, switch phones to the
  repeat-visit fade (decision recorded here in advance).

### 11.2 Page transition (non-bar links): "playhead wipe"

Curtain markup (static in `index.html`):
`<div id="curtain" aria-hidden="true"><div class="curtain__panel"></div><p class="curtain__label"></p></div>`
- Leave (0.8 s inOut): the ink panel extends with `scaleX 0 -> 1` from the clicked edge
  (`transform-origin: left` if the click x < 50vw, else `right`). The label (t-l, paper,
  bottom-left, cols 1-8) shows the destination as a call stack, e.g. "Career > Work" or
  "Career > Work > NAVIG", extending from the left 0.15 s after the panel starts.
- Enter (0.8 s inOut): origin flips to the opposite side and the panel retracts
  (`scaleX 1 -> 0`); the label retracts first (0.25 s).
- Focus moves to `#main` (tabindex -1) after enter; the route's title is announced by an
  `aria-live="polite"` sr-only region in the layout (`Navigated to <title>`).
- Back/forward (POP): no curtain, no scroll reset.
- Reduced motion: engine's 0.2 s fade.

### 11.3 Shared element (bar -> case hero, work row -> case hero, next bar -> case hero)

- Source: the clicked element's `[data-flip-src]` (the bar's `figure`, the row's slit figure,
  the next bar's figure). Ghost = a new `<img>` with the project's `hero-1280.webp`, styled
  `object-fit: cover; object-position: <focal>` (true color, no GL), placed `position: fixed`
  at the source rect inside `#curtain`.
- Leave (0.9 s inOut): ghost animates `left/top/width/height` to the **case hero rect**:
  `left 0, top var(--header-h) (64 px desktop, 56 px phone), width innerWidth,
  height min(0.62 * innerHeight, 0.625 * innerWidth)` (phone: `0.5625 * innerWidth`).
  The curtain panel (paper ground, `background: var(--c-bg)`, no scale) fades 0 -> 1 over the
  first 0.5 s so the old page disappears under the ghost.
- Enter: the case hero `<img>` is already at the same rect, eager, `fetchpriority="high"`,
  not revealed (no `data-reveal`); the ghost fades out over 0.3 s after a 0.1 s delay, then is
  removed and the curtain hides.
- Type-cover projects: the ghost is a clone of the source's `.type-cover` element (HTML), the
  case hero renders the same `.type-cover` at the target rect.
- The case hero rect is a contract shared by `src/motion/transition.ts` and
  `src/styles/case.css`: `.case-hero { margin-top: var(--header-h); width: 100%;
  height: min(62svh, 62.5vw); }` and on phone `height: 56.25vw`.

---

## 12. Reduced motion, no GL, no JS

Head script (in `index.html`, before paint) sets on `<html>`:
- `js` always.
- `motion` unless `prefers-reduced-motion: reduce` or `localStorage['motion:v1'] === 'off'`.
- `gl-ok` when `motion` and `matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)')`
  and not `navigator.connection?.saveData` and `!!document.createElement('canvas').getContext('webgl')`.
- `first-visit` when `sessionStorage['loader:v1']` is absent (the loader script sets it).

| Mode | What renders |
|---|---|
| `gl-ok` | sticky stage, flame row with fisheye, GL bars, meter, waterfall loader, shared element |
| motion, no `gl-ok` (phone, tablet, Save-Data, no WebGL) | phone: vertical rows with playhead; tablet/desktop: static waterfall rows with span reveals; loader; transitions |
| reduced motion | no Lenis, no GL, no pin, no scrub, no meter (static fact instead), no loader theatrics (300 ms fade), every row open, every reveal visible, transitions 0.2 s fade. A footer toggle "Motion: on / off" writes `motion:v1` |
| no JS | everything visible (reveal hiding is gated on `html.motion`, which needs JS), loader hidden, filter bar not rendered, all links work |

The no-GL frames are designed, not degraded: waterfall rows with real thumbnails are a complete
composition on their own.

---

## 13. Accessibility and contrast decisions

- Contrast table in section 3. Red text only in `--c-budget-text` (5.16:1). Muted text only on
  paper (5.76:1) or `--c-muted-inv` on ink (7.37:1). No text on images; no text over the GL
  canvas without a DOM ground (the caption band sits on paper).
- One `h1` per page: home h1 = "Mohammad Hamza, senior frontend engineer" (name lines + tail in
  one heading). Order h1 > h2 (sections) > h3.
- Landmarks: `header`, `nav` (main nav, breadcrumb with its own label), `main#main
  tabindex="-1"`, `footer`. Skip link first in the tab order.
- Trace bars: `a.bar` accessible name "<title>, <year>"; one-liner and role are in a sibling
  `p` referenced by `aria-describedby`. Caption mirror and annotations are `aria-hidden`.
  Keyboard focus drives the fisheye (focus = hover).
- Live frame meter, loader rows, 404 chart, smaller-builds ticks: `aria-hidden="true"`.
- Motion: idle drift is ambient and small (WCAG 2.2.2): no pause control needed; the footer
  "Motion: on / off" toggle exists anyway and turns off Lenis, GL and idle immediately.
- Targets: all at least 24 px; primary CTAs 48 px tall on phones.
- Menu overlay: focus trap, Escape, restore focus, `aria-expanded`, `aria-controls`.
- Filter: `aria-pressed` buttons, result count in a polite live region.
- Cookie banner: `section` with `aria-labelledby`, Accept and Reject equal weight, reachable,
  does not trap focus, does not cover the primary CTA (bottom-left on desktop).
- Images: real alt text from `media.alt`; type covers `role="img"` with
  `aria-label="<title>, private project, no screenshot"`.

---

## 14. Cookie banner (restyle, keep behavior)

Bottom-left panel, `max-width: 22rem`, paper ground, 1 px ink border, radius 0, padding 2u,
`z-index` above content and below curtain (`--z-consent: 60`). Title t-s wght 600, text t-xs,
buttons secondary (1 px ink outline, fill extends on hover like the CTA but ink outline style).
`data-lenis-prevent`. Phone: full width at the bottom with 16 px margin.

---

## 15. Genericness test (re-run at art direction)

| Element | Generic answer | Verdict | Decision |
|---|---|---|---|
| Palette | dark terminal, acid green | no | trace paper + ink, red only means budget/focus |
| Type | Inter + mono for every label | no | one variable family doing display and text; mono restricted to numbers |
| Hero | name + tagline over gradient | partly (name-as-image is a genre staple) | the name shares the frame with a real instrument (trace at rest) and a live meter; width axis tied to the trace |
| Work | card grid / hover-preview list | no | flame chart of real screenshots with fisheye |
| Work index page | plain list with hover image | risk | slit that extends (the bar vocabulary), not a floating preview |
| Loader | 0 to 100 counter | no | real network waterfall + elapsed ms |
| Transition | curtain wipe | partly | playhead wipe from the clicked edge with a call-stack label; shared element for bars |
| Stats strip | 6+ / 18 / 35% big numbers | yes | removed; numbers live on the trace at their time, with source |
| About | portrait + bio | n/a | statement + facts; no empty portrait frame |
| 404 | "lost" joke | no | dropped frame chart, real ms axis |
| Hover | magnetic + letter roll + cursor dot | yes | removed; one verb (extend from the start edge) on every primary target |
| Red budget line drawn across a years axis | fake data | **changed** | red line only on real ms axes (meter, NAVIG, 404) |

## 16. Explainer figure

None. The trace is the figure. (No `anatomy` section planned.)

## 17. QA decisions written in advance

- `idleMotion` must be true on the home page (the trace breathes). Case pages and `/projects`
  may be still at rest (their life is in hovers and the transition); this is a decision.
- `settledMs` on home will read the idle drift as motion; that is expected.
- If any critic reads the idea as "a timeline" without "performance trace", strengthen the
  instrument cues (ruler units, annotations, meter) before adding anything new.
