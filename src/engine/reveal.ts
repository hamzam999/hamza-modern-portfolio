// Declarative motion through data attributes. Authoring happens in markup:
//   data-split="lines|words|chars"   text reveal (SplitText), on scroll or on intro
//   data-reveal="up|fade|clip|scale|span"  block reveal (`span` extends from the left edge)
//   data-intro                        play with the page intro instead of on scroll
//   data-delay="0.2"                  extra delay (seconds)
//   data-parallax="0.15"              scrubbed vertical drift (fraction of element height)
// Every effect is skipped under reduced motion; CSS keeps content visible without JS.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { ease, prefersReducedMotion } from './env';

gsap.registerPlugin(ScrollTrigger, SplitText);

const durations = { lines: 0.55, words: 0.65, chars: 0.55 } as const;
const staggers = { lines: 0.05, words: 0.03, chars: 0.015 } as const;

// autoSplit re-splits after font load / resize. A text that already revealed must stay revealed,
// so the state lives outside onSplit.
function splitTween(el: HTMLElement, isIntro: boolean) {
  const type = (el.dataset.split || 'lines') as keyof typeof durations;
  const delay = parseFloat(el.dataset.delay || '0');
  const s = { tween: undefined as gsap.core.Tween | undefined, done: false, requested: false };
  const byLine = type === 'lines';
  SplitText.create(el, {
    type: byLine ? 'lines' : `lines,${type}`,
    mask: byLine ? undefined : 'lines',
    autoSplit: true,
    // A split line block keeps the real text; an aria-label on a plain <p> is prohibited ARIA, so lines opt out.
    aria: byLine ? 'none' : 'auto',
    linesClass: 'split-line',
    onSplit(self) {
      gsap.set(el, { visibility: 'visible' });
      if (s.done) return;
      const scrollTrigger = isIntro ? undefined : { trigger: el, start: 'top 88%', once: true };
      const common = {
        duration: durations[type],
        stagger: staggers[type],
        delay,
        paused: isIntro && !s.requested,
        onComplete: () => { s.done = true; },
        scrollTrigger,
      };
      if (byLine) {
        // Each line extends from its left edge (clip), no yPercent.
        s.tween = gsap.fromTo(
          self.lines,
          { clipPath: 'inset(0% 100% -0.1em 0%)' },
          { clipPath: 'inset(0% 0% -0.1em 0%)', ease: ease.span, ...common },
        );
      } else {
        const targets = type === 'words' ? self.words : self.chars;
        s.tween = gsap.from(targets, { yPercent: 110, rotate: type === 'chars' ? 0 : 2, ease: ease.out, ...common });
      }
      return s.tween;
    },
  });
  return () => { s.requested = true; s.tween?.play(); };
}

function blockTween(el: HTMLElement, paused: boolean) {
  const kind = el.dataset.reveal || 'up';
  const delay = parseFloat(el.dataset.delay || '0');
  const from: gsap.TweenVars =
    kind === 'fade' ? { autoAlpha: 0 }
    : kind === 'span' ? { clipPath: 'inset(0% 100% 0% 0%)', autoAlpha: 1 }
    : kind === 'clip' ? { clipPath: 'inset(100% 0% 0% 0%)', autoAlpha: 1 }
    : kind === 'scale' ? { scale: 1.15, clipPath: 'inset(12% 12% 12% 12%)', autoAlpha: 1 }
    : { y: 48, autoAlpha: 0 };
  const to: gsap.TweenVars =
    kind === 'span' ? { clipPath: 'inset(0% 0% 0% 0%)' }
    : kind === 'clip' || kind === 'scale' ? { clipPath: 'inset(0% 0% 0% 0%)', scale: 1 }
    : {};
  gsap.set(el, { visibility: 'visible' });
  return gsap.fromTo(el, from, {
    ...to,
    ...(kind === 'span' ? {} : { y: 0 }),
    autoAlpha: 1,
    duration: kind === 'fade' ? 1 : kind === 'span' ? 1.0 : 1.3,
    ease: kind === 'span' ? ease.span : ease.out,
    delay,
    paused,
    scrollTrigger: paused ? undefined : { trigger: el, start: 'top 90%', once: true },
  });
}

/** Wire every reveal inside `root`. Returns the intro timeline (paused) for the page entrance. */
export function initReveals(root: ParentNode = document) {
  const intro = gsap.timeline({ paused: true });
  if (prefersReducedMotion()) return intro;

  root.querySelectorAll<HTMLElement>('[data-split]').forEach((el) => {
    const isIntro = el.hasAttribute('data-intro');
    const play = splitTween(el, isIntro);
    if (isIntro) intro.add(play, 0);
  });
  root.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
    const isIntro = el.hasAttribute('data-intro');
    const t = blockTween(el, isIntro);
    if (isIntro) intro.add(() => t.play(), 0);
  });
  root.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => {
    const amount = parseFloat(el.dataset.parallax || '0.15');
    gsap.fromTo(el, { yPercent: -amount * 100 }, {
      yPercent: amount * 100,
      ease: 'none',
      scrollTrigger: { trigger: el.parentElement || el, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
  return intro;
}
