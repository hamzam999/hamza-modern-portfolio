import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { Page } from '@/components/layout/Page';
import { SectionDots } from '@/components/layout/SectionDots';
import { SkipLink } from '@/components/ui/SkipLink';
import { HydrationGate } from '@/lib/hydration';
import { lifecycle } from '@/lib/lifecycle';
import { ROUTES } from '@/routes/routes';
import { Head } from '@/seo/Head';

const CookieBanner = lazy(() => import('@/components/ui/CookieBanner').then((m) => ({ default: m.CookieBanner })));

/** Loads the cookie banner and analytics code after mount, production only, so none of it is in the initial JS. */
function ConsentLoader() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (import.meta.env.MODE === 'production') setOn(true);
  }, []);
  return on ? (
    <Suspense fallback={null}>
      <CookieBanner />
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
  useHashScroll();
  return (
    <>
      <Head />
      <SkipLink />
      <Header />
      {pathname === '/' && <SectionDots />}
      <Page key={pathname}>
        <Suspense fallback={null}>
          <Routes>
            {ROUTES.map(({ path, Component }) => (
              <Route key={path} path={path} element={<Component />} />
            ))}
          </Routes>
          <HydrationGate />
        </Suspense>
      </Page>
      <Footer />
      <ConsentLoader />
    </>
  );
}
