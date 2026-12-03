import { HOW_COLORS } from '@/content/site';
import { useT } from '@/i18n/react';
import { Rich } from './Rich';

/** How I work: six numbered steps in a 3 by 2 grid (one column on phones). The line behind them is decoration. */
export function How() {
  const HOW = useT().how;
  return (
    <section className="sec s4" id="how" aria-labelledby="how-title">
      <div className="wrap">
        <p className="kick" data-reveal="up">{HOW.kicker}</p>
        <h2 id="how-title" data-lines><Rich text={HOW.title} /></h2>
        <ol className="mt">
          <li className="mt__line" aria-hidden="true">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
              <path className="mt__path" pathLength={1000} vectorEffect="non-scaling-stroke" d="M 16.67 25 H 83.33 C 83.33 50 72 50 61 50 H 39 C 28 50 16.67 50 16.67 75 H 83.33" />
            </svg>
          </li>
          {HOW.steps.map((s, i) => (
            <li key={s.title} className="m" data-c={HOW_COLORS[i]}>
              <span className="n" aria-hidden="true">{i + 1}</span>
              <div>
                <h3>{s.title}</h3>
                <p><Rich text={s.text} /></p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
