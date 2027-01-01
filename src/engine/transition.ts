// Page transitions. Adapters run leave() while the next page loads, so a transition adds
// little or no latency. Override the look with setTransition().
import { gsap } from 'gsap';
import { ease, prefersReducedMotion } from './env';

export type Transition = {
  leave: (curtain: HTMLElement) => Promise<unknown> | gsap.core.Animation;
  enter: (curtain: HTMLElement) => Promise<unknown> | gsap.core.Animation;
};

// Default: a solid panel wipes up over the page, then lifts off the new one.
let current: Transition = {
  leave: (c) => gsap.timeline()
    .set(c, { autoAlpha: 1 })
    .fromTo(c.querySelector('.curtain__panel'), { yPercent: 100 }, { yPercent: 0, duration: 0.8, ease: ease.inOut }),
  enter: (c) => gsap.timeline()
    .to(c.querySelector('.curtain__panel'), { yPercent: -100, duration: 0.9, ease: ease.inOut })
    .set(c, { autoAlpha: 0 }),
};

// Reduced motion (or the footer toggle): no curtain at all, the page just swaps.
const reduced: Transition = {
  leave: (c) => gsap.set(c, { autoAlpha: 0 }),
  enter: (c) => gsap.set(c, { autoAlpha: 0 }),
};

export const setTransition = (t: Transition) => { current = t; };
const pick = () => (prefersReducedMotion() || !document.documentElement.classList.contains('motion') ? reduced : current);
const curtain = () => document.getElementById('curtain') as HTMLElement;

export const playLeave = () => Promise.resolve(pick().leave(curtain()));
export const playEnter = () => Promise.resolve(pick().enter(curtain()));
