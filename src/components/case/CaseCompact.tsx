import type { Card } from '@/content/cards';
import type { Project } from '@/types/content';
import { formatRange } from '@/content/format';
import { useT } from '@/i18n/react';
import { CaseHero } from './CaseHero';
import { CallStack } from './CallStack';
import { CaseMeta } from './CaseMeta';
import { BrowseLive } from './BrowseLive';
import { NextBar } from './NextBar';

export function CaseCompact({ project, card, next }: { project: Project; card: Card; next: Card }) {
  const t = useT();
  const k = t.case;
  return (
    <main id="main" tabIndex={-1} className="case case--compact">
      <div className="case__top">
        <CallStack lane={project.lane} year={formatRange(project.year ?? '', t.ui.number.to)} title={project.title} />
        <div className="case__split grid grid--cap">
          <div className="case__fig">
            <CaseHero card={card} />
          </div>
          <header className="case__head">
            <h1 className="t-xl">{project.title}</h1>
            <p className="t-m case__lead">{project.oneLiner}</p>
            <CaseMeta project={project} />
          </header>
        </div>
      </div>

      <section className="case-sec grid grid--cap" aria-labelledby="summary-h">
        <h2 id="summary-h" className="t-m case-sec__h">{k.summary}</h2>
        <div className="case-sec__body c5">
          <p>{project.synopsis}</p>
        </div>
      </section>

      {/* The role already sits in the header meta; this section appears only when there is more to say than that. */}
      {project.highlights && project.highlights.length > 0 && (
        <section className="case-sec grid grid--cap" aria-labelledby="did-h">
          <h2 id="did-h" className="t-m case-sec__h">{k.whatIDid}</h2>
          <div className="case-sec__body c5">
            <ul className="case-list">{project.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
          </div>
        </section>
      )}

      <BrowseLive project={project} />

      <NextBar card={next} />
    </main>
  );
}
