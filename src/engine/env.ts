// Reads the head-script flag (`html.motion`), so the localStorage `motion:v1` toggle works too.
export const prefersReducedMotion = () => !document.documentElement.classList.contains('motion');
export const isTouch = () => matchMedia('(hover: none), (pointer: coarse)').matches;
export const isMobile = () => matchMedia('(max-width: 767px)').matches;

// Shared easing vocabulary. Use these names everywhere; never invent per-component curves.
// `span` is a CustomEase registered in src/motion/setup.ts.
export const ease = {
  out: 'expo.out', // default entrance
  inOut: 'expo.inOut', // curtains, page transitions
  soft: 'power3.out', // small UI
  spring: 'back.out(1.6)', // playful pops, use rarely
  span: 'span', // every extend: reveals, bars, fills, underlines
} as const;
