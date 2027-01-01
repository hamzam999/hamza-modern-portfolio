import { describe, expect, it } from 'vitest';
import { cookieHeader, decide, isBot, isSeoFile, parseSplit, readCookie, type DecideInput } from './decide';

const HUMAN = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const base = (o: Partial<DecideInput> = {}): DecideInput => ({ pathname: '/', userAgent: HUMAN, env: {}, random: 0.3, ...o });

describe('test off (default)', () => {
  it('gives everyone A and sets no cookie', () => {
    expect(decide(base())).toEqual({ variant: 'a', setCookie: false, reason: 'off' });
    expect(decide(base({ env: { AB_SPLIT_B: '0' }, random: 0 }))).toEqual({ variant: 'a', setCookie: false, reason: 'off' });
  });
  it('treats invalid or negative split as off', () => {
    for (const v of ['', 'abc', '-5', 'NaN', undefined]) expect(decide(base({ env: { AB_SPLIT_B: v } })).reason).toBe('off');
  });
});

describe('split', () => {
  it('50: below the threshold is B, at or above is A, both set the cookie', () => {
    expect(decide(base({ env: { AB_SPLIT_B: '50' }, random: 0.49 }))).toEqual({ variant: 'b', setCookie: true, reason: 'split' });
    expect(decide(base({ env: { AB_SPLIT_B: '50' }, random: 0.5 }))).toEqual({ variant: 'a', setCookie: true, reason: 'split' });
  });
  it('100: everyone gets B, even random 0.999', () => {
    expect(decide(base({ env: { AB_SPLIT_B: '100' }, random: 0.999 })).variant).toBe('b');
  });
  it('clamps above 100 and parses numbers', () => {
    expect(parseSplit('250')).toBe(100);
    expect(parseSplit(' 25 ')).toBe(25);
  });
});

describe('existing cookie', () => {
  it('is sticky and sets nothing', () => {
    expect(decide(base({ cookie: 'b', env: { AB_SPLIT_B: '0' } }))).toEqual({ variant: 'b', setCookie: false, reason: 'cookie' });
    expect(decide(base({ cookie: 'a', env: { AB_SPLIT_B: '100' } }))).toEqual({ variant: 'a', setCookie: false, reason: 'cookie' });
  });
  it('ignores an invalid value and assigns afresh', () => {
    expect(decide(base({ cookie: 'zzz', env: { AB_SPLIT_B: '100' } }))).toEqual({ variant: 'b', setCookie: true, reason: 'split' });
    expect(decide(base({ cookie: '', env: {} })).reason).toBe('off');
  });
  it('is case-insensitive', () => {
    expect(decide(base({ cookie: 'B' })).variant).toBe('b');
  });
});

describe('query override', () => {
  it('sets the cookie and beats an existing cookie', () => {
    expect(decide(base({ queryVariant: 'b', cookie: 'a' }))).toEqual({ variant: 'b', setCookie: true, reason: 'override' });
    expect(decide(base({ queryVariant: 'a', cookie: 'b' }))).toEqual({ variant: 'a', setCookie: true, reason: 'override' });
  });
  it('works for bots (QA with a crawler UA)', () => {
    expect(decide(base({ queryVariant: 'b', userAgent: 'Googlebot/2.1' })).variant).toBe('b');
  });
  it('ignores an invalid value', () => {
    expect(decide(base({ queryVariant: 'c' })).reason).toBe('off');
  });
});

describe('kill switch AB_FORCE', () => {
  it('beats cookie, query and split, sets no cookie', () => {
    const env = { AB_FORCE: 'a', AB_SPLIT_B: '100' };
    expect(decide(base({ env, cookie: 'b', queryVariant: 'b' }))).toEqual({ variant: 'a', setCookie: false, reason: 'force' });
    expect(decide(base({ env: { AB_FORCE: 'b' }, cookie: 'a' }))).toEqual({ variant: 'b', setCookie: false, reason: 'force' });
  });
  it('ignores an invalid value', () => {
    expect(decide(base({ env: { AB_FORCE: 'x', AB_SPLIT_B: '100' } })).reason).toBe('split');
  });
});

