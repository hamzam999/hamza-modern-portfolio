import { HOW } from '@/content/site';
import { Rich } from './Rich';

/** How I work: four rules (approved wording). */
export function How() {
  return (
    <section className="sec s4" id="how" aria-labelledby="how-title">
      <div className="wrap">
        <p className="kick" data-reveal="up">{HOW.kicker}</p>
        <h2 id="how-title" data-reveal="up"><Rich text={HOW.title} /></h2>
        <ol className="mt">
          {HOW.rules.map((r, i) => (
            <li key={r.title} className="m">
              <span className="n" aria-hidden="true">{i + 1}</span>
              <div>
                <h3>{r.title}</h3>
                <p><Rich text={r.text} /></p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
