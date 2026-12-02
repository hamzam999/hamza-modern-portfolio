import { Fragment } from 'react';
import { PROJECT_COUNT } from '@/content/cards';
import { ABOUT_STATS, PROFILE } from '@/content/profile';
import { ABOUT } from '@/content/site';
import { Rich } from './Rich';

/** Wraps each phrase of `bold` found in the paragraph in <b>. Plain string logic, so the server and the client render the same. */
function withBold(text: string, bold: readonly string[]) {
  const hit = bold.filter((b) => text.includes(b));
  if (!hit.length) return text;
  const re = new RegExp(`(${hit.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`);
  return text.split(re).map((part, i) => (hit.includes(part) ? <b key={i}>{part}</b> : <Fragment key={i}>{part}</Fragment>));
}

/** About: the three summary paragraphs, the quick facts and all five stats (the count of projects is derived, never typed). */
export function About() {
  const stats = ABOUT_STATS.map((s) => (s.label === 'projects in the archive' ? { ...s, value: String(PROJECT_COUNT) } : s));
  return (
    <section className="sec s7" id="about" aria-labelledby="about-title">
      <div className="wrap">
        <p className="kick" data-reveal="up">{ABOUT.kicker}</p>
        <h2 id="about-title" data-lines><Rich text={ABOUT.title} /></h2>
        <div className="ab">
          <div className="ab__bio">
            {PROFILE.summary.map((p) => (
              <p key={p}>{withBold(p, ABOUT.bold)}</p>
            ))}
          </div>
          <dl className="ab__facts" aria-label={ABOUT.factsLabel}>
            {ABOUT.facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{k === 'Email' ? <a href={`mailto:${v}`}>{v}</a> : v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <ul className="pf" aria-label={ABOUT.statsLabel}>
          {stats.map((s) => {
            const m = /^(\d+)(\+|%)?$/.exec(s.value);
            return (
              <li key={s.label}>
                {m ? <b data-count={m[1]} data-suffix={m[2] ?? ''}>{s.value}</b> : <b className="pf__txt">{s.value}</b>}
                <span>{s.label}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