describe('bots', () => {
  const uas = [
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
    'DuckDuckBot/1.1; (+http://duckduckgo.com/duckduckbot.html)',
    'Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)',
    'Mozilla/5.0 (compatible; Baiduspider/2.0; +http://www.baidu.com/search/spider.html)',
    'Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)',
    'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
    'Twitterbot/1.0',
    'LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient)',
    'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)',
    'WhatsApp/2.23.20.0',
    'TelegramBot (like TwitterBot)',
    'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/120.0 Safari/537.36',
    'Mozilla/5.0 (Linux; Android 11) Chrome-Lighthouse',
  ];
  it.each(uas)('gets A with no cookie: %s', (ua) => {
    expect(isBot(ua)).toBe(true);
    expect(decide(base({ userAgent: ua, env: { AB_SPLIT_B: '100' }, random: 0 }))).toEqual({ variant: 'a', setCookie: false, reason: 'bot' });
  });
  it('humans and missing UA are not bots', () => {
    expect(isBot(HUMAN)).toBe(false);
    expect(isBot(undefined)).toBe(false);
    expect(isBot('')).toBe(false);
  });
  it('follow SEO_VARIANT when it is flipped', () => {
    expect(decide(base({ userAgent: 'Googlebot/2.1', env: { SEO_VARIANT: 'b', AB_SPLIT_B: '50' } })).variant).toBe('b');
  });
  it('an existing cookie still wins (order a, b, c)', () => {
    expect(decide(base({ userAgent: 'Googlebot/2.1', cookie: 'b' })).reason).toBe('cookie');
  });
});

describe('SEO files', () => {
  const paths = ['/robots.txt', '/sitemap.xml', '/sitemap-0.xml', '/llms.txt', '/llms-full.txt', '/de/llms.txt', '/ar/llms-full.txt', '/fr/sitemap.xml'];
  it.each(paths)('%s always goes to A, no cookie, whatever else is set', (p) => {
    expect(isSeoFile(p)).toBe(true);
    expect(decide(base({ pathname: p, cookie: 'b', queryVariant: 'b', env: { AB_SPLIT_B: '100', AB_FORCE: 'b' } }))).toEqual({
      variant: 'a',
      setCookie: false,
      reason: 'seo-file',
    });
  });
  it('can be flipped with SEO_VARIANT', () => {
    expect(decide(base({ pathname: '/robots.txt', env: { SEO_VARIANT: 'b' } })).variant).toBe('b');
  });
  it('does not match look-alikes', () => {
    for (const p of ['/robots.txt/x', '/projects/llms.txt', '/xrobots.txt', '/de/projects']) expect(isSeoFile(p)).toBe(false);
  });
});

describe('language prefixes', () => {
  it('decide does not depend on the prefix: /de, /ar, /es, /fr follow the same cookie', () => {
    for (const p of ['/de', '/de/projects', '/ar/projects/navig', '/es/arcade', '/fr/']) {
      expect(decide(base({ pathname: p, cookie: 'b' })).variant).toBe('b');
    }
  });
});

describe('cookie helpers', () => {
  it('Set-Cookie: 365 days, Path=/, SameSite=Lax, Secure, not HttpOnly', () => {
    const c = cookieHeader('b');
    expect(c).toBe('ab_variant=b; Max-Age=31536000; Path=/; SameSite=Lax; Secure');
    expect(c).not.toMatch(/HttpOnly/i);
  });
  it('reads the cookie from a header', () => {
    expect(readCookie('x=1; ab_variant=b; y=2')).toBe('b');
    expect(readCookie('xab_variant=b')).toBeNull();
    expect(readCookie(null)).toBeNull();
  });
});
