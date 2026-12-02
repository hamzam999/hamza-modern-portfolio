/**
 * Hero zoom pose, run as an inline script right after the hero markup (rendered by Hero.tsx) so it executes the moment the
 * stylesheet is ready and before the first paint: the huge name is painted in its pose from the first frame. Same formula as zoomIntro() in src/motion/home.ts.
 */
export const POSE_SCRIPT = `/* Hero zoom pose, set before first paint so the huge name is the LCP (the name's first painted frame is already the huge pose, so it is the LCP): same formula as zoomIntro() in src/motion/home.ts. The name's width is taken as 7.22 em (Archivo at this weight and width), not measured, so the pose does not depend on which font is showing when this runs. */
(function () {
  var d = document.documentElement;
  if (!d.classList.contains('motion')) return;
  d.classList.add('pose-ok');
  var st = document.querySelector('.s1__stage'), h = document.querySelector('.s1__name'), inn = document.querySelector('.s1__in'), sp = document.querySelector('.s1__strip');
  if (!st || !h || !inn) return;
  var W = st.clientWidth, H = st.clientHeight, hh = h.offsetHeight, w = 7.22 * parseFloat(getComputedStyle(h).fontSize), wide = W > 900;
  if (!w || !hh || inn.offsetHeight > H - 16) { d.classList.add('zoom-off'); return; }
  var by = H - (sp ? sp.offsetHeight : 0) - 22, tp = 70;
  var s = Math.max(wide ? 2.4 : 1.5, Math.min(wide ? 6 : 7, (by - tp) / hh, (wide ? 3.1 : 1.8) * W / w));
  by = Math.min(by, tp + (by - tp + hh * s) / 2);
  d.style.setProperty('--zs', String(s));
  d.style.setProperty('--zx', Math.min(40, W * 0.05) - h.offsetLeft + 'px');
  d.style.setProperty('--zy', by - (h.offsetTop + hh) + 'px');
  d.classList.add('zoom-pose');
})();`;
