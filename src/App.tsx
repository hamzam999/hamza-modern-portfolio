import { lazy, Suspense, useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Page } from '@/components/layout/Page';
import { SkipLink } from '@/components/ui/SkipLink';
import { PROFILE } from '@/content/profile';
import { Head } from '@/seo/Head';
import Home from '@/routes/Home';
import NotFound from '@/routes/NotFound';
import Project from '@/routes/Project';
import Work from '@/routes/Work';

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

/** WP1 stub shell. WP3 replaces it with Header, Footer and the route table. */
export function App() {
  const { pathname } = useLocation();
  return (
    <>
      <Head />
      <SkipLink />
      <Page key={pathname}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/projects" element={<Work />} />
          <Route path="/projects/:slug" element={<Project />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Page>
      <footer>
        <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
      </footer>
      <ConsentLoader />
    </>
  );
}
