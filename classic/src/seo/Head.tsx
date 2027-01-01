import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

function setMeta(selector: string, create: () => HTMLElement, attr: string, value: string | null) {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (value === null) return el?.remove();
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

/** Keeps title, description, canonical, robots and hreflang in step on client navigation. Crawlers read the prerendered HTML. */
export function Head() {
  // The real pathname (with the language prefix): getRouteMeta reads the language from it.
  const { pathname } = useLocation();
  useEffect(() => {
    let live = true;
    void import('./meta').then(({ getRouteMeta }) => {
      if (!live) return;
      const m = getRouteMeta(pathname);
    document.title = m.title;
    const meta = (name: string) => () => Object.assign(document.createElement('meta'), { name });
    setMeta('meta[name="description"]', meta('description'), 'content', m.description || null);
    setMeta('meta[name="robots"]', meta('robots'), 'content', m.robots === 'noindex' ? 'noindex' : null);
    setMeta('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), 'href', m.canonical);
    document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => el.remove());
    for (const a of m.alternates) {
      const link = Object.assign(document.createElement('link'), { rel: 'alternate', hreflang: a.locale, href: a.href });
      document.head.appendChild(link);
    }
    });
    return () => { live = false; };
  }, [pathname]);
  return null;
}
