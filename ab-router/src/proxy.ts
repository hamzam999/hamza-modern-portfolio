/** Pure helpers for the rewrite: header hygiene, target URL, redirects. */

/** RFC 9110 hop-by-hop headers plus the ones a re-encoded body invalidates. */
const HOP_BY_HOP = ['connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization', 'te', 'trailer', 'transfer-encoding', 'upgrade'];

export function stripHopByHop(h: Headers): Headers {
  const out = new Headers(h);
  const extra = (out.get('connection') ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  for (const n of [...HOP_BY_HOP, ...extra]) out.delete(n);
  return out;
}

/** Maps the public URL to the same path, query and language prefix on the chosen origin. */
export function targetUrl(publicUrl: string | URL, origin: string): URL {
  const src = new URL(publicUrl);
  const base = new URL(origin);
  const t = new URL(src.pathname + src.search, base);
  // A path in the origin (https://host/base) is kept as a prefix.
  const prefix = base.pathname.replace(/\/+$/, '');
  if (prefix) t.pathname = prefix + src.pathname;
  return t;
}

export function upstreamHeaders(req: Headers, variant: string, publicHost: string): Headers {
  const h = stripHopByHop(req);
  h.delete('host');
  h.delete('content-length');
  h.set('x-ab-variant', variant);
  h.set('x-ab-hop', '1');
  h.set('x-forwarded-host', publicHost);
  return h;
}

/** Appends a token to `Vary` unless it is there (case-insensitive). `*` is kept as is. */
export function addVary(existing: string | null, token: string): string {
  if (!existing) return token;
  const parts = existing.split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.includes('*') || parts.some((p) => p.toLowerCase() === token.toLowerCase())) return parts.join(', ');
  return [...parts, token].join(', ');
}

export interface ResponseOpts {
  variant: string;
  setCookie: string | null;
  origin: string;
  publicOrigin: string;
}

/** Response headers for the visitor: no hop-by-hop, no stale length/encoding, Vary: Cookie, safe Cache-Control, X-AB-Variant. */
export function downstreamHeaders(up: Headers, o: ResponseOpts): Headers {
  const h = stripHopByHop(up);
  // fetch() already decoded the body, so these would lie.
  h.delete('content-encoding');
  h.delete('content-length');
  h.set('x-ab-variant', o.variant);
  h.set('vary', addVary(h.get('vary'), 'Cookie'));
  if (o.setCookie) {
    // A response that assigns a variant must never be stored by a shared cache.
    h.set('cache-control', 'private, no-cache');
    h.append('set-cookie', o.setCookie);
  } else if (!h.has('cache-control')) {
    h.set('cache-control', 'public, max-age=0, must-revalidate');
  }
  const loc = h.get('location');
  if (loc) h.set('location', rewriteLocation(loc, o.origin, o.publicOrigin));
  return h;
}

/** A redirect that points at the origin deployment is turned back into the public address. */
export function rewriteLocation(location: string, origin: string, publicOrigin: string): string {
  try {
    const o = new URL(origin);
    const l = new URL(location, o);
    if (l.origin === o.origin) return new URL(l.pathname + l.search + l.hash, publicOrigin).toString();
  } catch {
    /* leave as is */
  }
  return location;
}
