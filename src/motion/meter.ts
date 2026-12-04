// The header's frame-time meter (Header.tsx .fps): the real frame time from the one GSAP clock, smoothed, written about four times a
// second, and the page progress on its underline. Turns red when frames run over budget. Not started under reduced motion (the meter is hidden).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { onPage } from '@/engine';

export function startMeter() {
  onPage(() => {
    const el = document.querySelector<HTMLElement>('.fps');
    const ms = el?.querySelector<HTMLElement>('.fps__ms');
    const bar = el?.querySelector<HTMLElement>('.fps__bar');
    if (!el || !ms || !document.documentElement.classList.contains('motion')) return;
    let avg = 16.7;
    let since = 0;
    const tick = (_t: number, dt: number) => {
      if (document.hidden || dt <= 0 || dt > 250) return;
      avg += (dt - avg) * 0.08;
      since += dt;
      if (since < 250) return;
      since = 0;
      ms.textContent = avg.toFixed(1);
      el.classList.toggle('is-over', avg > 17.5);
    };
    gsap.ticker.add(tick);
    let st: ScrollTrigger | undefined;
    if (bar) {
      const set = gsap.quickSetter(bar, 'scaleX');
      set(0);
      st = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => set(self.progress) });
    }
    return () => { gsap.ticker.remove(tick); st?.kill(); el.classList.remove('is-over'); };
  });
}
