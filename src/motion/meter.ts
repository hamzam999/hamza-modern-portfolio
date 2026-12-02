// "Your last frame" (DESIGN 10.4): milliseconds of work done inside this page's ticker callbacks in the
// last frame. markStart runs first (prioritised), markEnd last; the GL render is re-queued behind it
// so the number includes the draw. Smoothed (EMA 0.2), text written 4 times a second. gl-ok only.
import { gsap } from 'gsap';
import { onGLReady, onPage } from '@/engine';

const BUDGET_MS = 16.7;

export function startMeter() {
  onPage(() => {
    const root = document.documentElement.classList;
    const meter = document.querySelector<HTMLElement>('[data-meter]');
    if (!meter || !root.contains('gl-ok') || !root.contains('motion')) return;
    const fill = meter.querySelector<HTMLElement>('[data-meter-fill]');
    const value = meter.querySelector<HTMLElement>('[data-meter-value]');
    let start = 0;
    let ema = 0;
    let lastWrite = 0;
    const markStart = () => { start = performance.now(); };
    const markEnd = () => {
      const now = performance.now();
      ema += (now - start - ema) * 0.2;
      if (now - lastWrite < 250) return;
      lastWrite = now;
      if (value) value.textContent = `${ema.toFixed(1)} ms`;
      fill?.style.setProperty('--meter', String(Math.min(100, (ema / BUDGET_MS) * 100).toFixed(1)));
    };
    gsap.ticker.add(markStart, false, true);
    gsap.ticker.add(markEnd);
    // The GL runtime adds its render callback when it loads: move the end mark behind it.
    onGLReady(() => { gsap.ticker.remove(markEnd); gsap.ticker.add(markEnd); });
    return () => { gsap.ticker.remove(markStart); gsap.ticker.remove(markEnd); };
  });
}
