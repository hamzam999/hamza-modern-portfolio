# A/B testing: variant A (master) against variant B (redesign)

Variant A is the current master site and stays the default. Variant B is this redesign. A router on the production domain splits visitors between them; GA4 (through GTM) measures which one gets more contact clicks.

Status: everything below is built except the parts that need owner input: the Vercel projects, the domain assignment and the consent to add the A snippet to master. Nothing is deployed and no Vercel API was called.

## Architecture

```
                         visitor (browser)
                                |
                  https://<production domain>/...
                                |
                +-------------------------------+
                |  ab-router  (Vercel Edge      |
                |  Middleware, own project)     |
                |  1. SEO file or AB_FORCE?     |
                |  2. ?variant=a|b  (QA)        |
                |  3. cookie ab_variant         |
                |  4. bot? -> A, no cookie      |
                |  5. AB_SPLIT_B random split   |
                |  sets cookie (365 d), rewrites|
                +---------------+---------------+
                       rewrite  |  rewrite
              +-----------------+-----------------+
              v                                   v
     A_ORIGIN (project A)                B_ORIGIN (project B)
     master repo, static                 this repo, static
     ab-a.js (optional, needs owner yes) src/lib/ab.ts (built in)
              |                                   |
              +----------- dataLayer -------------+
                                |
                     GTM container (one, shared)
                     GA4 Configuration tag, same measurement ID
                                |
                               GA4  (user property ab_variant)
```

The URL never changes (rewrite, not redirect). Both variants serve the same locale URLs (`/ar /de /es /fr`), so the prefix is kept. Details and deploy steps: `ab-router/README.md`.

## Event spec (both variants must implement it)

Every event goes to `window.dataLayer` only after analytics consent (`localStorage` `consent:v1` is `granted`). Nothing is queued before consent. No personal data: no email address, no link text, no full URLs. Parameters on every event: `ab_variant` (`a` or `b`) and `page_locale` (`en ar de es fr`).

| Event | Trigger | Extra parameters |
|---|---|---|
| `ab_assignment` | First view in a session (once per session). Also sets the user property: the `ab_variant` key is in the same push. | `ab_source`: `router` (cookie present), `override` (`?variant=` in the URL), `direct` (no cookie, not through the router), `mismatch` (cookie says the other variant) |
| `cta_start_project` | Click on the hero "Start a project" button. | none |
| `cta_hire_me` | Click on the header "Hire me" link (A: the equivalent hire button, set `data-ab="cta_hire_me"` there). | none |
| `email_copy` | Click on the "Copy email" button. | none |
| `email_click` | Click on any `mailto:` link. | none |
| `linkedin_click` | Click on any link to `linkedin.com`. | none |
| `project_open` | Click on a link to `/projects/<slug>` (any language prefix). | `project_slug` |
| `ab_switch` | Click on the "Switch to the classic version" link (B) or "Switch to the new version" link (A) when `VITE_AB_SWITCH=1`. A plain link to `?variant=<other>`, so the router sets the cookie. | `ab_from` (`b` in B, `a` in A), `ab_to` (the other one) |
| `scroll_75` | The bottom of the viewport reaches 75 percent of the page height (once per session). | none |
| `time_60s` | 60 seconds with the tab visible (once per session). | none |

Variant B implements this in `src/lib/ab.ts` (lazy chunk, one delegated click listener, one scroll listener, one timer; `data-ab="<event>"` overrides the mapping on any element). Variant A uses `ab-router/a-snippet/ab-a.js`, which is NOT applied anywhere: adding it to master needs the owner's explicit yes. Microsoft Clarity also gets the custom tag `ab_variant` (B does this in `analytics.ts` after Clarity starts; the A snippet calls `clarity('set', 'ab_variant', 'a')` if Clarity is present).

The `ab_switch` link is rendered only when the build env `VITE_AB_SWITCH` is `1` (A and B projects behind the router). It is a normal full page load, never a client-side route.

Event names must not be renamed in one variant only. A rename means a change in both and in GA4.

## GA4 and GTM setup (owner)

