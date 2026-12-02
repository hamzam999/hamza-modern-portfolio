# Mohammad Hamza: portfolio

"The Trace": a prerendered Vite + React 19 + TypeScript portfolio for erhamza.tech. The home page draws a career as a performance trace: roles and projects are bars on a time axis, each one a slit through a real screenshot, measured against the 6.94 ms frame budget of NAVIG. Plain CSS with design tokens, a small GSAP + Lenis engine for scroll, reveals, loader and page transitions, an optional OGL (WebGL) background on capable desktops, and generated SEO and GEO files. Without JavaScript the prerendered HTML is the whole site. The binding design document is [`DESIGN.md`](DESIGN.md).

Routes: `/` (home), `/projects` (work index), `/projects/:slug` (18 case pages, two tiers) and a real 404.

## Setup

```bash
npm ci
npm run dev        # Vite dev server
```

## Scripts

| Command | What it does |
|---|---|
| `npm run typecheck` | `tsc --noEmit` (strict, covers `src` and `tests`) |
| `npm run test` | Vitest unit tests (content guardrails, format, trace data, JSON-LD, engine lifecycle) |
| `npm run build` | Media, client and SSR builds, prerender every route, SEO files (robots, sitemap, llms.txt, per-project Markdown), OG images, budget check |
| `npm run build:e2e` | Same build in `e2e` mode (exposes `window.__engine` test hooks), without the budget check |
| `npm run preview` | Serve the production build |
| `npm run test:e2e` | Playwright: every spec on every installed project, then the `@throttle` specs alone with one worker (4x CPU budgets need an idle machine). `@visual` is excluded |
| `npm run test:visual` | Visual baselines only (`-- --update-snapshots` after a reviewed change; baselines are not committed yet) |
| `npm run shots` | Review screenshots of every route at 360, 390, 768, 1024 and 1440 into `test-results/shots/` |
| `npm run lhci` | Lighthouse CI on `/`, `/projects` and `/projects/navig`: mobile (`lighthouserc.json`) then desktop (`lighthouserc.desktop.json`); set `CHROME_PATH` if Chrome is not found |
| `npm run budgets` | Byte budgets from `dist/` plus content guards (see below). Run it on a production build, not an e2e build |
| `npm run media`, `fonts`, `icons`, `logo`, `seo` | Individual asset and SEO generators |

Playwright uses the browsers in its cache. If the cached Chromium revision differs from the one the installed Playwright expects, the config falls back to any cached Chromium. WebKit and Firefox projects only run when those browsers are installed (always in CI).

## Test suites

Unit (`src/**/*.test.ts`): `content/guardrails` (no phone number, no en or em dashes in visible copy, banned words, corrected facts), `content/projects`, `content/format`, `content/trace`, `content/tech`, `seo/jsonld`, `engine/lifecycle` (boot runs once, cleanup and enter leave nothing behind), `motion/traceLayout`.

End to end (`tests/e2e/`, against the e2e build): `smoke`, `shell` (header, menu dialog, footer), `seo` (head tags, JSON-LD, sitemap of 20 URLs, 404), `a11y` (axe, WCAG 2.0 to 2.2 AA, zero serious or critical; keyboard path), `motion` (reduced motion, forced colors), `transition` (curtain, focus on `#main`, ScrollTrigger count over five round trips, no curtain on back), `nojs`, `gl-gating` (no canvas with reduced motion, Save-Data, phones or without WebGL), `loader` (hidden within 2600 ms, skipped on later loads), `vitals` (CLS; `@throttle` mobile LCP and CLS), `visual`, `shots`.

## Budgets (gzip)

Initial JS 170 KB; GL runtime chunk 20 KB; Project route chunk 25 KB; any other lazy chunk 15 KB; total JS 300 KB; CSS 30 KB; at most 4 font files, 2 preloaded, 100 KB preloaded; first-view transfer 480 KB (HTML, JS, CSS, preloaded fonts); full-page image caps. Guards fail the build on a phone-number pattern, removed project names, old game wording (`XP`, `Passport`, `Archive Quest`, `aq:v1`), `__engine` hooks in a production build, `gsap` or `lenis` in the SSR bundle, stale generated files in `public/`, and OG images over 300 KB. Lighthouse thresholds: performance 0.95 mobile and 0.90 desktop, accessibility 1, SEO 1, LCP 2000 ms, CLS 0.05, TBT 150.

## Content

All site content is typed data in `src/content/` (types in `src/types/content.ts`). Facts come from the owner's resume and project list; the owner's answers in `docs/OWNER_ANSWERS.md` win over the resume and the CSV. Counts (for example the number of projects) are derived from the data, never typed in. The phone number is never published.

## Media workflow

`npm run shots:projects [-- slug ...] [--force]` captures every live project (`link.kind === 'live'`) into `media-src/projects/<slug>/desktop-full.png` (1440x900) and `mobile-full.png` (390x844 at 2x); see the tweaks table at the top of `scripts/capture-project-shots.mjs` for per-site handling. `npm run media` (part of the build) turns them into responsive heroes, captures and the capped `full-desktop.webp` / `full-mobile.webp` layouts shown on case pages. Projects without a capture use a typographic fallback. `media-src/` is not shipped.

## Hosting

Static output in `dist/`, configured for Vercel by `vercel.json` (clean URLs, caching, real 404). Confirm a 404 status for unknown paths on the first deploy.

## Technology icons

Technology logos come from open-source libraries, extracted at build time by `npm run icons` into `public/art/tech-sprite.svg` (the libraries are devDependencies and never enter the client bundle). Sources: [Simple Icons](https://simpleicons.org) (CC0-1.0) and [Devicon](https://devicon.dev) (MIT). Logos are trademarks of their owners. Technologies without a library icon show a neutral initial chip. See `docs/ICON_LICENSES.md`.

## Deployment and generated files

Deploy with `npm run build` (set in `vercel.json` as `buildCommand`, output `dist`), not a bare `vite build`: the full build runs the media pipeline, prerenders every route, writes `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt` and `projects/<slug>.md` (also committed under `public/` so a plain `vite build` and `npm run dev` still serve them) and generates the Open Graph images. `npm run budgets` fails when the committed `public/` copies are stale.
