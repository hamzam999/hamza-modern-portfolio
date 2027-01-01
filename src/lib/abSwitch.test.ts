import { describe, expect, it } from 'vitest';
import { abSwitchHref } from './abSwitch';

describe('abSwitchHref', () => {
  it('appends ?variant=a to the path and keeps the locale prefix', () => {
    expect(abSwitchHref('/')).toBe('/?variant=a');
    expect(abSwitchHref('/ar')).toBe('/ar?variant=a');
    expect(abSwitchHref('/de/projects/navig')).toBe('/de/projects/navig?variant=a');
    expect(abSwitchHref('/fr/arcade/')).toBe('/fr/arcade/?variant=a');
  });
  it('keeps the hash after the query', () => {
    expect(abSwitchHref('/es', '', '#contact')).toBe('/es?variant=a#contact');
    expect(abSwitchHref('/es', '', 'contact')).toBe('/es?variant=a#contact');
    expect(abSwitchHref('/', '', '#')).toBe('/?variant=a');
  });
  it('merges an existing query string', () => {
    expect(abSwitchHref('/', '?utm_source=x&ref=y')).toBe('/?utm_source=x&ref=y&variant=a');
    expect(abSwitchHref('/', 'utm=1')).toBe('/?utm=1&variant=a');
  });
  it('replaces an earlier variant parameter', () => {
    expect(abSwitchHref('/', '?variant=b')).toBe('/?variant=a');
    expect(abSwitchHref('/de', '?x=1&variant=b&y=2', '#how')).toBe('/de?x=1&y=2&variant=a#how');
    expect(abSwitchHref('/', '?variant')).toBe('/?variant=a');
  });
  it('does not touch parameters that only start with variant', () => {
    expect(abSwitchHref('/', '?variants=2')).toBe('/?variants=2&variant=a');
  });
  it('falls back to / for an empty path', () => {
    expect(abSwitchHref('')).toBe('/?variant=a');
  });
});
