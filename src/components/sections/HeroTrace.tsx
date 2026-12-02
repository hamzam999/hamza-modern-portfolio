import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Picture } from '@/components/media/Picture';
import { HERO } from '@/content/site';
import {
  ANNOTATIONS, NOW, RULER_YEARS, ROLES, ZOOM_DOMAIN, fraction, pos, spanFraction, traceBars,
  type Annotation, type TraceBar,
} from '@/content/trace';

const vars = (o: Record<string, number | string>) => o as CSSProperties;
const BARS = traceBars();
const at = (t: number, d = 0) => {
  const p = pos(t, d);
  return vars({ '--x0r': p.x0r, '--w0r': p.w0r, '--x0z': p.x0z, '--w0z': p.w0z });
};
/** Phone spine: the role name shows on the first featured row (in the phone's DOM order) of each lane. */
const ROLE_START = (() => {
  const m = new Map<string, string>();
  let prev = '';
  for (const b of BARS.filter((x) => x.chapter >= 0)) {
    if (b.card.lane !== prev) m.set(b.card.slug, ROLES.find((r) => r.id === b.card.lane)?.label ?? '');
    prev = b.card.lane;
  }
  return m;
})();
const NAVIG = (BARS.find((b) => b.chapter === 0) ?? BARS[0]) as TraceBar;

