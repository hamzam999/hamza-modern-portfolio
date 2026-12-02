import type { CSSProperties, ReactNode } from 'react';
import { EXPERIENCE_AXIS, EXPERIENCE_COPY, EXPERIENCE_TITLE } from '@/content/site';

const vars = (o: Record<string, number | string>) => o as CSSProperties;
const { start: A0, end: A1 } = EXPERIENCE_AXIS;
const r4 = (n: number) => Math.round(n * 1e4) / 1e4;

/** Wrap numbers in mono. Only real numbers get the mono face (DESIGN 4). */
function Nums({ text, pattern }: { text: string; pattern: RegExp }): ReactNode {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(pattern)) {
    const i = m.index ?? 0;
    if (i > last) out.push(text.slice(last, i));
    out.push(<span key={i} className="num">{m[0].replace(/ (?=%)/, '')}</span>);
    last = i + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}
const ALL_DIGITS = /\d[\d,.+]*%?/g;
/** Each number in its own mono run, so '30 to 50%' keeps its words in the body face. */
const METRICS = /\d+%|\d+(?= to \d+%)/g;

/** Experience (DESIGN 8.6): a network waterfall on a 2020 to now axis, newest first. */
export function Experience() {
  return (
    <section id="experience" className="experience" aria-labelledby="experience-title">
      <div className="grid grid--cap experience__head">
        <h2 id="experience-title" className="experience__title t-xl c1" data-split="lines">{EXPERIENCE_TITLE}</h2>
        <div className="experience__axis c9 num" aria-hidden="true">
          {EXPERIENCE_AXIS.ticks.map((y) => (
            <span key={y} className="tick" style={vars({ '--x': r4((y - A0) / (A1 - A0)) })}>{y}</span>
          ))}
        </div>
      </div>
      <ol className="experience__list">
        {EXPERIENCE_COPY.map((e) => (
          <li key={e.id} className="exp" data-kind={e.kind}>
            <span className="rule-draw" data-reveal="span" aria-hidden="true" />
            <article className="exp__row grid grid--cap" aria-labelledby={`exp-${e.id}`}>
              <div className="exp__main c1">
                <p className="exp__dates t-s"><Nums text={e.dates} pattern={ALL_DIGITS} /></p>
                <h3 id={`exp-${e.id}`} className="exp__title t-m">{e.title}{e.place ? <span className="muted">, {e.place}</span> : null}</h3>
                {e.paragraphs.map((p, i) => (
                  <p key={i} className="exp__text t-body"><Nums text={p} pattern={METRICS} /></p>
                ))}
              </div>
              {e.kind === 'role' && (
                <div className="exp__bar c9" aria-hidden="true">
                  {e.duration && (
                    <span
                      className="exp__len num"
                      data-side={(e.start - A0) / (A1 - A0) > 0.25 ? 'before' : 'after'}
                      style={vars({ '--x': r4((e.start - A0) / (A1 - A0)), '--w': r4((e.end - e.start) / (A1 - A0)) })}
                    >
                      {e.duration}
                    </span>
                  )}
                  <span
                    className="exp__span"
                    data-reveal="span"
                    style={vars({ '--x': r4((e.start - A0) / (A1 - A0)), '--w': r4((e.end - e.start) / (A1 - A0)) })}
                  />
                </div>
              )}
            </article>
          </li>
        ))}
      </ol>
    </section>
  );
}
