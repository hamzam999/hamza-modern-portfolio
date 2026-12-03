import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type Rule = { source: string; headers: { key: string; value: string }[] };
const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')) as { redirects: { source: string }[]; headers: Rule[] };
const IMMUTABLE = 'public, max-age=31536000, immutable';
const cache = (source: string) => config.headers.find((h) => h.source === source)?.headers.find((x) => x.key === 'Cache-Control')?.value;
const matches = (path: string) => config.headers.filter((h) => new RegExp(`^${h.source.replace(/\(\.\*\)/g, '(.*)')}$`).test(path));

describe('vercel.json', () => {
  it('does not redirect the arcade away', () => {
    expect(config.redirects.some((r) => r.source === '/arcade')).toBe(false);
  });
  it('caches hashed assets, preview recordings and favicons for a year, immutable', () => {
    expect(cache('/assets/(.*)')).toBe(IMMUTABLE);
    for (const f of ['/projects/navig/preview-desktop.webm', '/projects/navig/preview-mobile.mp4', '/projects/navig/preview-desktop-poster.avif', '/favicon.ico', '/apple-touch-icon.png', '/icon-512-maskable.png']) {
      const hit = matches(f).flatMap((h) => h.headers).find((h) => h.key === 'Cache-Control');
      expect(hit?.value, f).toBe(IMMUTABLE);
    }
  });
  it('sets the security headers on every path and never blocks framing or analytics', () => {
    const all = config.headers.find((h) => h.source === '/(.*)')!.headers;
    const get = (k: string) => all.find((h) => h.key === k)?.value;
    expect(get('X-Content-Type-Options')).toBe('nosniff');
    expect(get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(get('Permissions-Policy')).toBe('camera=(), microphone=(), geolocation=()');
    const keys = config.headers.flatMap((h) => h.headers.map((x) => x.key.toLowerCase()));
    expect(keys).not.toContain('x-frame-options');
    expect(keys).not.toContain('content-security-policy');
  });
});
