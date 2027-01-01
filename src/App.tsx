import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { Page } from '@/components/layout/Page';
import { SectionDots } from '@/components/layout/SectionDots';
import { SkipLink } from '@/components/ui/SkipLink';
import { splitPath } from '@/i18n/locales';
import { HydrationGate } from '@/lib/hydration';
import { lifecycle } from '@/lib/lifecycle';
import { ROUTES } from '@/routes/routes';
import { Head } from '@/seo/Head';
import { UiToggle } from '@/components/ui/UiToggle';

const LanguageHint = lazy(() => import('@/components/ui/LanguageHint'));
const CookieBanner = lazy(() => import('@/components/ui/CookieBanner').then((m) => ({ default: m.CookieBanner })));

/** Loads the cookie banner and analytics code after mount, production only, so none of it is in the initial JS. */
function ConsentLoader() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (import.meta.env.MODE === 'production') setOn(true);
    // The e2e build has no banner or GTM, but tests read the A/B events from the dataLayer once consent is stored.
    else if (import.meta.env.VITE_TEST_HOOKS === 'true') void import('@/lib/analytics').then((m) => m.startAbTracking());
  }, []);
  return on ? (
    <Suspense fallback={null}>
      <CookieBanner />
    </Suspense>
  ) : null;
}

/** The "Read this in ..." hint loads after the page is idle (own chunk, never in the initial JS). */
function HintLoader() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const go = () => setOn(true);
    const id = typeof requestIdleCallback === 'function' ? requestIdleCallback(go, { timeout: 3000 }) : window.setTimeout(go, 1500);
    return () => { if (typeof cancelIdleCallback === 'function' && typeof id === 'number') cancelIdleCallback(id); };
  }, []);
  return on ? (
    <Suspense fallback={null}>
      <LanguageHint />
    </Suspense>
  ) : null;
}

/** Hash-only changes (back and forward between #work and #contact) scroll; Page and the engine are not involved. */
function useHashScroll() {
  const { pathname, hash } = useLocation();
  const last = useRef({ pathname, hash });
  useEffect(() => {
    const prev = last.current;
    last.current = { pathname, hash };
    if (prev.pathname === pathname && prev.hash !== hash) {
      if (hash) lifecycle.scrollToHash(hash);
      else lifecycle.scrollToTop();
    }
  }, [pathname, hash]);
}

/** Shell: head sync, skip link, header, routes (each page wrapped in `Page`), footer finale, consent. */
export function App() {
  const { pathname } = useLocation();
  const route = splitPath(pathname).path;
  useHashScroll();
  return (
    <>
      <Head />
      <SkipLink />
      <Header />
      {route === '/' && <SectionDots />}
      <Page key={pathname}>
        <Suspense fallback={null}>
          <Routes location={route}>
            {ROUTES.map(({ path, Component }) => (
              <Route key={path} path={path} element={<Component />} />
            ))}
          </Routes>
          <HydrationGate />
        </Suspense>
      </Page>
      <Footer />
      <UiToggle variant="float" />
      <ConsentLoader />
      <HintLoader />
    </>
  );
}
