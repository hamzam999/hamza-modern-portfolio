import { useEffect, useState } from 'react';
import { useT } from '@/i18n/react';

const KEY = 'motion:v1';

/**
 * Footer toggle for motion (DESIGN 12). It renders after hydration only (the state lives in the head script's `html.motion`
 * flag, which the server cannot know). A change is written to localStorage and the page reloads so Lenis and the idle
 * loop are torn down or started cleanly. When the system asks for reduced motion the toggle shows that and stays off.
 */
export function MotionToggle() {
  const [state, setState] = useState<'on' | 'off' | 'system' | null>(null);
  const m = useT().ui.motion;
  useEffect(() => {
    const system = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setState(system ? 'system' : document.documentElement.classList.contains('motion') ? 'on' : 'off');
  }, []);
  if (!state) return null;
  const on = state === 'on';
  const toggle = () => {
    try {
      if (on) localStorage.setItem(KEY, 'off');
      else localStorage.removeItem(KEY);
    } catch {
      /* storage blocked: nothing to persist */
    }
    location.reload();
  };
  return (
    <button type="button" className="util-link motion-toggle t-xs" aria-pressed={on} disabled={state === 'system'} onClick={toggle}>
      {state === 'system' ? m.system : on ? m.on : m.off}
    </button>
  );
}
