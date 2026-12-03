# Plan V2: home and project page changes, then A/B test

Owner feedback of 2026-12-03 turned into work packages. Coding is done by Sonnet agents, one package at a time, in the order below. Every package ends green (`npm run typecheck && npm test && npm run build`), commits locally with the usual trailers and records its status in the table at the bottom. The watchdog (see "Watchdog") reads this file to decide what to do next.

Binding rules (unchanged): no invented facts or metrics; no phone number; no em or en dashes in visible text; sentence case body; reduced motion and no-JS show everything; mobile LCP under 2.5 s and CLS 0; initial JS under 170 KB gz; one GSAP clock; effects live in `usePage()`/`onPage()`; keep the /projects index and project detail pages as they are except where stated here; keep analytics and the cookie banner. Use the `humanizer` skill on all new copy.

## Package list (in order)

### P1 Header logo and palette (feedback 1, 3)
- Header logo text becomes the Arabic letter hamza `ء` (U+0621) with `lang="ar" dir="rtl"`, `aria-label="Mohammad Hamza"`, link to home. Subset a bold Arabic font (Noto Sans Arabic or Naskh, SIL OFL) to that single glyph with the existing `scripts/build-fonts.mjs`, self-hosted, not preloaded, with a safe fallback. Update the favicon/apple-touch icon only if the owner asks.
- Remove the pink pastel everywhere (`--rose` #f8d4e2 in `src/styles/tokens.css`, plus uses in `home.css`, `work.css`, `Skills.tsx`, `site.ts`, the badge, stat card hover, flip card faces). Replace with soft aqua `#cdeff0` (token `--aqua`), checked for AA contrast with ink text; if it looks too close to blue/mint pick sand `#eadfc9`. Rename the token and remove the old one.

### P2 Hero letters assemble on load (feedback 2)
- Name sizing (owner, 2026-12-03): MOHAMMAD (8 letters) is set smaller than HAMZA (5 letters) so the two lines end up almost the same width (within about 15%, HAMZA font roughly 1.5x to 1.7x larger); never twice as big as the last name.
- Replace the zoom-out intro and its pinned stage and bottom panel with a letters-assemble intro. On first load each letter of MOHAMMAD / HAMZA starts scattered (random offsets, rotations, scales, slight blur), then flies into place (stagger about 25 ms, total about 1.1 s, `power4.out`, the pastel highlight behind HAMZA draws in last). The full name is visible and fits the viewport at the final size on desktop and phone, never clipped.
- Letters are real text (SplitText with chars, `aria-label` on the h1, spans `aria-hidden`). First paint already has the text painted (transform/opacity only, scattered positions inside the hero box, no `opacity: 0` start) so LCP stays under 1.5 s on throttled mobile. Reduced motion and no-JS show the final name. Hero content below the name (role, offer line, chips, CTAs) is visible from the start and fades up 300 ms after the letters land.
- Remove dead code: the zoom pin, the bottom strip, the inline pre-paint pose script, and related tests; update the home e2e specs. Keep the dots rail and its rules.

### P3 Device frames and live previews (feedback 4, 10)
- New component `DeviceFrame` (desktop, tablet, phone variants). It shows a live site in a sandboxed `<iframe>` scaled with CSS (the iframe is laid out at the device width, for example 1440, 820, 390 px, inside a scaled wrapper; scaling is on the wrapper, not on a GSAP-animated element).
- Data: add `preview` to each project in `src/content/projects.ts`: `{ url, framable }`. A new script `scripts/check-framable.mjs` fetches the live URLs and records whether framing is allowed (no `X-Frame-Options: DENY/SAMEORIGIN`, no restrictive CSP `frame-ancestors`); the result is committed as `src/content/framable.json` and read at build. Projects that block framing, private projects and offline ones show the static capture inside the same frame, labelled "Live site blocks embedding" or "Private work", with an "Open live site" link when public.
- Loading rules: iframes mount only when in view and idle (IntersectionObserver), one live desktop iframe at a time on home, `loading="lazy"`, `referrerpolicy="no-referrer"`, `sandbox="allow-scripts allow-same-origin allow-forms allow-popups"` (never `allow-top-navigation`), meaningful `title`. They never count toward LCP and the budgets check treats them as lazy third-party.
- Home "Selected work" cards: replace the scrolling static capture with the desktop DeviceFrame showing the live site (poster capture until mounted, so the site's own scroll animations play for real). Whole card links to the project page (see P4).
- Project detail pages (feedback 10): keep everything else. Add a "Browse it live" section with three frames: desktop, tablet and phone. Hover or focus scales a device to 1.25 (transform on wrapper, `z-index` raise, others dim slightly); click or Enter toggles a focused state that scales it to fill the container (about 1.6) with a close button and Escape. Frames are interactive (pointer events on) so users can browse. Phone and tablet stack vertically on small screens and do not scale on touch. No-JS shows the static captures.

### P4 Links everywhere and categories (feedback 5, 6)
- Every project mention on the landing page opens its detail page: work cards, flip-card back links, skills "used in" links, category chips, experience related-project links, ticker items if they name projects, footer. Use the stretched-link pattern (one real `<a>` per card with a `::after` covering the card) so the whole card, name, pill and thumbnail are clickable with one accessible link. Earlier-work entries have no detail page, so they stay plain text.
- Categories (feedback 5): replace the flat chip list with a categorised block. Heading row per category with a large title, a count badge and a colour band from the pastel palette; projects of that category listed under it as pills. Alternative layout if it reads better in review: tab bar "All plus 6 categories" with counts and the active tab filled. The category must be the first thing the eye reads.

### P5 Skills section redesign (feedback 7)
- The section must fit about 1.2 viewport heights on desktop and about 2 on phone. New layout: a "Core stack" strip of the 11 core skills (logo, name, big), then a two-pane picker: category list on the left (10 categories with counts), the selected category's skills as chips on the right, and a "Used in" panel under the chips showing project links for the selected skill (or the category if none is selected). Mobile: category tabs scroll horizontally, chips wrap, panel below.
- All 77 skills stay in the DOM and readable without JS (no-JS shows grouped lists); keyboard users get arrow keys on the tablist (`role="tablist"`, `aria-selected`, roving tabindex). Text at least 18 px.

### P6 Process and experience roadmap (feedback 8, 9)
- "How I work" becomes six steps (copy approved by the owner, polish wording with humanizer, keep meaning):
  1. Understand. I learn about the project or the problem and picture what the client describes.
  2. Ask. I ask follow-up questions and research the domain.
  3. Propose. I propose one solution, or several, depending on the project or problem.
  4. Build a first version. I build the MVP, or a trial demo for ERP work, following industry standards for frontend, backend, data security and scalability.
  5. Agree scope. Once the features are final, I share milestones, pricing and, for ERP, training for each module.
  6. Hand over. Final handover with technical docs and plain-language docs for future use and troubleshooting.
  Layout: 3 by 2 grid of numbered colour cards on desktop, one column on phone; keep the connecting line draw and number pop animations.
- Experience becomes a roadmap: an SVG spline that winds in curves through the whole career. Start node is "I am here" (current freelance role, 2026) with a pulsing marker; the path curves back through ITH Technologies (2023 to 2025), House of THL (2022 to 2023) and the founder years (2020 to 2022), ending at Education (2020). Each node opens a card (alternating sides on desktop, left rail on phone) with the role, months, company, location and all bullets, plus related project links. The path draws with scroll (stroke-dashoffset, ScrollTrigger scrub) and a marker dot travels along it. Static full path and all cards visible with reduced motion or no JS.

### P11 Arcade: keep Ping Pong and add similar games (owner, 2026-12-03)
The old site had an arcade with a Pong game (master: `src/components/arcade/{pong-engine.ts,ReelPong.tsx,games.ts,useGameInput.ts}`, route `/arcade`; read it with `git show master:<path>`). It was removed in the redesign; restore it and add more small games of the same kind.
- Route `/arcade`, lazy-loaded (SSR-eager/client-lazy like the case pages), linked from the footer and the Menu ("Arcade") and from a small teaser card on the home page near the contact section. Designed in the pastel system (cream, ink, colour blocks, pill buttons, display type). One h1, meta title/description, sitemap entry, llms.txt line, no game copy from the old "Archive Quest" (no levels, XP, tapes).
- Games (generic mechanics, original names and art, no clones of trademarked titles): 1) Pong (restored from master, one player against a simple AI, first to 7), 2) Brick Breaker (paddle, ball, bricks shaped like "bugs" to squash, 3 lives), 3) Snake (collect tech logos from the existing icon sprite, grows, speeds up), 4) Dodge (avoid falling blocks, survive as long as possible). A game picker (cards with a pastel colour each and a tiny preview) and a shared shell: start, pause, restart, score, best score in `localStorage` (try/catch), sound off by default.
- Controls and access: keyboard (arrows/WASD, Space to pause), pointer drag, touch swipe/drag with on-screen buttons on phones; never trap focus (Escape leaves; Tab order stays logical); games start only on user action; canvas has an `aria-label` and a text status region (`aria-live="polite"`) for score and game over; `prefers-reduced-motion` lowers particle effects and screen shake but the games still work. Game loops run on the single GSAP ticker or a fixed-step loop driven by it, pause when the tab or the canvas is off screen, and clean up on navigation.
- Budgets: the whole arcade route chunk at most 40 KB gz, each game lazy-loaded when picked; no new dependency; first-view budgets of other pages unchanged. Tests: unit tests for each game's engine (pure functions: collision, scoring, win/lose), e2e for the route (renders, picker, start/pause/restart, keyboard, no console errors, axe 0 serious, mobile 390 layout without overflow).

