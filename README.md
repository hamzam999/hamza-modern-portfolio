# Mohammad Hamza: portfolio

A prerendered Vite + React 19 + TypeScript portfolio for erhamza.tech, in five languages (English, Arabic, German, Spanish, French). Plain CSS with design tokens, one GSAP clock (with Lenis for smooth scroll), and generated SEO and GEO files. Without JavaScript the prerendered HTML is the whole site. The visual system is [`DESIGN.md`](DESIGN.md); the work packages that produced this version are in [`docs/PLAN_V2.md`](docs/PLAN_V2.md).

## What the site is

- **Home** (`/`): a pastel, cream-and-ink page. The hero name MOHAMMAD / HAMZA is real text whose letters fly in from scattered positions on load (in Arabic the words move as a whole, never split into joined letters), then the sections: About, What I build (flip cards), Work (device-frame cards), Skills (core stack strip plus a category picker with all 77 skills), How I work (six step cards), Experience (an SVG roadmap that draws on scroll), an Arcade teaser and Contact.
- **Device previews with recordings**: every Selected-work card and every project page shows the site inside a drawn device (browser window, iPad, iPhone-class phone). The default content is a short screen recording of the real site (WebM and MP4, poster first, played only while in view, one at a time on home, never under reduced motion or Save-Data). Sites that allow framing get a "Try it live" button that swaps in a sandboxed iframe; sites that block framing show the recording and an "Open live site" link; private work shows a typographic note.
- **Work** (`/projects`) and **18 case pages** (`/projects/:slug`), each with a "Browse it live" section of three devices (hover or focus scales, click or Enter expands, Escape closes).
- **Arcade** (`/arcade`): four small games (Pong, Brick Breaker, Snake, Dodge) with keyboard, pointer and touch controls, local best scores and sound off by default. Route and games are lazy chunks.
- **Five languages**: `en` at `/`, then `/ar/`, `/de/`, `/es/`, `/fr/` for every route (110 prerendered pages). `hreflang` with `x-default` = English, per-language `llms.txt`, right-to-left layout in Arabic with a self-hosted Noto Sans Arabic subset loaded only on `/ar`. Non-English text is machine-translated and flagged `reviewed: false` (see `docs/TRANSLATION_REVIEW.md`).
- **Favicons** are generated from `public/favicon.svg` (`npm run favicons`); the header logo is the same SVG.

## Two UIs

The repo holds two apps: the pop UI at the root (default) and the classic UI in `classic/`. Both are served at the same URLs: the header and floating switches save `ui` in `localStorage` and reload, and an inline script in `index.html` then replaces the page with the classic one for that path. `npm run build` builds both; classic lands in `dist/classic` (files only, never linked). The switch needs the built site: under `npm run dev` only the pop UI runs. Crawlers and visitors without storage always get the pop UI.

## Setup

```bash
npm ci
npm run dev        # Vite dev server
```

## Scripts

| Command | What it does |
|---|---|
| `npm run typecheck` | `tsc --noEmit` (strict, covers `src` and `tests`) |
| `npm test` | Vitest unit tests (content guardrails, catalogues have the same keys in every language, game engines, JSON-LD, engine lifecycle, `vercel.json` headers) |
| `npm run build` | Media, client and SSR builds, prerender every route in every language, SEO files, OG images, budget check |
| `npm run build:e2e` | Same build in `e2e` mode (exposes `window.__engine` test hooks), without the budget check. The e2e specs need this build |
| `npm run preview` | Serve the build with clean URLs and a real 404 |
| `npm run test:e2e` | Playwright: every spec on every installed project, then the `@throttle` specs alone with one worker. `@visual` is excluded |
| `npm run test:visual` | Visual baselines (`-- --update-snapshots` after a reviewed change) |
| `npm run budgets` | Byte budgets from `dist/` plus content guards. Run it on a production build |
| `npm run integrity` | Crawl of the prerendered `dist/` (see below). Run it after `npm run build` |
| `node scripts/axe-crawl.mjs` | Axe over every page type in every language at 1440 and 390 wide against a running preview (`BASE=http://localhost:4174`) |
| `npm run lhci` | Lighthouse CI on `/`, `/projects`, `/projects/navig`, `/arcade`, `/de/`, `/ar/`: mobile (`lighthouserc.json`) then desktop (`lighthouserc.desktop.json`); set `CHROME_PATH` if Chrome is not found |
| `npm run shots` | Review screenshots of every route at five widths into `test-results/shots/` |
| `npm run previews [-- slug] [--force]` | Record the screen recordings of the public sites (`scripts/record-previews.mjs`, Playwright plus ffmpeg), written to `public/projects/<slug>/preview-*` |
| `node scripts/check-framable.mjs` | Fetch each live site's headers and record whether it may be framed in `src/content/framable.json` |
| `npm run favicons` | Regenerate every icon from `public/favicon.svg` |
| `npm run media`, `fonts`, `icons`, `seo`, `og:hero`, `shots:projects` | Individual asset and SEO generators |

Playwright uses the browsers in its cache. If the cached Chromium revision differs from the one the installed Playwright expects, the config falls back to any cached Chromium. Run spec files in batches with `--workers=2` on a small machine.

## Tests

Unit (`src/**/*.test.ts`): content guardrails (no phone number, no en or em dashes in visible copy), project data, catalogues (same keys and placeholders in all five languages, header flags), game engines, JSON-LD, icons, previews manifest, engine lifecycle, `vercel.json`.

