// Global motion setup, passed to boot() by the Engine component. Touches no DOM at call time except
// registering listeners. Registers eases, loader, transitions, idle input and the trace driver.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';
import { startIdle } from './idle';
import { startLoader } from './loader';
import { initTransition } from './transition';
import { startName } from './name';
import { startConcept } from './trace';

export function setupMotion() {
  gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
  CustomEase.create('span', 'M0,0 C0.22,1 0.36,1 1,1');
  startIdle();
  startLoader();
  initTransition();
  startName();
  startConcept();
}
