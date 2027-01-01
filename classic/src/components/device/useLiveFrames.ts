import { useEffect } from 'react';

/**
 * Enhance the DeviceFrames under `ref` once the page has loaded and the main thread is idle. The enhancer is its own chunk,
 * so no iframe code or request exists before first paint and none can become the LCP.
 */
export function useLiveFrames(ref: { current: HTMLElement | null }, opts: { exclusive?: boolean } = {}) {
  useEffect(() => {
    let off: (() => void) | undefined;
    let dead = false;
    const run = () => {
      const start = () => { if (!dead && ref.current) void import('./attach').then((m) => { if (!dead && ref.current) off = m.enhance(ref.current, opts); }); };
      if (typeof requestIdleCallback === 'function') requestIdleCallback(start, { timeout: 2500 }); else setTimeout(start, 300);
    };
    if (document.readyState === 'complete') run(); else window.addEventListener('load', run, { once: true });
    return () => { dead = true; window.removeEventListener('load', run); off?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