### P7 QA
- Tests: update/add e2e for letters intro (full name visible, no clipping at 1440, 1024, 390, 375x667), all project links resolve, categories visible, skills picker (keyboard, no-JS), six steps, roadmap, device frames (hover scale, click focus, Escape, framable fallback). Axe 0 serious, budgets green, CLS 0, mobile LCP under 2.5 s.
- One blind Opus jury pass, fix list, one more pass only if a category is below 7. Stop looping after two passes and report.

### P10 Polish to 8 or above in every category (runs after P7, before P8)
Goal: after all development is complete, a blind jury scores every category at 8 or above (Design, Usability, Creativity, Content and the six developer areas). Method per round:
1. Evidence: production build served from a copy, `audit.mjs`, `shoot.mjs --crawl --nav` (run in the background, poll), then a fresh blind Opus critic (jury skill brief in `skills-src/skills/jury/references/quality-bar.md`; never show it earlier scores or the plan).
2. For every category below 8, a Sonnet agent loads the matching skills (via the Skill tool) and fixes only that category's findings:
   - Design (40%): `better-interface`, `better-layout`, `better-typography`, `better-colors`, `impeccable` (critique, polish, distill), `taste-skill`.
   - Usability (30%): `better-interface`, `better-accessibility`, `better-layout` (grouping, reading order, responsive), `better-writing` (labels, hints, errors).
   - Creativity (20%): `taste-skill`, `impeccable` (bolder, delight), `emil-design-eng` (details that make it feel great).
   - Content (10%): `better-writing`, `humanizer`; content gaps that need the owner (portrait, case-study notes, testimonials, availability, reply time) are listed, never invented.
   - Animations/Transitions: `better-ui` (motion, shadows, icon states), `emil-design-eng`, `impeccable` (animate); also check hover, focus and press states on every primary target.
   - Accessibility: `better-accessibility`, `better-colors` (contrast), axe, keyboard pass, reduced motion.
   - WPO / Responsive: `vercel-react-best-practices`, `playwright-best-practices` (perf budgets, mobile layouts), 390 and 375x667 checks.
   - Semantics/SEO and Markup: audit.mjs, JSON-LD and meta checks.
   There is no skill literally named "better-animate"; motion work uses `better-ui`, `emil-design-eng` and `impeccable`.
