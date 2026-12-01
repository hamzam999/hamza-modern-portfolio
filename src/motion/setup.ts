// Global motion setup, passed to boot() by the Engine component. Touches no DOM.
// WP5 adds transitions, loader and the signature driver here.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';

export function setupMotion() {
  gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
  CustomEase.create('span', 'M0,0 C0.22,1 0.36,1 1,1');
}
