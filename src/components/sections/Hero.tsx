import { TechIcon } from '@/components/ui/TechIcon';
import { HERO, shown } from '@/content/site';
import { POSE_SCRIPT } from '@/motion/pose';
import { Rich } from './Rich';

/** Home hero: the one h1, the positioning line, chips, calls to action and two decorative captures. */
export function Hero() {
  const badge = shown(HERO.badge);
  return (
    <>
      <section className="sec s1" id="hero" aria-labelledby="hero-title">
        <div className="s1__stage">
          <div className="wrap s1__in">
            <h1 id="hero-title" className="s1__name">
              <span className="ln"><span>{HERO.nameLines[0]}</span></span>{' '}
              <span className="ln l2"><span>{HERO.nameLines[1]}</span></span>
              <span className="sr-only">, {HERO.role}</span>
            </h1>
            <div className="s1__rest">
              <p className="s1__role">
                <b aria-hidden="true">{HERO.roleLine.role}</b>
                <span>{HERO.roleLine.place}</span>
              </p>
              <p className="lead">
                <Rich text={HERO.lead} /> <em>{HERO.accent}</em>
              </p>
              <ul className="chips" aria-label="Main tools">
                {HERO.chips.map((c) => (
                  <li key={c}>
                    <TechIcon name={c} size={24} />
                    {c}
                  </li>
                ))}
              </ul>
              <div className="cta">
                <a className="btn" href={HERO.ctaPrimary.href}>
                  {HERO.ctaPrimary.label} <i aria-hidden="true">{ARROW}</i>
                </a>
                <a className="btn ghost" href={HERO.ctaSecondary.href}>{HERO.ctaSecondary.label}</a>
              </div>
              {badge && (
                <p className="badge">
                  {badge} <span className="ph">confirm availability</span>
                </p>
              )}
            </div>
          </div>
          {HERO.floats.map((f, i) => (
            <div key={f.slug} className={`float f${i + 1}`} aria-hidden="true">
              <div className="float__card">
                <img src={f.src} alt="" width={640} height={480} loading="lazy" decoding="async" />
              </div>
            </div>
          ))}
          {/* Persistent strip (motion hero only): role, place, call to action and scroll cue visible from the first frame while the name zooms.
              A decorative copy of the real role line and button that appear in the hero as the zoom resolves, so it is hidden from assistive tech. */}
          <div className="s1__strip" aria-hidden="true">
            <p className="s1__srole">
              <b data-t={HERO.roleLine.role} />
              <span data-t={HERO.roleLine.place} />
            </p>
            <p className="s1__cue">
              {HERO.scrollCue}
              <i />
            </p>
            <a className="btn" href={HERO.ctaPrimary.href} tabIndex={-1}>
              {HERO.ctaPrimary.label} <i aria-hidden="true">{ARROW}</i>
            </a>
          </div>
          <script dangerouslySetInnerHTML={{ __html: POSE_SCRIPT }} suppressHydrationWarning />
        </div>
      </section>
      <div className="mq" aria-hidden="true">
        <div>
          {[0, 1].map((n) =>
            HERO.marquee.map((w) => (
              <span key={`${n}-${w}`}>
                {w} <b className="mq__dot" />
              </span>
            )),
          )}
        </div>
      </div>
    </>
  );
}

/** Drawn as an inline SVG: Archivo's subset has no arrow glyph. */
const ARROW = (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 12h15M13 6l6 6-6 6" />
  </svg>
);
export { ARROW };
