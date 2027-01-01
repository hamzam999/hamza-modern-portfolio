/** Build-time flag: the "Try the new version" link exists only when VITE_AB_SWITCH is '1' (A/B router deployments). */
export const AB_SWITCH_ON = import.meta.env.VITE_AB_SWITCH === '1';

/**
 * Href for the switch link: the current path (locale prefix kept) and hash, with `variant=b` merged into the query
 * (an existing `variant` is replaced, other parameters keep their order). The router sets the cookie and serves variant B.
 */
export function abSwitchHref(pathname: string, search = '', hash = ''): string {
  const q = new URLSearchParams(search);
  q.set('variant', 'b');
  const h = hash && hash !== '#' ? (hash.startsWith('#') ? hash : `#${hash}`) : '';
  return `${pathname}?${q.toString()}${h}`;
}
