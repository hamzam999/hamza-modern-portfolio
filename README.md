# Mohammad Hamza: portfolio

"Archive Quest": a prerendered Vite + React 19 + TypeScript + Tailwind CSS v4 portfolio built as a six-level run with a VHS-tape project shelf, a small arcade (Reel Pong, Brick Breaker, Snake, Dodge) and generated SEO/GEO files. The full plan is in [`docs/REVAMP_PLAN.md`](docs/REVAMP_PLAN.md); progress and deviations are in [`docs/DEV_STATUS.md`](docs/DEV_STATUS.md).

## Setup

```bash
npm ci
npm run dev        # http://localhost:3000
```

## Scripts

| Command | What it does |
|---|---|
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `npm run test` | Vitest unit tests |
| `npm run build` | Media, client and SSR builds, prerender every route, SEO files (robots, sitemap, llms.txt, per-project Markdown), OG images, budget check |
| `npm run build:e2e` | Same build in `e2e` mode (exposes `window.__aq` test hooks and `?shelfN=`), without the budget check |
| `npm run preview` | Serve the production build |
| `npm run test:e2e` | Playwright: every spec on every installed project, then the `@throttle` specs alone with one worker (4x CPU budgets need an idle machine) |
| `npm run test:e2e -- --grep @visual` | Visual snapshots only (`--update-snapshots` after a reviewed change) |
| `npm run shots` | Review screenshots of every route at 360, 390, 768, 1024 and 1440 into `test-results/shots/` |
| `npm run lhci` | Lighthouse CI: mobile (`lighthouserc.json`) then desktop (`lighthouserc.desktop.json`); set `CHROME_PATH` if Chrome is not found |
| `npm run budgets` | Byte budgets from `dist/` (initial JS 110 KB, shelf 18 KB, arcade 14 KB plus 14 KB per lazy game, CSS 22 KB, first-view fonts and transfer) plus content guards (no phone number, no removed projects) |
| `npm run media`, `urdu`, `grain`, `seo` | Individual asset and SEO generators |

Playwright uses the browsers in its cache. If the cached Chromium revision differs from the one the installed Playwright expects, the config falls back to any cached Chromium. WebKit and Firefox projects (`mobile-390`, `tablet-768`, `reduced-390`, `firefox-1440`) only run when those browsers are installed (always in CI), so their visual baselines must be generated there.

## Test suites (`tests/e2e/`)

`smoke`, `layout` (overflow, 44 px targets, ruler never covers content), `shell`, `levels` (includes `@nojs`), `game`, `shelf` (includes `@sheet`), `arcade`, `seo`, `a11y` (axe, WCAG 2.0 to 2.2 AA), `perf` and `vitals` (CLS, long tasks, INP proxy), `motion` (reduced motion, forced colors), `visual`, `shots`.

## Content

All site content is typed data in `src/content/` (types in `src/types/content.ts`). Facts come from the owner's resume and project list; the owner's answers in `docs/OWNER_ANSWERS.md` win over the resume and the CSV. Counts (for example the number of projects) are derived from the data, never typed in. The phone number is never published.

## Media workflow

`npm run shots:projects [-- slug ...] [--force]` captures every live project (`link.kind === 'live'`) into `media-src/projects/<slug>/desktop-full.png` (1440x900) and `mobile-full.png` (390x844 at 2x); see the tweaks table at the top of `scripts/capture-project-shots.mjs` for per-site handling. `npm run media` (part of the build) turns them into heroes (16:10 top crop), duotone covers (top of the mobile capture), hero prints and the capped `full-desktop.webp` / `full-mobile.webp` layouts shown on project pages. Projects without a capture use a typographic fallback poster. `media-src/` is not shipped.

## Hosting

A/B router: set the build variable `VITE_AB_SWITCH=1` (see `.env.example`) on the deployment that sits behind the router to show a footer link "Try the new version" (current page plus `?variant=b`, five languages). Unset by default, so standalone deploys have no such markup. When set, a click also pushes `ab_switch` (`ab_from: a`, `ab_to: b`) to the data layer, only after cookie consent. The same flag makes `index.html` load `public/ab-a.js`, which sends the A/B events of the shared spec (`ab_assignment`, `cta_hire_me`, `email_copy`, `email_click`, `linkedin_click`, `project_open`, `scroll_75`, `time_60s`, all with `ab_variant: a`) after consent; the Hire me and Copy email buttons carry `data-ab` for it. Event spec: `docs/AB_TESTING.md` in the v2 repo.

Static output in `dist/`, configured for Vercel by `vercel.json` (clean URLs, caching, real 404). Confirm a 404 status for unknown paths on the first deploy.

## Technology icons

Technology logos in the hero, the skills ticker and the skill tree come from open-source libraries, extracted at build time by `npm run icons` into `public/art/tech-sprite.svg` (nothing is drawn by hand; the libraries are devDependencies and never enter the client bundle). Sources: [Simple Icons](https://simpleicons.org) (CC0-1.0) and [Devicon](https://devicon.dev) (MIT). Logos are trademarks of their owners. Technologies without a library icon show a neutral initial chip. See `docs/ICON_LICENSES.md`.

## Deployment and generated files

Deploy with `npm run build` (set in `vercel.json` as `buildCommand`, output `dist`), not a bare `vite build`: the full build runs the media pipeline, prerenders every route, writes `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt` and `projects/<slug>.md` (also committed under `public/` so a plain `vite build` and `npm run dev` still serve them) and generates the Open Graph images. `npm run budgets` fails when the committed `public/` copies are stale. The home Open Graph image is a capture of the real hero: `npm run og:hero` (needs a prior build and Chromium) rewrites `media-src/og/home-hero.png`; the build itself needs no browser.
