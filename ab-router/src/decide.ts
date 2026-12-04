/** Pure decision logic of the A/B router. No I/O, no globals: everything comes in through `DecideInput`. */

export type Variant = 'a' | 'b';

export const COOKIE_NAME = 'ab_variant';
export const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export type Reason = 'seo-file' | 'force' | 'override' | 'cookie' | 'bot' | 'split' | 'off';

export interface AbEnv {
  /** Percentage of new human visitors that get B. Unset, empty, invalid or <= 0 means the test is off. */
  AB_SPLIT_B?: string | undefined;
  /** "a" or "b" overrides everything except SEO files. */
  AB_FORCE?: string | undefined;
  /** Variant that serves SEO files and bots. Default "a". */
  SEO_VARIANT?: string | undefined;
}

export interface DecideInput {
  /** URL path, for example "/de/projects". */
  pathname: string;
  /** Value of the `ab_variant` cookie, or null/undefined when absent. */
  cookie?: string | null | undefined;
  /** Value of the `?variant=` query parameter, if any. */
  queryVariant?: string | null | undefined;
  userAgent?: string | null | undefined;
  env: AbEnv;
  /** A number in [0, 1), injected so tests are deterministic. */
  random: number;
}

export interface Decision {
  variant: Variant;
  /** True when the response must carry `Set-Cookie: ab_variant=...`. */
  setCookie: boolean;
  reason: Reason;
}

export const parseVariant = (v: string | null | undefined): Variant | null => {
  const s = v?.trim().toLowerCase();
  return s === 'a' || s === 'b' ? s : null;
};

/** Percentage 0..100 from env; anything unusable counts as 0 (test off). */
export function parseSplit(v: string | null | undefined): number {
  if (v == null || v.trim() === '') return 0;
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, n));
}

/** robots.txt, sitemap*.xml and llms*.txt, at the root or under a language prefix. */
const SEO_FILE = /^(?:\/(?:ar|de|es|fr))?\/(?:robots\.txt|sitemap[^/]*\.xml|llms[^/]*\.txt)$/i;
export const isSeoFile = (pathname: string): boolean => SEO_FILE.test(pathname);

/** Search engines, link-preview fetchers, headless and audit tools. These never get a cookie. */
const BOT_UA =
  /googlebot|google-inspectiontool|storebot-google|adsbot|bingbot|bingpreview|msnbot|duckduckbot|duckduckgo|yandex|baiduspider|baidu|applebot|facebookexternalhit|facebot|meta-externalagent|twitterbot|linkedinbot|slackbot|slack-imgproxy|whatsapp|telegrambot|discordbot|pinterest|embedly|skypeuripreview|headlesschrome|lighthouse|chrome-lighthouse|pagespeed|gtmetrix|\bbot\b|crawler|spider|slurp/i;
export const isBot = (ua: string | null | undefined): boolean => !!ua && BOT_UA.test(ua);

export function decide(input: DecideInput): Decision {
  const seo = parseVariant(input.env.SEO_VARIANT) ?? 'a';

  // (f) SEO files are stable: never split, never cookie, whatever else is set.
  if (isSeoFile(input.pathname)) return { variant: seo, setCookie: false, reason: 'seo-file' };

  // Kill switch: beats cookie and query. Sets no cookie, so lifting it restores the normal split.
  const forced = parseVariant(input.env.AB_FORCE);
  if (forced) return { variant: forced, setCookie: false, reason: 'force' };

  // (b) QA override sets the cookie.
  const q = parseVariant(input.queryVariant);
  if (q) return { variant: q, setCookie: true, reason: 'override' };

  // (a) Existing valid cookie is sticky. An invalid value is ignored and replaced below.
  const c = parseVariant(input.cookie);
  if (c) return { variant: c, setCookie: false, reason: 'cookie' };

  // (c) Bots and previews get the SEO variant and no cookie.
  if (isBot(input.userAgent)) return { variant: seo, setCookie: false, reason: 'bot' };

  const pct = parseSplit(input.env.AB_SPLIT_B);
  // Test off: everyone gets A and no cookie, so starting the test later still reaches them.
  if (pct <= 0) return { variant: 'a', setCookie: false, reason: 'off' };
  return { variant: input.random * 100 < pct ? 'b' : 'a', setCookie: true, reason: 'split' };
}

/** `Set-Cookie` value: 365 days, first-party, readable by page scripts (no HttpOnly) for analytics. */
export const cookieHeader = (v: Variant): string => `${COOKIE_NAME}=${v}; Max-Age=${COOKIE_MAX_AGE}; Path=/; SameSite=Lax; Secure`;

/** Reads one cookie value out of a `Cookie` request header. */
export function readCookie(header: string | null | undefined, name = COOKIE_NAME): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}
