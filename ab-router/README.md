# ab-router

A tiny standalone Vercel project that splits visitors between two deployments of the portfolio on one domain:

- Variant A: the current master site (default).
- Variant B: the redesign (this repo's main app).

It is a Vercel Edge Middleware (`middleware.ts`). Every request, assets included, is rewritten (not redirected) to the chosen variant's origin, so the browser URL never changes and one visitor never mixes the two builds. It is not part of the site's build, lint or tests (the root `tsconfig.json`, `vitest.config.ts` and `playwright.config.ts` only look at `src`, `tests` and the root config files).

Full design, event spec and GA4 steps: `../docs/AB_TESTING.md`.

## Behaviour

| Rule | What happens |
|---|---|
| `AB_FORCE=a` or `b` | Everybody gets that variant. Cookie and `?variant=` are ignored, no cookie is set. SEO files still follow `SEO_VARIANT`. |
| `/robots.txt`, `/sitemap*.xml`, `/llms*.txt` (also under `/ar /de /es /fr`) | Always `SEO_VARIANT` (default A). No cookie. |
| `?variant=a` or `?variant=b` | QA override: sets the cookie, nothing else is stripped from the URL. |
| Cookie `ab_variant` = `a` or `b` | Sticky: that variant. An invalid value is ignored. |
| Known bots, link previews, headless and Lighthouse user agents | `SEO_VARIANT` (default A), no cookie. |
| Human, no cookie | `AB_SPLIT_B` percent get B, the rest A, then the cookie is set. `AB_SPLIT_B=0` (default) means the test is off: everybody gets A and no cookie is set (so starting the test later still reaches everyone). |
| `/__ab` | JSON health: which env vars are present, split, force. No secrets or origin URLs. |

The cookie: `ab_variant=<a|b>; Max-Age=31536000; Path=/; SameSite=Lax; Secure`, first party, not HttpOnly (the pages read it for analytics).

Responses carry `X-AB-Variant`, `Vary: Cookie`, and the origin's own `Cache-Control` (a response that sets the cookie is `private, no-cache`). Redirects from the origin are passed through with `Location` mapped back to the public host. Hop-by-hop headers are stripped both ways. The logic is in `src/decide.ts` and `src/proxy.ts` (pure, unit tested); `middleware.ts` only does the I/O.

## Environment variables

See `.env.example`. `A_ORIGIN` and `B_ORIGIN` are required (deployment URLs of the A and B projects, no trailing slash). `AB_SPLIT_B`, `AB_FORCE` and `SEO_VARIANT` are optional.

## Deploy on Vercel (owner steps, nothing here deploys itself)

1. Keep the two variants as separate Vercel projects: A from the master repo, B from the redesign repo. Each keeps its own production and preview URLs. Note the stable production URL of each.
2. Create a third project from this repo with Root Directory `ab-router`. Framework preset: Other. No build command is needed (`vercel.json` sets an empty build and `public/` as output).
3. In the router project add the environment variables: `A_ORIGIN`, `B_ORIGIN`, `AB_SPLIT_B=0` (and optionally `AB_FORCE`, `SEO_VARIANT`). Redeploy after any change (middleware reads env at deploy time).
4. If the A or B projects use Vercel Deployment Protection, allow the router to reach them (disable protection for production, or add a bypass), otherwise the router gets a login page.
5. Attach the production domain to the router project, and remove it from the A project. A and B are then reachable only by their `*.vercel.app` URLs and through the router. Both variants must set the same canonical URL (the production domain).
6. Check `https://<domain>/__ab`: `ok: true`.

## Version switch link (P9)

Both variants can show a small pill, "Switch to the classic version" (footer, and header from 1000 px), that links to the current page plus `?variant=a`. The router sets the `ab_variant` cookie from `?variant=` and rewrites to that variant, so the visitor stays on A afterwards (the same QA override as above, just offered to visitors). Set `VITE_AB_SWITCH=1` on the A and B projects when they are served behind the router, and redeploy them (it is a build-time variable). It is off by default, so standalone deploys render nothing. `AB_FORCE` ignores `?variant=`, so while it is set the link has no effect: remove the link (unset the variable) or the force. The click sends the `ab_switch` event (`docs/AB_TESTING.md`) after consent.

## Start, stop, switch

- Start the test: set `AB_SPLIT_B=50`, redeploy.
- Pause new assignments: set `AB_SPLIT_B=0`. People who already have a cookie keep theirs.
- Kill switch (everybody to A at once): set `AB_FORCE=a`, redeploy. Remove it to resume.
- B wins: set `AB_FORCE=b` and `SEO_VARIANT=b`, redeploy. Later move the domain to the B project and delete the router.
- Flip SEO files later: `SEO_VARIANT=b` moves robots.txt, sitemaps, llms files and all bots to B. Do it only when B's files are the ones you want indexed, and after B's sitemap and canonical URLs are verified.

## Rollback

Vercel keeps every deployment. In the router project open Deployments and promote the previous one (instant rollback), or set `AB_FORCE=a`. The A project is never changed by the router, so removing the domain from the router and re-attaching it to A restores the old setup.

## Tests

```
cd ab-router
npm install
npm test            # decide, proxy, middleware, significance script, A snippet
npm run typecheck
```

## Testing checklist (after deploy, replace `$D` with the domain)

```
D=https://example.com

# 1. Health
curl -s $D/__ab

# 2. New human: gets a cookie and a variant header (with AB_SPLIT_B=50 repeat a few times)
curl -si -A "Mozilla/5.0 Safari/605.1.15" $D/ | grep -iE "^(HTTP|x-ab-variant|set-cookie|vary|cache-control)"

# 3. Sticky cookie
curl -si -H "Cookie: ab_variant=b" $D/de/projects | grep -iE "^(HTTP|x-ab-variant|set-cookie)"     # B, no new cookie
curl -si -H "Cookie: ab_variant=a" $D/ar | grep -iE "^(x-ab-variant)"                              # A

# 4. QA override sets the cookie
curl -si "$D/?variant=b" | grep -iE "^(x-ab-variant|set-cookie)"

# 5. Bots get A and no cookie
for UA in "Googlebot/2.1" "Mozilla/5.0 (compatible; bingbot/2.0)" "facebookexternalhit/1.1" "Twitterbot/1.0" "LinkedInBot/1.0" "Slackbot-LinkExpanding 1.0" "WhatsApp/2.23" "Mozilla/5.0 HeadlessChrome/120 Chrome-Lighthouse"; do
  curl -si -A "$UA" $D/ | grep -iE "^(x-ab-variant|set-cookie)" | tr '\n' ' '; echo " <- $UA"
done

# 6. SEO files are always A (even with a b cookie)
curl -si -H "Cookie: ab_variant=b" $D/robots.txt | grep -iE "^(x-ab-variant|set-cookie)"
curl -si $D/sitemap.xml | grep -i "^x-ab-variant"
curl -si $D/de/llms.txt | grep -i "^x-ab-variant"

# 7. Assets follow the cookie (no mixed builds)
curl -si -H "Cookie: ab_variant=b" $D/favicon.svg | grep -iE "^(HTTP|x-ab-variant|vary)"

# 8. Language prefix kept
curl -sI -H "Cookie: ab_variant=b" $D/fr/projects/navig | head -1

# 9. Kill switch: set AB_FORCE=a, redeploy, repeat step 3: everything must say a
```

In a browser: open the domain in a private window, check the `ab_variant` cookie in DevTools (Application, Cookies), then `?variant=a` and `?variant=b` to compare the two. Without the router, `?variant=` does nothing.
