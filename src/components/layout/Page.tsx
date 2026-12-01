import { useEffect, useLayoutEffect, type ReactNode } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { lifecycle } from '@/lib/lifecycle';

// Module state, so StrictMode's double effects and re-renders never replay an entrance.
let enteredPath: string | null = null; // path whose entrance already ran (null: very first page)
let pendingCleanup: string | null = null;

/**
 * Wraps route content; App renders `<Page key={pathname}>`. Unmount reverts the old page's effects
 * (layout effect, before its DOM goes); mount runs the entrance for every page except the first.
 */
export function Page({ children }: { children: ReactNode }) {
  const { pathname, hash } = useLocation();
  const navType = useNavigationType();

  useLayoutEffect(() => {
    if (pendingCleanup === pathname) pendingCleanup = null; // StrictMode remount, not a navigation
    return () => {
      if (import.meta.env.DEV) {
        // StrictMode simulates unmount + remount in the same commit: defer so the remount can cancel it.
        pendingCleanup = pathname;
        queueMicrotask(() => {
          if (pendingCleanup === pathname) {
            pendingCleanup = null;
            lifecycle.cleanup();
          }
        });
      } else {
        lifecycle.cleanup();
      }
    };
  }, [pathname]);

  useEffect(() => {
    if (enteredPath === null) { enteredPath = pathname; return; } // first page: boot() owns it
    if (enteredPath === pathname) return;
    enteredPath = pathname;
    const pop = navType === 'POP';
    void lifecycle.enter({ transition: !pop, scrollTop: !pop, hash });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return <>{children}</>;
}
