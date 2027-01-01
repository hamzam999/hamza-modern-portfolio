import type { CSSProperties } from 'react';
import { TechIcon } from '@/components/ui/TechIcon';
import { HERO, shown } from '@/content/site';
import { useCards } from '@/i18n/localize';
import { LocaleLink as Link, useLocale, useT } from '@/i18n/react';
import { fmt } from '@/i18n/locales';
import { letterPoses } from '@/motion/letters';
import { Rich } from './Rich';

/**
 * The name as real text, one aria-hidden span per letter so the intro can fly each one into place (the h1 carries the accessible name).
 * Arabic letters join, so Arabic is never split: each word is one span.
 */
function Letters({ text, from, poses, whole }: { text: string; from: number; poses: ReturnType<typeof letterPoses>; whole: boolean }) {
  const units = whole ? [text] : [...text];
  return units.map((c, i) => {
    const p = poses[from + i] ?? { x: 0, y: 0, r: 0, s: 1, b: 0, d: 0 };
    const style = { '--x': p.x, '--y': p.y, '--r': p.r, '--s': p.s, '--b': p.b, '--d': p.d } as CSSProperties;
    return <span key={i} className="ch" aria-hidden="true" style={style}>{c}</span>;
  });
}

/**
 * Home hero: the one h1, the positioning line, chips, calls to action and two linked captures.
 * [data-intro] marks the pre-script state (letters scattered, the rest waiting); src/motion/home.ts heroIntro() removes it. Without motion it never applies.
 */
export function Hero() {
  const t = useT();
  const h = t.hero;
  const locale = useLocale();
  const cards = useCards();
  const whole = locale === 'ar';
  const LINES = h.nameLines;
  const poses = letterPoses(whole ? LINES.length : LINES.join('').length);
  const TITLE = new Map(cards.map((c) => [c.slug, c.cardTitle]));
  const badge = shown(h.badge);
  return (
    <>
      <section className="sec s1" id="hero" aria-labelledby="hero-title" data-intro="">
        <div className="s1__stage">
          <div className="wrap s1__in">
            <h1 id="hero-title" className="s1__name" aria-label={`${LINES.join(' ')}, ${h.role}`}>
              <span className="ln"><Letters text={LINES[0]} from={0} poses={poses} whole={whole} /></span>{' '}
              <span className="ln l2"><Letters text={LINES[1]} from={whole ? 1 : LINES[0].length} poses={poses} whole={whole} /></span>
            </h1>
            <div className="s1__rest">
              <p className="s1__role">
                <b aria-hidden="true">{h.roleLine.role}</b>
                <span>{h.roleLine.place}</span>
              </p>
              <p className="lead">
                <Rich text={h.lead} /> <em>{h.accent}</em>
              </p>
              <ul className="chips" aria-label={h.chipsLabel}>
                {HERO.chips.map((c) => (
                  <li key={c}>
                    <TechIcon name={c} size={24} />
                    <bdi>{c}</bdi>
                  </li>
                ))}
              </ul>
              <div className="cta">
                <a className="btn" href={HERO.ctaPrimary.href} data-ab="cta_start_project">
                  {h.ctaPrimary} <i aria-hidden="true">{ARROW}</i>
                </a>
                <a className="btn ghost" href={HERO.ctaSecondary.href}>{h.ctaSecondary}</a>
              </div>
              {badge && (
                <p className="badge">
                  {badge} <span className="ph">{t.ui.placeholderAvailability}</span>
                </p>
              )}
            </div>
          </div>
          {HERO.floats.map((f, i) => (
            <Link key={f.slug} to={`/projects/${f.slug}`} className={`float f${i + 1}`} aria-label={fmt(h.floatLabel, { title: TITLE.get(f.slug) ?? f.slug })}>
              <span className="float__card">
                <picture>
                  <source type="image/avif" srcSet={f.src.replace(/\.webp$/, '.avif')} />
                  <img src={f.src} alt="" width={640} height={400} loading="lazy" decoding="async" />
                </picture>
              </span>
            </Link>
          ))}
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
