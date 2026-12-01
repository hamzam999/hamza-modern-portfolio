// GL facade. Imports NO ogl: the heavy runtime is a lazy chunk (./runtime) fetched after the loader,
// on idle, and only where `html.gl-ok` was set by the head script. Until then every call queues or no-ops.
type Runtime = typeof import('./runtime');
type BgArgs = [fragment: string, uniforms?: Record<string, { value: unknown }>];

let runtime: Runtime | null = null;
let wanted = false;
let loading = false;
let pendingRoot: ParentNode | null = null;
let pendingBg: BgArgs | null = null;
const readyCbs: (() => void)[] = [];

/** True only when the head script found desktop + motion + WebGL + no Save-Data (`html.gl-ok`). */
export const glSupported = () => document.documentElement.classList.contains('gl-ok');

/** Record intent; load the runtime after `afterLoader` resolves, on idle. */
export function initGL(afterLoader: Promise<unknown> = Promise.resolve()) {
  if (wanted || !glSupported()) return;
  wanted = true;
  afterLoader.then(() => {
    const load = () => {
      if (loading) return;
      loading = true;
      import('./runtime').then((rt) => {
        rt.initGL();
        runtime = rt;
        if (pendingRoot) rt.mountGL(pendingRoot);
        if (pendingBg) rt.setBackground(...pendingBg);
        pendingRoot = null;
        pendingBg = null;
        readyCbs.splice(0).forEach((cb) => cb());
      }, () => { /* chunk failed: DOM images stay */ });
    };
    if ('requestIdleCallback' in window) window.requestIdleCallback(load, { timeout: 1500 });
    else setTimeout(load, 200);
  });
}

export function mountGL(root: ParentNode = document) {
  if (runtime) runtime.mountGL(root);
  else if (wanted) pendingRoot = root;
}

export function unmountGL() {
  pendingRoot = null;
  runtime?.unmountGL();
}

export function hideGL(duration = 0.6) {
  return runtime?.hideGL(duration);
}

export function setBackground(...args: BgArgs): ReturnType<Runtime['setBackground']> {
  if (runtime) return runtime.setBackground(...args);
  if (wanted) pendingBg = args;
  return null;
}

export function clearBackground() {
  pendingBg = null;
  runtime?.clearBackground();
}

/** Set a uniform on the GL plane of `el`; no-op before the runtime has loaded. */
export function glUniform(el: HTMLElement, name: string, value: number) {
  runtime?.setUniform(el, name, value);
}

/** Run `cb` once the runtime is initialised (immediately if it already is). */
export function onGLReady(cb: () => void) {
  if (runtime) cb();
  else readyCbs.push(cb);
}
