// Records which live project sites may be shown in an <iframe>. Run: node scripts/check-framable.mjs
// A browser cannot tell a blocked iframe from a slow one, so this build-time header check is the only reliable test.
// Framable = HTTP 2xx on the final URL, no X-Frame-Options (DENY, SAMEORIGIN, ALLOW-FROM), and no CSP frame-ancestors
// that leaves out this site's origin. Result: src/content/framable.json (committed, read at build).
// Failed or unreachable checks are stored as framable: null (unchecked), which the UI treats as "not framable".
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'src/content/framable.json');
const src = readFileSync(path.join(ROOT, 'src/content/projects.ts'), 'utf8');
const site = /\?\?\s*['"`](https:\/\/[^'"`]+)['"`]/.exec(readFileSync(path.join(ROOT, 'src/seo/site.ts'), 'utf8'))?.[1];
const ORIGIN = new URL(site ?? 'https://example.invalid').origin;
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

/** slug and preview url pairs, read from the source so this script needs no TypeScript loader. */
const items = [...src.matchAll(/slug: '([^']+)'[\s\S]*?(?=\n  \{\n|\n\] as const)/g)]
  .map((m) => ({ slug: m[1], url: /link: \{ kind: 'live', url: '([^']+)'/.exec(m[0])?.[1] }))
  .filter((x) => x.url);

/** True when a frame-ancestors source list lets `origin` embed the page. */
function ancestorsAllow(list, origin) {
  const host = new URL(origin).host;
  return list.some((s) => s === '*' || s === origin || s === host || s === `https://${host}` ||
    (s.startsWith('*.') && host.endsWith(s.slice(1))) || (s.startsWith('https://*.') && host.endsWith(s.slice(9))) || s === 'https:');
}

export function judge(headers, status) {
  if (!(status >= 200 && status < 300)) return { framable: false, reason: `HTTP ${status}` };
  const xfo = headers.get('x-frame-options');
  if (xfo) return { framable: false, reason: `X-Frame-Options: ${xfo}` };
  const csps = (headers.get('content-security-policy') ?? '').split(/,(?=\s*[a-z-]+\s)/i);
  for (const csp of csps) {
    const m = /(?:^|;)\s*frame-ancestors\s+([^;]*)/i.exec(csp);
    if (!m) continue;
    const list = m[1].trim().split(/\s+/);
    if (!ancestorsAllow(list, ORIGIN)) return { framable: false, reason: `CSP frame-ancestors ${m[1].trim()}` };
  }
  return { framable: true, reason: 'no blocking header' };
}

async function check({ slug, url }) {
  try {
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(10_000), headers: { 'user-agent': UA, accept: 'text/html,*/*' } });
    await res.body?.cancel();
    return [slug, { url, finalUrl: res.url, status: res.status, ...judge(res.headers, res.status) }];
  } catch (e) {
    return [slug, { url, finalUrl: null, status: null, framable: null, reason: `unchecked: ${e?.cause?.code ?? e?.name ?? 'error'}` }];
  }
}

const results = Object.fromEntries(await Promise.all(items.map(check)));
const out = { checkedAt: new Date().toISOString(), origin: ORIGIN, projects: results };
writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');
for (const [slug, r] of Object.entries(results)) console.log(`${String(r.framable).padEnd(5)} ${String(r.status).padEnd(4)} ${slug.padEnd(26)} ${r.reason}`);
