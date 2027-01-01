// Global motion setup, passed to boot() by the Engine component. Touches no DOM at call time except
// registering listeners. Registers eases, transitions and the idle input.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';
import { onPage } from '@/engine';
import { idle, startIdle } from './idle';
import { initHome } from './home';
import { initCase } from './case';
import { initTransition } from './transition';
import { startMeter } from './meter';

export function setupMotion() {
  gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
  CustomEase.create('span', 'M0,0 C0.22,1 0.36,1 1,1');
  startIdle();
  initTransition();
  startDroppedFrame();
  startMeter();
  onPage(({ intro }) => initHome(intro));
  onPage(() => initCase());
}

/** 404: the end edge of the dropped-frame bar breathes 2 px from the idle clock. Off under reduced motion. */
function startDroppedFrame() {
  onPage(() => {
    const cap = document.querySelector<HTMLElement>('[data-dropped-frame] [data-dropped-end]');
    if (!cap || !document.documentElement.classList.contains('motion')) return;
    const tick = () => { cap.style.scale = String(1 + 0.25 * Math.sin(idle.t * 1.6)) + ' 1'; };
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); cap.style.scale = ''; };
  });
}