1. Use the same GTM container and the same GA4 measurement ID on both variants, so one visitor is one user. The router keeps one domain, so one cookie jar and one GA client ID.
2. In GTM create a Data Layer Variable `dlv - ab_variant` (name `ab_variant`, version 2).
3. In the GA4 Configuration tag (or the Google tag settings) add under Fields to Set / User Properties: `ab_variant` = `{{dlv - ab_variant}}`. Because `ab_assignment` is the first push, the property is set on the first hit of a session.
4. Create one GA4 Event tag per event name in the table (trigger: Custom Event, event name equals the name; event parameters `ab_variant` = `{{dlv - ab_variant}}`, `page_locale` and, for `project_open`, `project_slug`). One regex trigger `^(ab_assignment|cta_start_project|cta_hire_me|email_copy|email_click|linkedin_click|project_open|scroll_75|time_60s)$` with the event name variable `{{Event}}` as the GA4 event name is enough.
5. GA4 Admin, Custom definitions: create a user-scoped custom dimension `ab_variant` (user property `ab_variant`), and an event-scoped custom dimension `ab_variant` (event parameter `ab_variant`). Add event-scoped `page_locale` and `project_slug` if you want those breakdowns. Dimensions start filling from creation, not retroactively.
6. GA4 Admin, Events: mark `cta_start_project`, `cta_hire_me`, `email_copy`, `email_click`, `linkedin_click` as key events. Keep `project_open`, `scroll_75`, `time_60s` as engagement indicators (key events only if you want them in the rate).
7. Explore, Free form: rows = `ab_variant` (user-scoped), values = Users, Sessions, Engagement rate, Key events per user. Segment or comparison on the user property `ab_variant` for deeper cuts (for example by `page_locale`).
8. GA4 does not compute statistical significance. Take Users and Users with a contact event per variant and run `node ab-router/scripts/significance.mjs`, use any online two-proportion calculator, or use the GA4 BigQuery export.
9. Check in GTM Preview (and GA4 DebugView) that `ab_assignment` appears once per session and that the user property is on every later hit. Bots never get a cookie and see no banner, so they send nothing.

## Decision rule

- Run until each variant has at least 1,000 visits (sessions), or 4 weeks, whichever is later. Do not stop at the first significant result (peeking inflates false wins).
- Primary metric, contact click rate: users with at least one of `email_click`, `email_copy`, `cta_hire_me`, `cta_start_project`, divided by users, per variant. In GA4 build a segment "contact intent" (event is any of those four, user scope) and compare users in the segment over total users per `ab_variant`.
- Secondary (not for the decision): `linkedin_click`, `project_open` per user, `scroll_75` rate, `time_60s` rate, engagement rate.
- B wins if the contact click rate is higher and two-sided p is below 0.05 (95 percent CI of the difference above 0). A wins likewise. Otherwise keep A, the default.
- Only visitors who accepted analytics are counted. The split is by visitor, so the counted groups stay comparable, but rejecting rates may differ between variants; check the share of `ab_assignment` per variant against the 50/50 split. A clear imbalance points to a bug (a bot filter, a cached page), not to a result.
- Sanity: the `ab_assignment` share by `ab_variant` should be close to `AB_SPLIT_B`. Also check that no user has both values.

### Two-proportion z-test

For variant counts `x` converted of `n` users, `p = x / n`:

```
p_pool = (xA + xB) / (nA + nB)
z      = (pB - pA) / sqrt( p_pool * (1 - p_pool) * (1/nA + 1/nB) )
p-value (two-sided) = 2 * (1 - Phi(|z|))
95% CI of (pB - pA) = (pB - pA) +/- 1.96 * sqrt( pA(1-pA)/nA + pB(1-pB)/nB )
```

Script: `node ab-router/scripts/significance.mjs <usersA> <convertedA> <usersB> <convertedB>`, for example `node ab-router/scripts/significance.mjs 1000 52 1000 71` prints the rates, z, p-value, the 95 percent interval and a verdict. It assumes independent users and a fixed sample size.

## Start, stop, switch

See `ab-router/README.md`: `AB_SPLIT_B=50` starts, `AB_SPLIT_B=0` stops new assignments, `AB_FORCE=a` is the kill switch, `AB_FORCE=b` plus `SEO_VARIANT=b` flips the default after B wins. SEO files (robots.txt, sitemaps, llms files) and bots always follow `SEO_VARIANT` (default A) so SEO and link previews stay stable.

## What the owner provides (deferred on purpose)

1. Two Vercel projects (A from master, B from the redesign repo) and a third for the router with Root Directory `ab-router`, plus their origin URLs for `A_ORIGIN` and `B_ORIGIN`.
2. The production domain moved to the router project.
3. A yes or no on adding `ab-router/a-snippet/ab-a.js` to master. Without it, variant A sends no events and the comparison is not possible in GA4 (the router cannot see clicks). Alternative without touching master: none that measures conversions; page views alone can come from the GA4 Config tag already on A, but not the conversion events.
4. GTM and GA4 changes from the section above.

## Open points

- Variant B has no separate "Hire me" button beyond the header link `a.hire`; `cta_hire_me` maps to it. If A has no equivalent, compare on the other three events or add `data-ab` to A's nearest button (needs the owner's yes).
- P9, the manual switch link: built in B (`VITE_AB_SWITCH=1`, off by default). The owner decided it goes on both variants; the A side lives on the A branch and must send `ab_switch` with `ab_from: 'a'`, `ab_to: 'b'` and link to `?variant=b`. Visitors who switch are counted in the variant they land in, so switching can blur the comparison: read `ab_switch` counts per variant and exclude users with both values from the decision if they are more than a few percent.
