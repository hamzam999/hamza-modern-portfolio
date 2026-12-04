import { describe, expect, it } from 'vitest';
import { abSwitchHref } from './abSwitch';

describe('abSwitchHref', () => {
  it('adds variant=b to a plain path', () => {
    expect(abSwitchHref('/')).toBe('/?variant=b');
    expect(abSwitchHref('/projects/x')).toBe('/projects/x?variant=b');
  });
  it('keeps the locale prefix', () => {
    expect(abSwitchHref('/ar')).toBe('/ar?variant=b');
    expect(abSwitchHref('/de/projects')).toBe('/de/projects?variant=b');
  });
  it('keeps the hash after the query', () => {
    expect(abSwitchHref('/es', '', '#level-contact')).toBe('/es?variant=b#level-contact');
    expect(abSwitchHref('/fr', '', '#')).toBe('/fr?variant=b');
  });
  it('merges into an existing query', () => {
    expect(abSwitchHref('/', '?a=1&b=2')).toBe('/?a=1&b=2&variant=b');
  });
  it('replaces an existing variant', () => {
    expect(abSwitchHref('/', '?variant=a&x=1', '#h')).toBe('/?variant=b&x=1#h');
    expect(abSwitchHref('/', '?variant=b')).toBe('/?variant=b');
  });
});
