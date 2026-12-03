import type { Card } from '@/content/cards';
import type { Project } from '@/types/content';
import { formatRange } from '@/content/format';
import { useT } from '@/i18n/react';
import { CaseHero } from './CaseHero';
import { CallStack } from './CallStack';
import { CaseMeta } from './CaseMeta';
import { BrowseLive } from './BrowseLive';
import { Captures } from './Captures';
import { NextBar } from './NextBar';

export function CaseCompact({ project, card, next }: { project: Project; card: Card; next: Card }) {
  const t = useT();
  const k = t.case;
  return (
    <main id="main" tabIndex={-1} className="case case--compact">
      <CaseHero card={card} />
      <CallStack lane={project.lane} year={formatRange(project.year ?? '', t.ui.number.to)} title={project.title} />
      <header className="case__head grid grid--cap">
        <div className="case__title">
          <h1 className="t-xl">{project.title}</h1>
        </div>
        <CaseMeta project={project} />
      </header>

      <section className="case-sec grid grid--cap" aria-labelledby="summary-h">
        <h2 id="summary-h" className="t-m case-sec__h">{k.summary}</h2>
        <div className="case-sec__body c5">
          <p className="t-m">{project.oneLiner}</p>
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

      <section className="case-sec case-sec--captures grid grid--cap" aria-labelledby="captures-h">
        <h2 id="captures-h" className="t-m case-sec__h">{k.captures}</h2>
        <div className="case-sec__wide"><Captures project={project} /></div>
      </section>

      <NextBar card={next} />
    </main>
  );
}
