// Locale-aware drop-ins for react-router's Link, useNavigate and useLocation. The rest of the app keeps thinking in English
// route paths (`/projects/navig`): `useLocation()` returns the path without the language prefix, `Link` and `useNavigate`
// add the current language's prefix. Plain `<a href>` links use `useHref()` below.
import { forwardRef, useCallback, useMemo } from 'react';
import { Link as RLink, useLocation as useRLocation, useNavigate as useRNavigate, type LinkProps, type NavigateOptions, type To } from 'react-router-dom';
import { localePath, splitPath, type Locale } from './locales';
import { useLocale } from './react';

function localizeTo(l: Locale, to: To): To {
  if (typeof to === 'string') return localePath(l, to);
  return to.pathname ? { ...to, pathname: localePath(l, to.pathname) } : to;
}

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link({ to, ...rest }, ref) {
  const l = useLocale();
  return <RLink ref={ref} {...rest} to={localizeTo(l, to)} />;
});

export function useNavigate() {
  const nav = useRNavigate();
  const l = useLocale();
  return useCallback((to: To | number, opts?: NavigateOptions) => (typeof to === 'number' ? nav(to) : nav(localizeTo(l, to), opts)), [nav, l]);
}

/** The current location with the language prefix stripped, so route matching and `pathname === '/'` checks stay in English paths. */
export function useLocation() {
  const loc = useRLocation();
  return useMemo(() => ({ ...loc, pathname: splitPath(loc.pathname).path }), [loc]);
}

/** Href for a plain `<a>` to an app route in the current language. */
export function useHref(): (to: string) => string {
  const l = useLocale();
  return useCallback((to: string) => localePath(l, to), [l]);
}
