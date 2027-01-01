import { useEffect } from 'react';

let resolve: () => void = () => {};
/** Resolves once the route Suspense boundary has hydrated (client only; never resolves during SSR). */
export const whenHydrated = new Promise<void>((r) => { resolve = r; });

/**
 * Rendered inside the route Suspense boundary. React hydrates that boundary after the shell's effects have run, so
 * boot() (SplitText mutates text nodes) waits for this effect or it races hydration (React error 418).
 */
export function HydrationGate() {
  useEffect(() => { resolve(); }, []);
  return null;
}
