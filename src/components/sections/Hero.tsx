import { HERO, shown } from '@/content/site';
import { Rich } from './Rich';

/** Home hero: the one h1, the positioning line, chips, calls to action and two decorative captures. */
export function Hero() {
  const badge = shown(HERO.badge);
  return (
    <>
      <section className="sec s1" id="hero" aria-labelledby="hero-title">
        <div className="wrap">
          <h1 id="hero-title" className="s1__name">
            <span data-lines>{HERO.nameLines[0]}</span>{' '}
            <span className="l2" data-lines>{HERO.nameLines[1]}</span>
            <span className="sr-only">, {HERO.role}</span>
          </h1>
          <p className="lead" data-words="intro">
            <Rich text={HERO.lead} /> <em>{HERO.accent}</em>
          </p>
          <ul className="chips" aria-label="Main tools">
            {HERO.chips.map((c) => (
              <li key={c}>{c}</li>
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
        {HERO.floats.map((f, i) => (
          <div key={f.slug} className={`float f${i + 1}`} aria-hidden="true">
            <img src={f.src} alt="" width={640} height={480} loading="lazy" decoding="async" />
          </div>
        ))}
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
