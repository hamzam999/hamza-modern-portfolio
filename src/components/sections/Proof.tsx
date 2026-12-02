import { PROOF } from '@/content/site';
import { Rich } from './Rich';

/**
 * Proof: three figures and the career timeline. The figures carry their final value as text; `data-count` and
 * `data-suffix` are the hooks for a count-up (the text is already right with no script).
 */
export function Proof() {
  return (
    <section className="sec s5" id="proof" aria-labelledby="proof-title">
      <div className="wrap">
        <p className="kick" data-reveal="up">{PROOF.kicker}</p>
        <h2 id="proof-title" data-reveal="up"><Rich text={PROOF.title} /></h2>
        <ul className="pf">
          {PROOF.stats.map((s) => (
            <li key={s.text}>
              <b data-count={s.value} data-suffix={s.suffix}>{s.value}{s.suffix}</b>
              <span>{s.text}</span>
            </li>
          ))}
        </ul>
        <ol className="xp">
          {PROOF.timeline.map((t) => (
            <li key={t.when}>
              <b>{t.when}</b>
              <span>{t.what}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
