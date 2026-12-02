// Lifecycle idempotency without a DOM library: the heavy engine modules are mocked, the core in
// engine/index.ts runs for real against a stubbed document. ScrollTrigger stability across real
// route changes is covered end to end in tests/e2e/transition.spec.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const calls = { initScroll: 0, runLoader: 0, mountGL: 0, unmountGL: 0, revert: 0, contexts: 0 };
let liveTriggers = 0;

vi.mock('gsap', () => ({
  gsap: {
    context: (fn: () => void) => {
      calls.contexts += 1;
      const adds: (() => void)[] = [];
      fn();
      return { add: (f: () => void) => { f(); adds.push(f); }, revert: () => { calls.revert += 1; } };
    },
  },
}));
vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: { getAll: () => Array.from({ length: liveTriggers }), refresh: () => {} } }));
vi.mock('./scroll', () => ({
  initScroll: () => { calls.initScroll += 1; },
  resetScroll: () => {},
  startScroll: () => {},
  stopScroll: () => {},
  onScroll: () => () => {},
  scrollState: {},
  scrollToTarget: () => {},
}));
vi.mock('./reveal', () => ({ initReveals: () => ({ play: () => {} }) }));
vi.mock('./gl', () => ({
  initGL: () => {},
  mountGL: () => { calls.mountGL += 1; },
  unmountGL: () => { calls.unmountGL += 1; },
  hideGL: () => {}, setBackground: () => {}, clearBackground: () => {}, glSupported: () => false, glUniform: () => {}, onGLReady: () => {},
}));
vi.mock('./interactions', () => ({ initMagnetic: () => {} }));
vi.mock('./loader', () => ({
  runLoader: async () => { calls.runLoader += 1; },
  setLoaderFormat: () => {}, setLoaderExit: () => {},
}));
vi.mock('./transition', () => ({ playEnter: async () => {}, playLeave: async () => {}, setTransition: () => {} }));
vi.mock('./env', () => ({ ease: {}, isTouch: () => false, isMobile: () => false, prefersReducedMotion: () => false }));

const html = { classList: { add: () => {}, remove: () => {}, contains: () => false } };

beforeEach(() => {
  vi.resetModules();
  Object.assign(calls, { initScroll: 0, runLoader: 0, mountGL: 0, unmountGL: 0, revert: 0, contexts: 0 });
  liveTriggers = 0;
  vi.stubGlobal('document', { documentElement: html, querySelector: () => null });
  vi.stubGlobal('location', { pathname: '/' });
  vi.stubGlobal('requestAnimationFrame', (cb: () => void) => { cb(); return 0; });
});
afterEach(() => vi.unstubAllGlobals());

describe('engine lifecycle', () => {
  it('boot() called twice runs once', async () => {
    const eng = await import('./index');
    const setup = vi.fn();
    await eng.boot(setup);
    await eng.boot(setup);
    expect(setup).toHaveBeenCalledTimes(1);
    expect(calls.initScroll).toBe(1);
    expect(calls.runLoader).toBe(1);
    expect(eng.isBooted()).toBe(true);
  });

  it('cleanup() then enter() leaves no orphan onPage cleanups', async () => {
    const eng = await import('./index');
    await eng.boot();
    let active = 0;
    eng.onPage(() => { active += 1; return () => { active -= 1; }; });
    expect(active).toBe(1);
    eng.cleanup();
    expect(active).toBe(0);
    await eng.enter({ transition: false });
    expect(active).toBe(1);
    // enter() cleans up first, so a second enter never stacks a second copy.
    await eng.enter({ transition: false });
    expect(active).toBe(1);
    eng.cleanup();
    eng.cleanup();
    expect(active).toBe(0);
  });

  it('five cleanup/enter cycles keep contexts, reverts and GL mounts balanced', async () => {
    const eng = await import('./index');
    await eng.boot();
    const base = calls.contexts;
    for (let i = 0; i < 5; i += 1) {
      eng.cleanup();
      await eng.enter({ transition: false });
    }
    expect(calls.contexts - base).toBe(5);
    expect(calls.revert).toBe(5);
    expect(calls.unmountGL).toBe(5);
    expect(liveTriggers).toBe(0);
  });

  it('enter() before boot() is a no-op', async () => {
    const eng = await import('./index');
    await eng.enter();
    expect(calls.contexts).toBe(0);
  });
});
