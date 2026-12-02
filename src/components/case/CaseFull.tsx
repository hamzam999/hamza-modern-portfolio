import type { Card } from '@/content/cards';
import type { Project } from '@/types/content';
import { formatRange } from '@/content/format';
import { CaseHero } from './CaseHero';
import { CallStack } from './CallStack';
import { CaseMeta } from './CaseMeta';
import { Captures } from './Captures';
import { NextBar } from './NextBar';
import { Num } from './Num';

/** NAVIG only: ms axis 0 to 16.7 with the red line at 6.94. Decorative; the sentence beside it carries the fact. */
function FrameAxis() {
  return (
    <figure className="frame-axis" aria-hidden="true">
      <div className="frame-axis__track">
        <span className="frame-axis__line" style={{ left: `${(6.94 / 16.7) * 100}%` }} />
      </div>
      <div className="frame-axis__ticks num"><span>0</span><span>16.7 ms</span></div>
    </figure>
  );
}

export function CaseFull({ project, card, next }: { project: Project; card: Card; next: Card }) {
  const year = formatRange(project.year ?? '');
  const scope = project.productScope;
  return (
    <main id="main" tabIndex={-1} className="case case--full">
      <CaseHero card={card} />
      <CallStack lane={project.lane} year={year} title={project.title} />
      <header className="case__head grid grid--cap">
        <div className="case__title">
          <h1 className="t-xl">{project.title}</h1>
          <p className="t-m case__lead">{project.oneLiner}</p>
        </div>
        <CaseMeta project={project} />
      </header>

      <section className="case-sec grid grid--cap" aria-labelledby="brief-h">
        <h2 id="brief-h" className="t-m case-sec__h">What it had to do</h2>
        <div className="case-sec__body c5"><p>{project.synopsis}</p></div>
      </section>

      {project.highlights && project.highlights.length > 0 && (
        <section className="case-sec grid grid--cap" aria-labelledby="built-h">
          <h2 id="built-h" className="t-m case-sec__h">What I built</h2>
          <ul className="case-sec__body c5 case-list">
            {project.highlights.map((h) => <li key={h}>{h}</li>)}
          </ul>
        </section>
      )}

      <section className="case-sec case-sec--stack grid grid--cap" aria-labelledby="how-h">
        <h2 id="how-h" className="t-m case-sec__h">How it was built</h2>
        <div className="case-sec__body case-frame">
          <p><span className="muted">Stack </span>{project.stack.join(', ')}</p>
          {project.tools && project.tools.length > 0 && <p><span className="muted">Tools </span>{project.tools.join(', ')}</p>}
          <p>{project.role}</p>
        </div>
      </section>

      {project.claims && project.claims.length > 0 && (
        <section className="case-sec grid grid--cap" aria-labelledby="outcome-h">
          <h2 id="outcome-h" className="t-m case-sec__h">Outcome</h2>
          <div className="case-sec__body c5">
            <ul className="case-list">
              {project.claims.map((c) => <li key={c.text}><Num text={c.text} /></li>)}
            </ul>
            {project.slug === 'navig' && (
              <>
                <FrameAxis />
                <p className="t-s">At <span className="num">144</span> FPS each frame has <span className="num">6.94</span> ms.</p>
              </>
            )}
          </div>
        </section>
      )}

      {scope && scope.length > 0 && (
        <section className="case-sec grid grid--cap" aria-labelledby="scope-h">
          <h2 id="scope-h" className="t-m case-sec__h">Product scope</h2>
          <div className="case-sec__body c5">
            <p className="t-s muted">Facts about the product, not claims about my part of it.</p>
            <ul className="case-list">{scope.map((s) => <li key={s}><Num text={s} /></li>)}</ul>
          </div>
        </section>
      )}

      <section className="case-sec case-sec--captures grid grid--cap" aria-labelledby="captures-h">
        <h2 id="captures-h" className="t-m case-sec__h">Captures</h2>
        <div className="case-sec__wide"><Captures project={project} /></div>
      </section>

      <NextBar card={next} />
    </main>
  );
}
