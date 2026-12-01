// SSR-safe bridge between components and the motion engine. No imports from the engine, so the
// prerender bundle stays free of GSAP. src/engine/react.tsx binds the real implementation on the client.
export type PageFn = (p: { path: string }) => void | (() => void);

export const lifecycle = {
  onPage: (_fn: PageFn): (() => void) => () => {}, // replaced on the client
  enter: async (_o: { transition: boolean; scrollTop: boolean; hash: string }) => {},
  cleanup: () => {},
};

export const bindLifecycle = (impl: Partial<typeof lifecycle>) => Object.assign(lifecycle, impl);
