import { Fragment, createContext, useContext, useEffect, useReducer, useRef, type ReactNode } from 'react';
import { Link, useLocation, type LinkProps } from 'react-router-dom';
import type { Catalogue } from '@/content/i18n/en';
import type { DataText, Pack } from '@/content/i18n/data';
import { dirOf, localePath, splitPath, type Locale } from './locales';
import { EN_PACK, getPack, loadPack } from './packs';

interface Value { locale: Locale; pack: Pack }
const Ctx = createContext<Value>({ locale: 'en', pack: EN_PACK });

/**
 * Provides the locale (from the URL prefix) and its pack. The client loads a pack before it hydrates, so the first render
 * already has it; a later navigation to a language whose pack is not loaded yet keeps the old one for a moment.
 */
export function LocaleRoot({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { locale: want } = splitPath(pathname);
  const [, bump] = useReducer((n: number) => n + 1, 0);
  const have = getPack(want);
  const last = useRef<Value>({ locale: 'en', pack: EN_PACK });
  if (have) last.current = { locale: want, pack: have };
  useEffect(() => {
    if (!have) void loadPack(want).then(bump);
  }, [want, have]);
  const value = last.current;
  // Keep <html lang dir> in step on client navigation (the prerendered HTML already has them).
  useEffect(() => {
    const d = document.documentElement;
    d.lang = value.locale;
    d.dir = dirOf(value.locale);
  }, [value.locale]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useLocale = (): Locale => useContext(Ctx).locale;
/** Typed UI strings and home copy for the current language. */
export const useT = (): Catalogue => useContext(Ctx).pack.t;
/** Translated content data; null in English (the content files are the English data). */
export const useData = (): DataText | null => useContext(Ctx).pack.d;
export const usePack = (): Pack => useContext(Ctx).pack;

/** Router link that keeps the visitor's language: `/projects` becomes `/de/projects` on a German page. */
export function LocaleLink({ to, ...rest }: LinkProps) {
  const locale = useLocale();
  return <Link {...rest} to={typeof to === 'string' ? localePath(locale, to) : to} />;
}

/** Fills `{name}` slots with React nodes: `tpl('{n} projects', { n: <b>3</b> })`. */
export function tpl(s: string, nodes: Record<string, ReactNode>): ReactNode[] {
  return s.split(/(\{\w+\})/).map((part, i) => {
    const m = /^\{(\w+)\}$/.exec(part);
    return m ? <Fragment key={i}>{nodes[m[1]!]}</Fragment> : part;
  });
}
