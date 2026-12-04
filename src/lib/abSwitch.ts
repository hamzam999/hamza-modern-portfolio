/** "Switch to the classic version" link (docs/AB_TESTING.md). Only rendered when the build sets VITE_AB_SWITCH=1. Pure helper, no DOM. */
export const AB_SWITCH = import.meta.env.VITE_AB_SWITCH === '1';

/**
 * Current page (locale prefix kept as it is in `pathname`) with `?variant=a`. Other query parameters stay, any earlier
 * `variant` is replaced, the hash is kept. The A/B router turns `?variant=` into the `ab_variant` cookie and rewrites to that variant.
 */
export function abSwitchHref(pathname: string, search = '', hash = ''): string {
  const kept = search
    .replace(/^\?/, '')
    .split('&')
    .filter((p) => p && !/^variant(=|$)/i.test(p));
  const h = hash && hash !== '#' ? (hash.startsWith('#') ? hash : `#${hash}`) : '';
  return `${pathname || '/'}?${[...kept, 'variant=a'].join('&')}${h}`;
}