3. Rebuild, rerun tests and budgets, rescore with a NEW blind critic. At most three rounds. Stop earlier when every category is 8 or above. If a category stays below 8, report the reason (for example missing owner content) and the evidence instead of looping.
4. Constraints carry over: keep the project index and detail pages as they are unless a finding is a bug; no invented facts; reduced motion and no-JS stay complete.

### P8 A/B test with micro-frontends (new)
Decisions (owner, 2026-12-03): variant A (current master) is the default; variant B is opt-in until the test starts, then visitors are split 50/50 by the router; if B wins, the router default flips to B. The three owner inputs (Vercel projects, domain assignment, A-patch consent) are deferred until P8 is reached; do not ask for them earlier.
Goal: run the current master site (variant A, untouched) against this redesign (variant B) on the same domain and measure which converts better.
- Repos: master of `hamzam999/hamza-modern-portfolio` stays as it is and keeps serving variant A. `hamzam999/hamza-portoflio-v2` (empty) receives this branch's code as its `master` (variant B) once the owner approves the push access request. Both repos hold the redesign code; only B deploys it.
- Architecture: two independent static deployments (A and B) behind a tiny router project (third repo or a folder in v2, deployed on the production domain). The router is a Vercel Edge Middleware (`@vercel/edge`, `middleware.ts`): on first visit it picks a variant (50/50 by default, configurable via env `AB_SPLIT`), stores it in a first-party cookie `ab_variant` (365 days), and rewrites the request to the chosen deployment's URL (`A_ORIGIN` or `B_ORIGIN`, env vars), keeping the public URL the same. Sticky per visitor, so a returning visitor always sees the same variant. Query override `?variant=a|b` for QA. Known bots (Googlebot, Bingbot, social preview crawlers) always get A so SEO and link previews stay stable; each variant sets the same canonical URL and `noindex` is not used.
- Measurement: each variant sends `ab_variant` as a Clarity custom tag and a GTM `dataLayer` event (`ab_view`) after consent, plus conversion events: `cta_start_project`, `cta_hire_me`, `email_copy`, `email_click`, `linkedin_click`, `project_open`, `scroll_75`, `time_60s`. Both codebases need the same event names; A needs a small, separate patch on a branch (master stays untouched; the patch lives in the router as a script injected at the edge only if the owner approves, otherwise A is measured through the router's own page-view and outbound-link redirect events).
- Deliverables: router project with README (env vars, how to deploy, how to read results in Clarity/GTM), the B deployment config for v2, an events spec shared by both variants, and a decision rule (for example 1,000 visits per variant or 4 weeks, primary metric: contact click rate).
- Google Analytics 4 tracking (the site already loads GTM then GA4 through `src/lib/analytics.ts` after consent): both variants push `ab_assignment` to the `dataLayer` on first view with `{ab_variant: 'a'|'b'}` and set `ab_variant` as a GA4 user property (GTM: GA4 Configuration tag, Fields to Set / User Properties `ab_variant` = dataLayer variable). Conversion events use the same names in both variants (`cta_start_project`, `cta_hire_me`, `email_copy`, `email_click`, `linkedin_click`, `project_open`, `scroll_75`, `time_60s`) and are marked as key events in GA4. In GA4 the owner creates a custom dimension `ab_variant` (scope: user) and a second one scoped to events, then compares variants in Explore (free form: rows = ab_variant, values = users, sessions, engagement rate, key events per user). GA4 does not compute significance: use the event counts in an A/B significance calculator, or export to BigQuery. Same GA4 property and measurement ID on both variants so a visitor is one user.
- P9 (after everything else, ask the owner first): a small "Switch to the other version" button on both variants for manual switching (sets the `ab_variant` cookie via the router and reloads). Variant A is untouched master, so adding the button to A needs the owner's explicit yes; do not build it before asking.

## Order and dependencies
P1, P2 (independent of P3), P3, P4 (needs P3 card), P5, P6, P11 (arcade), P7, then P10 (polish to 8+), then P8, then P9 (ask first). P1 to P6 may be split across two agents only if they touch disjoint files; default is one agent at a time.

## Watchdog (event-driven, no polling)
No recurring checks. The main session runs one package agent at a time. When a package agent ends, the main session commits, pushes, updates the status table and starts the next package. When an agent stops on a usage limit, its failure message names the reset time: the main session then schedules ONE one-shot wake-up at reset time plus 5 minutes (`send_later`), and that wake-up resumes the same agent with SendMessage (or starts the next package if none is running). That is one wake-up per five-hour session instead of one every 30 minutes, so almost no credits are spent waiting. Safety net: if a session restarts, scheduled one-shots survive; the first message after any restart re-reads this file and `git status` and continues from the first pending package. The chain stops after P7, at P8 owner input, or when the owner says stop.

## Status table (agents update this)
| Package | Status | Commit | Notes |
|---|---|---|---|
| P1 Header logo and palette | done | 72b03ea | Hamza glyph via Noto Sans Arabic 700 subset (736 B, inlined, not preloaded); --rose replaced by --aqua #cdeff0 |
| P2 Hero letters intro | pending | | |
| P3 Device frames and live previews | pending | | |
| P4 Links and categories | pending | | |
| P5 Skills redesign | pending | | |
| P6 Process and roadmap | pending | | |
| P11 Arcade (Pong plus 3 games) | pending | | |
| P7 QA and jury | pending | | |
| P10 Polish to 8+ with skills | pending | | |
| P8 A/B router and v2 repo | pending | | |
| P9 Version switch button | pending, ask owner first | | |
