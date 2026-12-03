import { useEffect, useRef, type ReactNode } from 'react';
import { useCards, useExperiences, useProfile } from '@/i18n/localize';
import { fmt } from '@/i18n/locales';
import { LocaleLink as Link, useT } from '@/i18n/react';
import { Rich } from './Rich';
import { estimateRoadmap, layoutRoadmap } from './roadmap';

const names = (cards: readonly { slug: string; title: string; cardTitle: string }[]) => cards.flatMap((c) => [c.title, c.cardTitle].map((n) => ({ n, slug: c.slug }))).sort((a, b) => b.n.length - a.n.length);
const PASTELS = ['blue', 'peach', 'mint', 'butter', 'lilac', 'aqua'] as const;

/** Turns a project name inside a detail line into a link to its page. Plain string logic, so server and client match. */
function withProjectLinks(text: string, NAMES: ReturnType<typeof names>): ReactNode {
  const hit = NAMES.find((x) => text.includes(x.n));
  if (!hit) return text;
  const [before, ...rest] = text.split(hit.n);
  return (
    <>
      {before}
      <Link to={`/projects/${hit.slug}`}>{hit.n}</Link>
      {withProjectLinks(rest.join(hit.n), NAMES)}
    </>
  );
}

/**
 * Experience as a roadmap: one winding SVG path (decoration) and an ordered list of cards, newest first, starting at
 * "I am here". The path is rebuilt from the real dot positions after mount and on resize; motion/home.ts draws it with scroll.
 */
export function Experience() {
  const t = useT();
  const EXPERIENCE = t.experience;
  const num = t.ui.number;
  const ym = (v: string | null) => (v === null ? num.present : `${num.month[Number(v.slice(5, 7)) - 1]} ${v.slice(0, 4)}`);
  const CARDS = useCards();
  const TITLE = new Map(CARDS.map((c) => [c.slug, c.cardTitle]));
  const NAMES = names(CARDS);
  const roles = [...useExperiences()].reverse();
  const PROFILE = useProfile();
  const edu = PROFILE.education;
  const est = estimateRoadmap([...roles.map((e) => e.details.join('').length + 120), 160]);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    layoutRoadmap(el);
    const ro = new ResizeObserver(() => layoutRoadmap(el));
    ro.observe(el);
    void document.fonts?.ready.then(() => layoutRoadmap(el));
    return () => ro.disconnect();
  }, []);
  return (
    <section className="sec s5" id="experience" aria-labelledby="experience-title">
      <div className="wrap">
        <p className="kick" data-reveal="up">{EXPERIENCE.kicker}</p>
        <h2 id="experience-title" data-lines><Rich text={EXPERIENCE.title} /></h2>
        <div className="rm" ref={root}>
          <svg className="rm__svg" viewBox={`0 0 1000 ${est.h}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path className="rm__path" pathLength={1000} vectorEffect="non-scaling-stroke" d={est.d} />
            <circle className="rm__ball" r="11" />
          </svg>
          <ol className="rm__list" aria-label={EXPERIENCE.roadmapLabel}>
            {roles.map((e, i) => (
              <li key={e.id} id={`exp-${e.id}`} className="rm__i">
                {i === 0 && <p className="rm__here">{EXPERIENCE.hereLabel}</p>}
                <span className={i === 0 ? 'rm__dot rm__dot--now' : 'rm__dot'} aria-hidden="true" />
                <div className="rm__card" data-c={PASTELS[i % PASTELS.length]}>
                  <p className="rm__when">{fmt(EXPERIENCE.range, { from: ym(e.start), to: ym(e.end) })}</p>
                  <h3>{e.role}</h3>
                  <p className="rm__co">{[e.company, e.location].filter(Boolean).join(', ')}</p>
                  <ul className="rm__d">
                    {e.details.map((d) => (
                      <li key={d}>{withProjectLinks(d, NAMES)}</li>
                    ))}
                  </ul>
                  {e.relatedProjects && e.relatedProjects.length > 0 && (
                    <p className="rm__rel">
                      <span>{EXPERIENCE.relatedLabel}</span>
                      {e.relatedProjects.map((p) => (
                        <Link key={p} to={`/projects/${p}`}>{TITLE.get(p) ?? p}</Link>
                      ))}
                    </p>
                  )}
                  {e.id === 'ith' && <p className="rm__award"><b>{EXPERIENCE.awardLabel}</b> {PROFILE.award}</p>}
                </div>
              </li>
            ))}
            <li className="rm__i rm__edu">
              <span className="rm__dot" aria-hidden="true" />
              <div className="rm__card" data-c={PASTELS[roles.length % PASTELS.length]}>
                <p className="rm__when">{edu.year}</p>
                <h3>{EXPERIENCE.educationLabel}</h3>
                <p className="rm__co">{fmt(EXPERIENCE.eduLine, { degree: edu.degree, school: edu.school, city: edu.city, year: edu.year })}</p>
              </div>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}
