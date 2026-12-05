import { useEffect, useRef, type ReactNode } from 'react';
import '@/content/i18n/en.register';
import { Link } from '@/i18n/router';
import type { Project } from '@/types/content';
import { fmt } from '@/i18n/locales';
import { useT } from '@/i18n/react';
import { MaskLine } from '@/components/ui/MaskLine';
import { ProjectHero } from '@/components/shelf/media';
import { yearLabel } from './ArchiveIndex';
import { prefersReducedMotion } from '@/lib/motion';

interface Props {
  project: Project;
  headingLevel: 1 | 2;
  /** Shows the "Open as a page" link (used by the detail sheet, Phase 3). */
  showPageLink?: boolean;
  /** Replaces the default poster (the sheet passes the ink-mask poster). */
  poster?: ReactNode;
  /** Sheet only: eyebrow, title, synopsis and year rise through masks after the clip opens (plan 6.8). */
  reveal?: boolean;
}

/** Content block shared by the detail sheet and `/projects/:slug`: the banner and the facts side by side, then the work as a timeline. */
export function ProjectDetail({ project: p, headingLevel, showPageLink, poster, reveal }: Props) {
  const t = useT();
  const k = t.project;
  const H = headingLevel === 1 ? 'h1' : 'h2';
  const Sub = headingLevel === 1 ? 'h2' : 'h3';
  const link = p.link;
  const eyebrow = `${t.categories[p.category]} · ${p.genre}`;
  const REVEAL_AT = 450;
  const eyebrowEl = reveal ? (
    <MaskLine as="p" className="pd__eyebrow" trigger="mount" delay={REVEAL_AT}>
      {eyebrow}
    </MaskLine>
  ) : (
    <p className="pd__eyebrow">{eyebrow}</p>
  );
  const titleEl = reveal ? (
    <MaskLine as="h2" className="pd__title" id={`pd-${p.slug}`} trigger="mount" delay={REVEAL_AT + 60}>
      {p.title}
    </MaskLine>
  ) : (
    <H className="pd__title" id={`pd-${p.slug}`} tabIndex={headingLevel === 1 ? -1 : undefined}>
      {p.title}
    </H>
  );
  const synopsisEl = reveal ? (
    <MaskLine as="p" className="pd__synopsis" trigger="mount" delay={REVEAL_AT + 120}>
      {p.synopsis}
    </MaskLine>
  ) : (
    <p className="pd__synopsis">{p.synopsis}</p>
  );
  // Page only: the timeline's line draws as you scroll and each node fills when the line reaches it (no motion: the line is complete).
  const tl = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = tl.current;
    if (!el || headingLevel !== 1 || prefersReducedMotion()) return;
    const fill = el.querySelector<HTMLElement>('.pd__tl-line i');
    const nodes = [...el.querySelectorAll<HTMLElement>('.pd__node')];
    el.classList.add('is-live');
    let raf = 0;
    const tick = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const mark = innerHeight * 0.7;
      const f = Math.min(1, Math.max(0, (mark - r.top) / r.height));
      if (fill) fill.style.transform = `scaleY(${f})`;
      for (const n of nodes) n.classList.toggle('is-on', n.getBoundingClientRect().top < mark);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(tick); };
    tick();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf); el.classList.remove('is-live'); };
  }, [headingLevel]);
  const subtitleEl = p.subtitle && <p className="pd__subtitle">{p.subtitle}</p>;
  // The parts that exist, numbered in order so a missing one never leaves a gap.
  const parts = [
    { id: 'engagement', title: k.engagement, show: true },
    { id: 'highlights', title: k.highlights, show: !!(p.highlights && p.highlights.length > 0) },
    { id: 'scope', title: k.scope, show: !!(p.productScope && p.productScope.length > 0) },
    { id: 'results', title: k.results, show: !!(p.claims && p.claims.length > 0) },
  ].filter((x) => x.show);
  const num = (id: string) => String(parts.findIndex((x) => x.id === id) + 1).padStart(2, '0');
  const has = (id: string) => parts.some((x) => x.id === id);
  return (
    <article className="pd">
      <div className="pd__top">
        <div className="pd__poster">{poster ?? <ProjectHero project={p} size="hero" eager={headingLevel === 1} />}</div>
        <header className="pd__head">
          {eyebrowEl}
          {titleEl}
          {subtitleEl}
          {synopsisEl}
          <aside className="pd__facts" aria-label={k.facts}>
            {p.role && (
              <div>
                <Sub className="pd__h">{k.myRole}</Sub>
                <p className="pd__text">{p.role}</p>
              </div>
            )}
            {p.year && (
              <div>
                <Sub className="pd__h">{k.year}</Sub>
                {reveal ? (
                  <MaskLine as="p" className="pd__text tabular" trigger="mount" delay={REVEAL_AT + 180}>
                    {yearLabel(p, t)}
                  </MaskLine>
                ) : (
                  <p className="pd__text tabular">{yearLabel(p, t)}</p>
                )}
              </div>
            )}
            <div>
              <Sub className="pd__h">{k.stack}</Sub>
              <ul className="pd__chips">
                {p.stack.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
            {p.tools && p.tools.length > 0 && (
              <div>
                <Sub className="pd__h">{k.tools}</Sub>
                <ul className="pd__chips">
                  {p.tools.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
            <div>
              <Sub className="pd__h">{k.link}</Sub>
              {link.kind === 'live' && (
                <>
                  <a className="btn btn--primary on-accent" href={link.url} rel="noopener noreferrer" target="_blank">
                    {k.visit}<span className="sr-only">{k.newTab}</span>
                  </a>
                  {link.note && <p className="pd__note">{link.note}</p>}
                </>
              )}
              {link.kind === 'repo' && (
                <a className="btn btn--primary on-accent" href={link.url} rel="noopener noreferrer" target="_blank">
                  {k.repo}<span className="sr-only">{k.newTab}</span>
                </a>
              )}
              {link.kind === 'private' && <p className="pd__text">{k.private[link.reason]}</p>}
              {link.kind === 'offline' && <p className="pd__text pd__oop">{k.offline}</p>}
              {showPageLink && (
                <p className="pd__note">
                  <Link to={`/projects/${p.slug}`}>{k.asPage}</Link>
                </p>
              )}
            </div>
          </aside>
        </header>
      </div>

      <div className="pd__tl" ref={tl}>
        <span className="pd__tl-line" aria-hidden="true"><i /></span>
        <section className="pd__part" aria-labelledby={`${p.slug}-engagement`}>
          <p className="pd__node" aria-hidden="true">{num('engagement')}</p>
          <Sub className="pd__ph" id={`${p.slug}-engagement`}>{k.engagement}</Sub>
          <div className="pd__pb">
            <p className="pd__text">{p.engagement}</p>
          </div>
        </section>
        {has('highlights') && (
          <section className="pd__part" aria-labelledby={`${p.slug}-highlights`}>
            <p className="pd__node" aria-hidden="true">{num('highlights')}</p>
            <Sub className="pd__ph" id={`${p.slug}-highlights`}>{k.highlights}</Sub>
            <div className="pd__pb">
              <ul className="pd__list">
                {p.highlights!.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
          </section>
        )}
        {has('scope') && (
          <section className="pd__part" aria-labelledby={`${p.slug}-scope`}>
            <p className="pd__node" aria-hidden="true">{num('scope')}</p>
            <Sub className="pd__ph" id={`${p.slug}-scope`}>{k.scope}</Sub>
            <div className="pd__pb">
              <ul className="pd__list">
                {p.productScope!.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
          </section>
        )}
        {has('results') && (
          <section className="pd__part" aria-labelledby={`${p.slug}-results`}>
            <p className="pd__node" aria-hidden="true">{num('results')}</p>
            <Sub className="pd__ph" id={`${p.slug}-results`}>{k.results}</Sub>
            <div className="pd__pb">
              <ul className="pd__list">
                {p.claims!.map((c) => (
                  <li key={c.text}>
                    {c.text} <span className="pd__src">{fmt(k.source, { s: fmt(k.sources[c.source], { name: t.name }) })}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </div>
      <p className="pd__credit">{fmt(k.credit, { name: t.name })}</p>
    </article>
  );
}