function Parts({ parts }: { parts: Annotation['parts'] }) {
  return (
    <>
      {parts.map((p, i) =>
        p.num ? (
          <span key={i} className={['num', p.budget ? 'num--budget' : ''].filter(Boolean).join(' ')}>{p.text.replace(/ (?=ms|FPS)/, ' ')}</span>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

function Bar({ b, role }: { b: TraceBar; role?: string }) {
  const c = b.card;
  const descId = `bar-${c.slug}-desc`;
  const title = c.cardTitle || c.title;
  return (
    <li className="trace__item" data-slug={c.slug} data-year={c.year.slice(0, 4)} data-featured={b.chapter >= 0 ? '' : undefined} style={vars({ '--order': b.chrono })}>
      <span className="trace__spine" aria-hidden="true">
        <span className="trace__spine-year num">{c.year.slice(0, 4)}</span>
        {role && <span className="trace__spine-role t-xs">{role}</span>}
      </span>
      <Link
        to={`/projects/${c.slug}`}
        className="bar"
        data-slug={c.slug}
        data-index={b.index}
        data-chapter={b.chapter}
        data-t={b.t}
        data-d={b.d}
        data-sub={b.sub}
        data-stack={c.stackShort.join(', ')}
        aria-label={c.hasCapture ? `${title} ${c.year}` : `${title} ${c.year}, ${c.keyFact}, ${c.captureNote.toLowerCase()}`}
        aria-describedby={descId}
        style={vars({ '--x0r': b.x0r, '--w0r': b.w0r, '--x0z': b.x0z, '--w0z': b.w0z })}
      >
        <figure
          className="bar__media"
          data-flip-src=""
          data-flip-img={c.hasCapture ? `/projects/${c.slug}/hero-1280.webp` : undefined}
          data-focal={`${c.focal.x * 100}% ${c.focal.y * 100}%`}
          data-gl="trace"
          data-type-title={c.hasCapture ? undefined : c.title}
          data-key-fact={c.hasCapture ? undefined : c.keyFact}
          data-capture-note={c.hasCapture ? undefined : c.captureNote}
          data-year={c.hasCapture ? undefined : c.year}
        >
          <Picture card={c} sizes="(min-width: 1024px) 45vw, 100vw" width={1280} height={800} loading={b.chapter === 0 ? 'eager' : 'lazy'} fetchPriority={b.chapter === 0 ? 'high' : 'low'} decorative />
        </figure>
        <span className="bar__label" aria-hidden="true">
          <span className="bar__title t-m">{title}</span>{' '}
          <span className="bar__year num">{c.year}</span>
        </span>
        <span className="bar__track" aria-hidden="true"><i /></span>
      </Link>
      <p id={descId} className="bar__desc t-s">
        {c.oneLiner}
        <span className="bar__role muted"> {c.roleLine}</span>
      </p>
    </li>
  );
}

/** Hero and Selected work: one sticky stage (DESIGN 8.2). Static composition; the WP5 driver only adds motion. */
export function HeroTrace() {
  const [z0, z1] = ZOOM_DOMAIN;
  const lane = ANNOTATIONS.filter((a) => a.kind === 'lane' && a.id !== 'newcomer');
  const flags = ANNOTATIONS.filter((a) => a.kind === 'flag');
  const newcomer = ANNOTATIONS.find((a) => a.id === 'newcomer');
  const next = pos(NOW, 0.5);
  return (
    <div className="trace-wrap" data-trace-wrap>
      <div className="trace-stage" data-trace-stage>
        <section className="hero" aria-labelledby="hero-title" data-hero>
          <div className="hero__inner grid grid--cap">
            <h1 id="hero-title" className="hero__title">
              <span className="name t-name" data-name>
                <span className="name__line" data-intro="">{HERO.nameLines[0]}</span>{' '}
                <span className="name__line" data-intro="">{HERO.nameLines[1]}</span>
              </span>
              <span className="sr-only">, </span>
              <span className="hero__tail t-m">{HERO.tail}</span>
            </h1>
            <p className="hero__positioning t-l" data-split="lines">{HERO.positioning}</p>
            <p className="hero__support t-s muted">{HERO.support}</p>
            <div className="hero__meter">
              <div className="meter" data-meter aria-hidden="true">
                <span className="meter__label t-xs">Your last frame</span>
                <span className="meter__scale"><i className="meter__fill" data-meter-fill /><i className="meter__tick" /></span>
                <span className="meter__vals num">
                  <span data-meter-value>0.0&nbsp;ms</span>
                  <span className="num--budget">6.94&nbsp;ms</span>
                </span>
                <span className="meter__cap t-xs muted">NAVIG’s budget at 144&nbsp;FPS</span>
              </div>
              <p className="meter__static t-xs muted">
                NAVIG: <span className="num">6.94&nbsp;ms</span> per frame at <span className="num">144&nbsp;FPS</span>
              </p>
            </div>
            {/* The status line is a placeholder until the owner confirms availability (03-content section 5). */}
            {!HERO.status.placeholder && <p className="hero__status t-xs muted">{HERO.status.text}</p>}
            <div className="hero__ctas">
              <a className="btn-primary btn-primary--block" href={HERO.ctaPrimary.href}>{HERO.ctaPrimary.label}</a>
              <Link className="link t-s hero__secondary" to={{ pathname: '/', hash: '#work' }}>{HERO.ctaSecondary.label}</Link>
              <a className="util-link t-xs" href={HERO.hiring.href} target="_blank" rel="noopener noreferrer">{HERO.hiring.label}</a>
            </div>
          </div>
        </section>

        <section id="work" className="trace" aria-labelledby="work-title" data-trace>
          <h2 id="work-title" className="trace__title t-s">Selected work, 2024 to now</h2>
          <div className="caption" aria-hidden="true" data-caption>
            <p className="caption__title t-xl" data-caption-title>{NAVIG.card.cardTitle || NAVIG.card.title}</p>
            <p className="caption__line t-m" data-caption-line>{NAVIG.card.oneLiner}</p>
            <p className="caption__meta t-s muted">
              <span data-caption-role>{NAVIG.card.roleLine}</span>
              {' | '}
              <span className="num" data-caption-year>{NAVIG.card.year}</span>
              {' | '}
              <span data-caption-stack>{NAVIG.card.stackShort.join(', ')}</span>
            </p>
          </div>
          <div className="trace__box" data-trace-box>
            <div className="trace__plot">
              <div className="trace__ruler" data-trace-ruler aria-hidden="true">
                {RULER_YEARS.map((y) => (
                  <span
                    key={y}
                    className="tick num"
                    data-t={y}
                    data-pre={y < z0 ? '' : undefined}
                    style={vars({ '--x0r': pos(y, 0).x0r, '--x0z': pos(y, 0).x0z })}
                  >
                    {y}
                  </span>
                ))}
                <span className="tick tick--now num" data-t={NOW} style={vars({ '--x0r': pos(NOW, 0).x0r, '--x0z': pos(NOW, 0).x0z })}>now</span>
              </div>
              <p className="trace__note t-xs muted">Within a year, order is not to scale</p>

              <div className="trace__roles" aria-hidden="true">
                {ROLES.map((r) => {
                  const zs = Math.max(r.start, z0);
                  const hidden = r.end <= z0;
                  return (
                    <span
                      key={r.id}
                      className="role"
                      data-role={r.id}
                      data-t={r.start}
                      data-d={Math.round((r.end - r.start) * 1e5) / 1e5}
                      data-pre={hidden ? '' : undefined}
                      style={vars({
                        '--x0r': pos(r.start, 0).x0r,
                        '--w0r': pos(0, r.end - r.start).w0r,
                        '--x0z': Math.max(0, fraction(zs, z0, z1)),
                        '--w0z': hidden ? 0 : spanFraction(r.end - zs, z0, z1),
                      })}
                    >
                      <span className="role__label t-xs">{r.label}</span>
                      <span className="role__years num">{r.years}</span>
                      {r.id === 'ith' && newcomer && <span className="role__note t-xs">{newcomer.parts[0]?.text}</span>}
                    </span>
                  );
                })}
              </div>

              <div className="trace__notes" aria-hidden="true">
                {lane.map((a) => (
                  <span key={a.id} className="note t-xs" data-note={a.id} data-slug={a.slug} data-t={a.t} style={at(a.t)}>
                    <Parts parts={a.parts} />
                  </span>
                ))}
              </div>

              <ul className="trace__bars" data-trace-bars>
                {BARS.map((b) => <Bar key={b.card.slug} b={b} role={ROLE_START.get(b.card.slug)} />)}
                <li className="trace__item trace__item--next">
                  <a
                    className="bar bar--next"
                    href={HERO.ctaPrimary.href}
                    aria-label="Next: your project"
                    data-t={NOW}
                    data-d={0.5}
                    style={vars({ '--x0r': next.x0r, '--w0r': next.w0r, '--x0z': next.x0z, '--w0z': next.w0z })}
                  >
                    <span className="bar__label"><span className="bar__title t-m"><span className="bar__long">Next: your project</span><span className="bar__short" aria-hidden="true">Next</span></span></span>
                    <span className="bar__track" aria-hidden="true"><i /></span>
                  </a>
                </li>
              </ul>

              <div className="trace__flags" aria-hidden="true">
                {flags.map((a) => (
                  <span key={a.id} className="note note--flag t-xs" data-note={a.id} data-slug={a.slug} data-t={a.t} style={at(a.t)}>
                    <Parts parts={a.parts} />
                  </span>
                ))}
              </div>

            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
