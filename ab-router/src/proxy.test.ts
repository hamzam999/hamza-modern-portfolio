import { describe, expect, it } from 'vitest';
import { addVary, downstreamHeaders, rewriteLocation, stripHopByHop, targetUrl, upstreamHeaders } from './proxy';

describe('targetUrl', () => {
  it('keeps path, query and language prefix', () => {
    expect(targetUrl('https://site.example/de/projects/navig?a=1&variant=b', 'https://b.vercel.app').toString()).toBe(
      'https://b.vercel.app/de/projects/navig?a=1&variant=b',
    );
  });
  it('keeps a base path of the origin', () => {
    expect(targetUrl('https://site.example/ar/', 'https://x.example/base/').pathname).toBe('/base/ar/');
  });
});

describe('headers', () => {
  it('strips hop-by-hop headers, including those named by Connection', () => {
    const h = stripHopByHop(new Headers({ connection: 'x-foo, keep-alive', 'x-foo': '1', 'keep-alive': 'timeout=5', 'transfer-encoding': 'chunked', accept: 'text/html' }));
    expect([...h.keys()]).toEqual(['accept']);
  });
  it('upstream: drops host and length, adds X-AB-Variant and the loop marker', () => {
    const h = upstreamHeaders(new Headers({ host: 'site.example', cookie: 'ab_variant=b', 'content-length': '3' }), 'b', 'site.example');
    expect(h.get('host')).toBeNull();
    expect(h.get('content-length')).toBeNull();
    expect(h.get('x-ab-variant')).toBe('b');
    expect(h.get('x-ab-hop')).toBe('1');
    expect(h.get('cookie')).toBe('ab_variant=b');
  });
  it('Vary gets Cookie once', () => {
    expect(addVary(null, 'Cookie')).toBe('Cookie');
    expect(addVary('Accept-Encoding', 'Cookie')).toBe('Accept-Encoding, Cookie');
    expect(addVary('cookie, Accept', 'Cookie')).toBe('cookie, Accept');
    expect(addVary('*', 'Cookie')).toBe('*');
  });
});

describe('downstreamHeaders', () => {
  const o = { variant: 'b', setCookie: null, origin: 'https://b.vercel.app', publicOrigin: 'https://site.example' };
  it('keeps the origin Cache-Control, adds Vary and X-AB-Variant, drops encoding and length', () => {
    const h = downstreamHeaders(new Headers({ 'cache-control': 'public, max-age=31536000, immutable', 'content-encoding': 'br', 'content-length': '10', vary: 'Accept-Encoding' }), o);
    expect(h.get('cache-control')).toBe('public, max-age=31536000, immutable');
    expect(h.get('vary')).toBe('Accept-Encoding, Cookie');
    expect(h.get('x-ab-variant')).toBe('b');
    expect(h.get('content-encoding')).toBeNull();
    expect(h.get('content-length')).toBeNull();
  });
  it('adds a safe default Cache-Control when the origin sent none', () => {
    expect(downstreamHeaders(new Headers(), o).get('cache-control')).toBe('public, max-age=0, must-revalidate');
  });
  it('a response that assigns a cookie is private and carries Set-Cookie', () => {
    const h = downstreamHeaders(new Headers({ 'cache-control': 'public, max-age=60', 'set-cookie': 'x=1' }), { ...o, setCookie: 'ab_variant=b; Path=/' });
    expect(h.get('cache-control')).toBe('private, no-cache');
    expect(h.getSetCookie()).toEqual(['x=1', 'ab_variant=b; Path=/']);
  });
  it('rewrites redirects that point at the origin', () => {
    const h = downstreamHeaders(new Headers({ location: 'https://b.vercel.app/de/arcade?x=1' }), o);
    expect(h.get('location')).toBe('https://site.example/de/arcade?x=1');
    expect(rewriteLocation('/arcade', 'https://b.vercel.app', 'https://site.example')).toBe('https://site.example/arcade');
    expect(rewriteLocation('https://other.example/x', 'https://b.vercel.app', 'https://site.example')).toBe('https://other.example/x');
  });
});
