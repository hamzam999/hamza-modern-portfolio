import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { LocaleRoot } from '@/i18n/react';
import { useLocation } from '@/i18n/router';
import { Grain } from '@/components/ui/Grain';
import { SkipLink } from '@/components/ui/SkipLink';
import { Footer } from '@/components/hud/Footer';
import { Ruler } from '@/components/hud/Ruler';
import { TopBar } from '@/components/hud/TopBar';
import { useGame } from '@/game/store';
import { useSyncMotionClass } from '@/lib/motion';
import { scrollToLevel, scrollToTop } from '@/lib/scroll';
import { Head } from '@/seo/Head';
import Home from '@/routes/Home';
import NotFound from '@/routes/NotFound';
import ProjectsIndex from '@/routes/ProjectsIndex';
import { routes } from '@/routes/lazyRoutes';
import { UiToggle } from '@/components/ui/UiToggle';

/** A reload keeps history.state, but the sheet must not come back over a page that was just loaded: reload shows the standalone page (plan 6.12.8). */
if (typeof window !== 'undefined') {
  const st = window.history.state as { usr?: LocationState | null } | null;
  if (st?.usr?.backgroundLocation) window.history.replaceState({ ...st, usr: null }, '');
}

const Cursor = lazy(() => import('@/components/ui/Cursor').then((m) => ({ default: m.Cursor })));
const Toast = lazy(() => import('@/components/ui/Toast').then((m) => ({ default: m.Toast })));
const DetailSheet = lazy(() => import('@/components/shelf/DetailSheet'));
const CookieBanner = lazy(() => import('@/components/ui/CookieBanner').then((m) => ({ default: m.CookieBanner })));
const LanguageHint = lazy(() => import('@/components/ui/LanguageHint'));

/** Loads the cookie banner and analytics code after mount, production only, so none of it is in the initial JS. */
function ConsentLoader() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (import.meta.env.MODE === 'production') setOn(true);
  }, []);
  return on ? (
    <Suspense fallback={null}>
      <CookieBanner />
      <LanguageHint />
    </Suspense>
  ) : null;
}

interface LocationState {
  /** Set when the project detail sheet opens over the page it came from (plan 4.4). */
  backgroundLocation?: ReturnType<typeof useLocation>;
}

/** On client navigation: scroll to top (or to the hash level) and move focus to the route's H1. */
function useRouteEffects() {
  const { pathname, hash, state } = useLocation();
  const first = useRef(true);
  const wasSheet = useRef(false);
  const isSheet = !!(state as LocationState | null)?.backgroundLocation;
  useEffect(() => {
    // Opening or closing the detail sheet leaves the page underneath exactly where it is (plan 4.4).
    const skip = isSheet || wasSheet.current;
    wasSheet.current = isSheet;
    if (first.current) {
      first.current = false;
      return;
    }
    if (skip && !hash) return;
    if (hash) {
      window.setTimeout(() => scrollToLevel(hash.slice(1), { updateHash: false }), 0);
      return;
    }
    scrollToTop();
    const h1 = document.querySelector<HTMLElement>('main h1');
    const target = h1 && h1.hasAttribute('tabindex') ? h1 : document.querySelector<HTMLElement>('main');
    target?.focus({ preventScroll: true });
  }, [pathname, hash, isSheet]);
}

function Shell() {
  const location = useLocation();
  const state = location.state as LocationState | null;
  const pageLocation = state?.backgroundLocation ?? location;
  const isHome = pageLocation.pathname === '/';
  const announcement = useGame((s) => s.announcement);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useSyncMotionClass();
  useRouteEffects();

  return (
    <div className={`app${isHome ? ' app--ruler' : ''}`}>
      <Head />
      <SkipLink />
      <TopBar />
      <Suspense fallback={null}>
        <Routes location={pageLocation}>
          <Route path="/" element={<Home />} />
          <Route path="/projects" element={<ProjectsIndex />} />
          <Route path="/projects/:slug" element={<routes.ProjectPage />} />
          <Route path="/arcade" element={<routes.Arcade />} />
          <Route path="/interview-framework" element={<routes.InterviewFramework />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      {state?.backgroundLocation && (
        <Suspense fallback={null}>
          <Routes>
            <Route path="/projects/:slug" element={<DetailSheet />} />
          </Routes>
        </Suspense>
      )}
      <Footer />
      <UiToggle variant="float" />
      {isHome && <Ruler />}
      {mounted && (
        <Suspense fallback={null}>
          <Toast />
        </Suspense>
      )}
      <ConsentLoader />
      <Grain />
      {mounted && (
        <Suspense fallback={null}>
          <Cursor />
        </Suspense>
      )}
      <div id="game-status" className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  );
}

export function App() {
  return (
    <LocaleRoot>
      <Shell />
    </LocaleRoot>
  );
}
