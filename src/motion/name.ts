// The name's width axis (DESIGN 4, "Width-axis animation"). Only the name animates `wdth`:
// the intro 75 -> 125 once, and the hero scroll-out 125 -> 100 (desktop stage only). If the intro
// drops frames (median deltaRatio > 1.4), the name jumps to 125 and the scroll-out retracts the
// lines with clip-path instead (paint only, no glyph re-shaping).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { onPage } from '@/engine';

export function startName() {
  onPage(({ intro }) => {
    const root = document.documentElement.classList;
    if (!root.contains('motion')) return;
    const wrap = document.querySelector<HTMLElement>('[data-trace-wrap]');
    const lines = [...document.querySelectorAll<HTMLElement>('.name__line[data-intro]')];
    if (!lines.length) return;
    const stage = root.contains('gl-ok') && !!wrap && matchMedia('(min-width: 1024px)').matches;

    gsap.set(lines, { '--wdth': 75 });
    const samples: number[] = [];
    const sample = () => { samples.push(gsap.ticker.deltaRatio()); };
    let slow = false;
    let scrub: ScrollTrigger | null = null;

    const makeScrub = () => {
      if (!stage || !wrap) return;
      scrub?.kill();
      const vars = {
        ease: 'none', immediateRender: false,
        scrollTrigger: { trigger: wrap, start: 'top top', end: () => `+=${0.18 * (wrap.offsetHeight - innerHeight)}`, scrub: true, invalidateOnRefresh: true },
      };
      const tw = slow
        ? gsap.fromTo(lines, { clipPath: 'inset(0 0 0% 0)' }, { clipPath: 'inset(0 0 100% 0)', ...vars })
        : gsap.fromTo(lines, { '--wdth': 125 }, { '--wdth': 100, ...vars });
      scrub = tw.scrollTrigger ?? null;
    };

    intro.add(() => gsap.ticker.add(sample), 0);
    intro.fromTo(lines, { '--wdth': 75 }, {
      '--wdth': 125, duration: 0.42, ease: 'span',
      onComplete: () => {
        gsap.ticker.remove(sample);
        const sorted = [...samples].sort((a, b) => a - b);
        slow = (sorted[Math.floor(sorted.length / 2)] ?? 1) > 1.4;
        if (slow) gsap.set(lines, { '--wdth': 125 });
        makeScrub();
      },
    }, 0);
    makeScrub(); // in case the visitor scrolls before the intro ends
    return () => { gsap.ticker.remove(sample); scrub?.kill(); };
  });
}
