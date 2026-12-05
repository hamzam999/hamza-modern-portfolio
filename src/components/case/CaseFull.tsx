import type { Card } from '@/content/cards';
import type { Project } from '@/types/content';
import { formatRange } from '@/content/format';
import { useT } from '@/i18n/react';
import { CaseHero } from './CaseHero';
import { CallStack } from './CallStack';
import { CaseMeta } from './CaseMeta';
import { BrowseLive } from './BrowseLive';
import { NextBar } from './NextBar';
import { Num } from './Num';
import { CASE_IDEAS } from '@/content/caseNotes';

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

/** Under the hero, only where a frame rate is sourced (NAVIG, 144 FPS): a ruler of 16.7 one-millisecond ticks with the first 6.94 ms filled. Decorative (`aria-hidden`); the sentence in the story carries the fact. */
function FrameStrip({ card }: { card: Card }) {
  if (card.metric?.value !== '144') return null;
  return (
    <div className="frame-strip" aria-hidden="true">
      <div className="frame-strip__in grid grid--cap">
        <span className="frame-strip__k num"><bdi>{card.metric.value}</bdi> {card.metric.unit}</span>
        <span className="frame-strip__ruler"><i style={{ width: `${(6.94 / 16.7) * 100}%` }} /></span>
        <span className="frame-strip__k num"><bdi>6.94 / 16.7 ms</bdi></span>
      </div>
    </div>
  );
}

export function CaseFull({ project, card, next }: { project: Project; card: Card; next: Card }) {
  const t = useT();
  const k = t.case;
  const year = formatRange(project.year ?? '', t.ui.number.to);
  const scope = project.productScope;
  const note = CASE_IDEAS[project.slug];
  const idea = note && (!note.placeholder || import.meta.env.DEV) ? note : null;
  // Block numbers follow what is shown, so a hidden block never leaves a gap (01, 02, 03 even without an idea block).
  const shown = [true, !!idea, !!(project.highlights && project.highlights.length > 0), !!(project.claims && project.claims.length > 0)];
  const nums: string[] = [];
  let n = 0;
  shown.forEach((on) => { nums.push(on ? String(++n).padStart(2, '0') : ''); });
  return (
    <main id="main" tabIndex={-1} className="case case--full">
      <div className="case__top">
        <CallStack lane={project.lane} year={year} title={project.title} />
        <div className="case__split grid grid--cap">
          <div className="case__fig">
            <CaseHero card={card} />
            <FrameStrip card={card} />
          </div>
          <header className="case__head">
            <h1 className="t-xl">{project.title}</h1>
            <p className="t-m case__lead">{project.oneLiner}</p>
            <CaseMeta project={project} />
          </header>
        </div>
      </div>

      <section className="case-sec case-sec--blocks grid grid--cap" aria-labelledby="story-h">
        <h2 id="story-h" className="sr-only">{k.fourParts}</h2>
        <div className="case-blocks case-tl">
          <span className="case-tl__line" aria-hidden="true"><i /></span>
          <section className="case-block" aria-labelledby="problem-h">
            <p className="case-block__k num" aria-hidden="true">{nums[0]}</p>
            <h3 id="problem-h" className="t-m case-block__h">{k.problem}</h3>
            {project.engagement && <p className="case-block__t case-block__lead">{project.engagement}</p>}
            <p className="case-block__t">{project.synopsis}</p>
          </section>
          {idea && (
            <section className={`case-block${idea.placeholder ? ' case-block--placeholder' : ''}`} aria-labelledby="idea-h">
              <p className="case-block__k num" aria-hidden="true">{nums[1]}</p>
              <h3 id="idea-h" className="t-m case-block__h">{k.idea}</h3>
              <p className="case-block__t">{idea.text}</p>
            </section>
          )}
          {project.highlights && project.highlights.length > 0 && (
            <section className="case-block" aria-labelledby="decisions-h">
              <p className="case-block__k num" aria-hidden="true">{nums[2]}</p>
              <h3 id="decisions-h" className="t-m case-block__h">{k.decisions}</h3>
              <ul className="case-list">{project.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
              <p className="case-block__t case-block__own"><span className="muted">{k.myPart}</span>{project.role}</p>
              <p className="case-block__t t-s"><span className="muted">{k.stack}</span><bdi>{project.stack.join(', ')}</bdi>{project.tools && project.tools.length > 0 ? <><span className="muted">{k.tools}</span><bdi>{project.tools.join(', ')}</bdi></> : null}</p>
            </section>
          )}
          {project.claims && project.claims.length > 0 && (
            <section className="case-block" aria-labelledby="outcome-h">
              <p className="case-block__k num" aria-hidden="true">{nums[3]}</p>
              <h3 id="outcome-h" className="t-m case-block__h">{k.result}</h3>
              <ul className="case-list">
                {project.claims.map((c) => <li key={c.text}><Num text={c.text} /></li>)}
              </ul>
              {project.slug === 'navig' && (
                <>
                  <FrameAxis />
                  <p className="t-s">{k.fps[0]}<span className="num">144</span>{k.fps[1]}<span className="num">6.94</span>{k.fps[2]}</p>
                </>
              )}
            </section>
          )}
        </div>
      </section>

      {scope && scope.length > 0 && (
        <section className="case-sec grid grid--cap" aria-labelledby="scope-h">
          <h2 id="scope-h" className="t-m case-sec__h">{k.scope}</h2>
          <div className="case-sec__body c5">
            <p className="t-s muted">{k.scopeNote}</p>
            <ul className="case-list">{scope.map((s) => <li key={s}><Num text={s} /></li>)}</ul>
          </div>
        </section>
      )}

      <BrowseLive project={project} />

      <NextBar card={next} />
    </main>
  );
}