End to end (`tests/e2e/`, against the e2e build): `smoke`, `shell`, `seo`, `i18n` (per language: lang, dir, hreflang, no overflow, switcher), `a11y` and `a11y-input` (axe on every page type; keyboard walk of the home page in English and Arabic; reduced motion and no-JS home in every language), `home-*` (hero letters, links, categories, motion), `skills`, `process-roadmap`, `device-frames`, `device-mockups`, `device-videos`, `arcade`, `header-logo`, `transition`, `motion`, `nojs`, `vitals` (CLS; `@throttle` mobile LCP and CLS), `visual` (20 Chromium baselines: five page types in English and Arabic at 1440 and 390), `shots`.

Integrity crawl (`npm run integrity`): every route in every language has a file; every internal `href` and `src` resolves; `hreflang` is reciprocal and `x-default` is English; the sitemap equals the prerendered pages; one canonical and one `h1` per page; titles unique per language and at most 70 characters; no English catalogue string on a de, es, fr or ar page; no placeholder copy; no phone number; no em or en dash in the text of the Latin-language pages.

## Budgets (gzip)

Initial JS 160 KB for English and 185 KB for each other language (entry plus that language's pack); the animation engine (GSAP, ScrollTrigger, SplitText, Lenis, home motion) is its own chunk, 75 KB, fetched in parallel and booted after hydration, and entry plus engine together stay under 175 KB; Project route chunk 25 KB; Arcade route plus its games 40 KB; a language pack 25 KB; any other lazy chunk 15 KB; total JS per page 300 KB; CSS 30 KB; at most 4 font files, 2 preloaded, 100 KB preloaded; first-view transfer 480 KB; images 3800 KB; recordings at most 2.5 MB (desktop) and 2 MB (mobile), 7 MB of video per project page; home HTML has no iframe, no video and no video preload. Guards fail the build on a phone-number pattern, removed project names, game wording from the retired site, `__engine` hooks in a production build, `gsap` or `lenis` in the SSR bundle, stale generated files in `public/`, and OG images over 300 KB.

Lighthouse thresholds (`lighthouserc*.json`): accessibility 1 and SEO 1 on every URL, LCP 2000 ms, CLS 0.05, mobile performance 0.95 and desktop 0.98.

## Content

All site content is typed data in `src/content/` (types in `src/types/content.ts`), with the translated catalogues in `src/content/i18n/`. Facts come from the owner's resume and project list; the owner's answers in `docs/OWNER_ANSWERS.md` win over the resume and the CSV. Counts are derived from the data, never typed in. The phone number is never published. Owner-unconfirmed lines (availability, reply time, case-study notes) render only in the dev server.

## Hosting and headers

Static output in `dist/`, configured for Vercel by `vercel.json` (clean URLs, real 404). Hashed assets (`/assets/*`), fonts, the project recordings and posters (`/projects/*/preview-*`) and the favicons are cached for a year as `immutable`; other project images for a week; HTML is revalidated on every request (the Vercel default for static files). Every response carries `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` and a `Permissions-Policy` that turns camera, microphone and geolocation off. There is deliberately no `X-Frame-Options` and no `Content-Security-Policy`: the live-preview feature embeds third-party sites in iframes on this site and the analytics scripts (Google Tag Manager, Clarity) load from third-party origins, so a strict policy would break both; a `frame-ancestors` rule on this site is also unnecessary because nothing here is a sensitive framed surface. Because the recordings and favicons are not content-hashed, rename a file or add a query string if one is regenerated and must reach returning visitors before the year is up. Video range requests are served by Vercel's static file handling.

## A/B test (variant B)

This site is variant B of an A/B test against the older master site (variant A). `ab-router/` is a separate, tiny Vercel Edge Middleware project (own `package.json`, `npm test`, README) that splits visitors on one domain; it is not part of this site's build, typecheck or tests. `src/lib/ab.ts` (a lazy chunk, loaded only after analytics consent) pushes `ab_assignment` and the conversion events (`cta_start_project`, `cta_hire_me`, `email_copy`, `email_click`, `linkedin_click`, `project_open`, `scroll_75`, `time_60s`) to the GTM `dataLayer` with `ab_variant: 'b'`, and tags Clarity with `ab_variant`. Nothing is sent without consent. With `VITE_AB_SWITCH=1` at build time (off by default; see `.env.example`) a "Switch to the classic version" link (`?variant=a`) appears in the footer and, from 1200 px, in the header; it sends `ab_switch` after consent. Architecture, event spec, GA4 setup, decision rule and the significance script: [`docs/AB_TESTING.md`](docs/AB_TESTING.md). Nothing is deployed yet; the router needs the owner's Vercel projects and domain.

## Technology icons

Technology logos come from open-source libraries, extracted at build time by `npm run icons` into `public/art/tech-sprite.svg` (the libraries are devDependencies and never enter the client bundle). Sources: [Simple Icons](https://simpleicons.org) (CC0-1.0) and [Devicon](https://devicon.dev) (MIT). Logos are trademarks of their owners. See `docs/ICON_LICENSES.md`.

## Deployment and generated files

Deploy with `npm run build` (set in `vercel.json` as `buildCommand`, output `dist`), not a bare `vite build`: the full build runs the media pipeline, prerenders every route, writes `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt` (also per language) and `projects/<slug>.md`, and generates the Open Graph images. The generated text files are also committed under `public/` so a plain `vite build` and `npm run dev` still serve them; `npm run budgets` fails when those copies are stale.
