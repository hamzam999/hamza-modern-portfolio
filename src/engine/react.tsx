// React adapter. Client only: imported by src/main.tsx, never by anything the SSR bundle reaches.
// Wires the four engine hooks: boot (mount), leave (link click), cleanup (Page unmount), enter (Page mount).
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { whenHydrated } from '@/lib/hydration';
import { bindLifecycle } from '@/lib/lifecycle';
import { setupMotion } from '@/motion/setup';
import { preloadRoute } from '@/routes/routes';
import { boot, cleanup, enter, isBooted, leave, onPage, onScroll, startScroll, stopScroll } from './index';
import { scrollToTarget } from './scroll';

let navigating = false; // true while the engine click handler runs leave() and navigates

function announce() {
  const el = document.getElementById('route-announcer');
  if (el) el.textContent = `Navigated to ${document.title}`;
}

async function wrappedEnter(o: { transition: boolean; scrollTop: boolean; hash: string }) {
  const transition = o.transition && navigating;
  try {
    await enter({ transition, scrollTop: o.scrollTop });
  } finally {
    navigating = false;
  }
  if (o.hash) scrollToTarget(o.hash);
  document.getElementById('main')?.focus({ preventScroll: true });
  announce();
}

function shouldSkip(e: MouseEvent, a: HTMLAnchorElement) {
  if (e.defaultPrevented || e.button !== 0) return true;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return true;
  const target = a.getAttribute('target');
  if (target && target !== '_self') return true;
  if (a.hasAttribute('download') || a.hasAttribute('data-no-transition')) return true;
  return false;
}

/** Renders nothing (hydration markup matches). Last child of the app tree. */
export function Engine() {
  const navigate = useNavigate();

  useEffect(() => {
    history.scrollRestoration = 'manual';
    bindLifecycle({
      onPage,
      enter: wrappedEnter,
      cleanup,
      stopScroll,
      startScroll,
      scrollToHash: (hash) => { if (hash) scrollToTarget(hash); },
      scrollToTop: () => scrollToTarget(0),
    });
    void whenHydrated.then(() => new Promise<void>((r) => requestAnimationFrame(() => r()))).then(() => boot(setupMotion));

    if (import.meta.env.VITE_TEST_HOOKS === 'true') {
      (window as unknown as Record<string, unknown>).__engine = {
        get booted() { return isBooted(); },
        scrollTriggers: () => ScrollTrigger.getAll().length,
        path: () => location.pathname,
      };
    }

    // Header steps aside on scroll down past 160 px and returns on scroll up (html.frame-away, see layout.css).
    const root = document.documentElement;
    const offScroll = onScroll((st) => {
      if (st.y < 160) root.classList.remove('frame-away');
      else if (st.velocity > 0.5) root.classList.add('frame-away');
      else if (st.velocity < -0.5) root.classList.remove('frame-away');
    });

    const onClick = async (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || shouldSkip(e, a)) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname) {
        // Same page: hash links scroll, anything else is left to the router.
        if (url.hash && url.search === location.search) {
          e.preventDefault();
          scrollToTarget(url.hash);
          history.replaceState(history.state, '', url.pathname + url.search + url.hash);
        }
        return;
      }
      if (navigating) { e.preventDefault(); return; }
      e.preventDefault();
      navigating = true;
      try {
        await Promise.all([leave(), preloadRoute(url.pathname)]);
      } catch {
        /* navigate anyway */
      }
      navigate(url.pathname + url.search + url.hash);
    };
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      offScroll();
    };
  }, [navigate]);

  return null;
}
