/**
 * Vercel Edge Middleware: picks variant A or B per visitor and serves it under the same public URL (rewrite, never redirect).
 * Logic lives in src/decide.ts and src/proxy.ts (pure, unit tested). This file only does the I/O.
 */
import { COOKIE_NAME, cookieHeader, decide, parseSplit, parseVariant, readCookie } from './src/decide';
import { downstreamHeaders, targetUrl, upstreamHeaders } from './src/proxy';

declare const process: { env: Record<string, string | undefined> };

/** Everything. Assets are rewritten too, so one visitor never mixes the two builds. Only Vercel internals are skipped. */
export const config = { matcher: '/((?!_vercel/).*)' };

const HEALTH_PATH = '/__ab';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body, null, 2), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

export default async function middleware(request: Request): Promise<Response> {
  const env = process.env;
  const url = new URL(request.url);

  // Health: which settings exist. Values of the origins are never printed.
  if (url.pathname === HEALTH_PATH) {
    return json({
      ok: Boolean(env.A_ORIGIN && env.B_ORIGIN),
      a_origin_set: Boolean(env.A_ORIGIN),
      b_origin_set: Boolean(env.B_ORIGIN),
      ab_split_b: parseSplit(env.AB_SPLIT_B),
      test_running: parseSplit(env.AB_SPLIT_B) > 0 && !parseVariant(env.AB_FORCE),
      ab_force: parseVariant(env.AB_FORCE),
      seo_variant: parseVariant(env.SEO_VARIANT) ?? 'a',
      cookie_name: COOKIE_NAME,
    });
  }

  // Loop guard: an origin that points back at the router would recurse forever.
  if (request.headers.get('x-ab-hop')) return new Response('ab-router loop detected', { status: 508 });

  const d = decide({
    pathname: url.pathname,
    cookie: readCookie(request.headers.get('cookie')),
    queryVariant: url.searchParams.get('variant'),
    userAgent: request.headers.get('user-agent'),
    env,
    random: Math.random(),
  });

  const origin = d.variant === 'b' ? env.B_ORIGIN : env.A_ORIGIN;
  if (!origin) return json({ error: `Missing ${d.variant === 'b' ? 'B_ORIGIN' : 'A_ORIGIN'}` }, 500);

  const method = request.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  let upstream: Response;
  try {
    upstream = await fetch(targetUrl(url, origin), {
      method,
      headers: upstreamHeaders(request.headers, d.variant, url.host),
      body: hasBody ? request.body : undefined,
      redirect: 'manual',
    });
  } catch {
    return json({ error: 'Origin unreachable', variant: d.variant }, 502);
  }

  const headers = downstreamHeaders(upstream.headers, {
    variant: d.variant,
    setCookie: d.setCookie ? cookieHeader(d.variant) : null,
    origin,
    publicOrigin: url.origin,
  });
  const nullBody = upstream.status === 204 || upstream.status === 304 || method === 'HEAD';
  return new Response(nullBody ? null : upstream.body, { status: upstream.status, statusText: upstream.statusText, headers });
}
