import { useState, type ReactNode } from 'react';
import '@/content/i18n/en.register';
import { Link } from '@/i18n/router';
import type { Project } from '@/types/content';
import { fmt } from '@/i18n/locales';
import { useT } from '@/i18n/react';
import { MaskLine } from '@/components/ui/MaskLine';
import { ProjectHero } from '@/components/shelf/media';
import { FullPageLayout, hasFullPage } from './FullPageLayout';
import { yearLabel } from './ArchiveIndex';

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

/** Content block shared by the detail sheet and `/projects/:slug` (plan 3.11, 6.8). */
export function ProjectDetail({ project: p, headingLevel, showPageLink, poster, reveal }: Props) {
  const t = useT();
  const k = t.project;
  const H = headingLevel === 1 ? 'h1' : 'h2';
  const Sub = headingLevel === 1 ? 'h2' : 'h3';
  const link = p.link;
  const eyebrow = `${t.categories[p.category]} · ${p.genre}`;
  const REVEAL_AT = 450;
  const viewer = hasFullPage(p);
  const [more, setMore] = useState(false);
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
    <p className={`pd__synopsis${viewer && !more ? ' pd__synopsis--clamp' : ''}`}>{p.synopsis}</p>
  );
  const subtitleEl = p.subtitle && <p className="pd__subtitle">{p.subtitle}</p>;
  return (
    <article className={`pd${viewer ? ' pd--viewer' : ''}`}>
      {viewer ? (
        // Narrow screens: heading, description and the viewer share the first screen; wide screens: text left, viewer right.
        <div className="pd__first">
          <div className="pd__lead">
            {eyebrowEl}
            {titleEl}
            {subtitleEl}
            {synopsisEl}
            {!reveal && p.synopsis.length > 120 && (
              <button type="button" className="pd__more" aria-expanded={more} onClick={() => setMore((m) => !m)}>
                {more ? k.showLess : k.readMore}
              </button>
            )}
          </div>
          <div className="pd__poster pd__poster--viewer">
            <FullPageLayout project={p} headingLevel={headingLevel} stackBelow={showPageLink ? 768 : 1024} />
          </div>
        </div>
      ) : (
        <>
          {eyebrowEl}
          {titleEl}
          {subtitleEl}
          <div className="pd__poster">{poster ?? <ProjectHero project={p} size="hero" eager={headingLevel === 1} />}</div>
        </>
      )}
      <div className="pd__grid">
        <div className="pd__col">
          {!viewer && synopsisEl}

          {p.role && (
            <>
              <Sub className="pd__h">{k.myRole}</Sub>
              <p className="pd__text">{p.role}</p>
            </>
          )}
          <Sub className="pd__h">{k.engagement}</Sub>
          <p className="pd__text">{p.engagement}</p>

          {p.highlights && p.highlights.length > 0 && (
            <>
              <Sub className="pd__h">{k.highlights}</Sub>
              <ul className="pd__list">
                {p.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </>
          )}

          {p.productScope && p.productScope.length > 0 && (
            <>
              <Sub className="pd__h">{k.scope}</Sub>
              <ul className="pd__list">
                {p.productScope.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </>
          )}

          {p.claims && p.claims.length > 0 && (
            <>
              <Sub className="pd__h">{k.results}</Sub>
              <ul className="pd__list">
                {p.claims.map((c) => (
                  <li key={c.text}>
                    {c.text} <span className="pd__src">{fmt(k.source, { s: fmt(k.sources[c.source], { name: t.name }) })}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <aside className="pd__side" aria-label={k.facts}>
          <Sub className="pd__h pd__h--first">{k.stack}</Sub>
          <ul className="pd__chips">
            {p.stack.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          {p.tools && p.tools.length > 0 && (
            <>
              <Sub className="pd__h">{k.tools}</Sub>
              <ul className="pd__chips">
                {p.tools.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </>
          )}
          {p.year && (
            <>
              <Sub className="pd__h">{k.year}</Sub>
              {reveal ? (
                <MaskLine as="p" className="pd__text tabular" trigger="mount" delay={REVEAL_AT + 180}>
                  {yearLabel(p, t)}
                </MaskLine>
              ) : (
                <p className="pd__text tabular">{yearLabel(p, t)}</p>
              )}
            </>
          )}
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
        </aside>
      </div>
      <p className="pd__credit">{fmt(k.credit, { name: t.name })}</p>
    </article>
  );
}
