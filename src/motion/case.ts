// Project detail page: the four-part timeline draws its line as you read and each numbered node pops when the line reaches it.
// Everything is visible before this runs; reduced motion (no html.motion) skips it entirely.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ease } from '@/engine/env';

export function initCase(): (() => void) | void {
  const list = document.querySelector<HTMLElement>('.case-tl');
  if (!list || !document.documentElement.classList.contains('motion')) return;
  const fill = list.querySelector<HTMLElement>('.case-tl__line i');
  if (fill) {
    gsap.fromTo(fill, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: list, start: 'top 70%', end: 'bottom 70%', scrub: true, invalidateOnRefresh: true } });
  }
  list.querySelectorAll<HTMLElement>('.case-block').forEach((b) => {
    const k = b.querySelector<HTMLElement>('.case-block__k');
    if (k) gsap.fromTo(k, { scale: 0.6 }, { scale: 1, duration: 0.55, ease: ease.spring, immediateRender: true, scrollTrigger: { trigger: b, start: 'top 72%', toggleActions: 'play none none reverse' } });
  });
  ScrollTrigger.refresh();
}
