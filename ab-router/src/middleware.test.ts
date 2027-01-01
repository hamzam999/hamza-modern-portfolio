import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import middleware, { config } from '../middleware';

const HUMAN = 'Mozilla/5.0 Safari/605.1.15';
let calls: { url: string; headers: Headers }[] = [];

beforeEach(() => {
  calls = [];
  process.env.A_ORIGIN = 'https://a.example';
  process.env.B_ORIGIN = 'https://b.example';
  process.env.AB_SPLIT_B = '100';
  delete process.env.AB_FORCE;
  vi.stubGlobal('fetch', async (u: URL, init: RequestInit) => {
    calls.push({ url: String(u), headers: new Headers(init.headers) });
    return new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html', 'cache-control': 'public, max-age=0, must-revalidate' } });
  });
});
afterEach(() => vi.unstubAllGlobals());

const req = (path: string, headers: Record<string, string> = {}) => new Request(`https://site.example${path}`, { headers: { 'user-agent': HUMAN, ...headers } });

describe('middleware', () => {
  it('matches everything except Vercel internals', () => {
    const re = new RegExp(`^${config.matcher}$`);
    expect(re.test('/assets/app.js')).toBe(true);
    expect(re.test('/de/projects')).toBe(true);
    expect(re.test('/_vercel/insights/script.js')).toBe(false);
  });

  it('rewrites a new human to B, keeps path and query, sets the cookie', async () => {
    const res = await middleware(req('/de/projects?x=1'));
    expect(calls[0]?.url).toBe('https://b.example/de/projects?x=1');
    expect(res.headers.get('x-ab-variant')).toBe('b');
    expect(res.headers.get('set-cookie')).toContain('ab_variant=b');
    expect(res.headers.get('vary')).toContain('Cookie');
    expect(res.status).toBe(200);
  });

  it('serves assets from the same variant as the cookie', async () => {
    const res = await middleware(req('/assets/app.js', { cookie: 'ab_variant=a' }));
    expect(calls[0]?.url).toBe('https://a.example/assets/app.js');
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('bots get A without a cookie; SEO files always A', async () => {
    const bot = await middleware(req('/', { 'user-agent': 'Googlebot/2.1' }));
    expect(calls[0]?.url).toBe('https://a.example/');
    expect(bot.headers.get('set-cookie')).toBeNull();
    await middleware(req('/robots.txt', { cookie: 'ab_variant=b' }));
    expect(calls[1]?.url).toBe('https://a.example/robots.txt');
  });

  it('kill switch wins over the cookie', async () => {
    process.env.AB_FORCE = 'a';
    await middleware(req('/', { cookie: 'ab_variant=b' }));
    expect(calls[0]?.url).toBe('https://a.example/');
  });

  it('forwards X-AB-Variant upstream and refuses loops', async () => {
    await middleware(req('/'));
    expect(calls[0]?.headers.get('x-ab-variant')).toBe('b');
    const loop = await middleware(req('/', { 'x-ab-hop': '1' }));
    expect(loop.status).toBe(508);
  });

  it('health route reports presence only', async () => {
    const res = await middleware(req('/__ab'));
    const body = await res.json();
    expect(body).toMatchObject({ ok: true, a_origin_set: true, b_origin_set: true, ab_split_b: 100, test_running: true });
    expect(JSON.stringify(body)).not.toContain('example');
  });

  it('500 when the origin is missing, 502 when it is unreachable', async () => {
    delete process.env.B_ORIGIN;
    expect((await middleware(req('/'))).status).toBe(500);
    process.env.B_ORIGIN = 'https://b.example';
    vi.stubGlobal('fetch', async () => {
      throw new Error('down');
    });
    expect((await middleware(req('/'))).status).toBe(502);
  });
});
