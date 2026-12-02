import { Link } from 'react-router-dom';
import { CARDS } from '@/content/cards';
import { CAPABILITIES, CAPABILITIES_FOOTNOTE, CAPABILITIES_TITLE } from '@/content/site';

const TITLES = new Map(CARDS.map((c) => [c.slug, c.title]));

/** What I build (DESIGN 8.4): five full-width index rows, hairlines draw from the left. */
export function Capabilities() {
  return (
    <section id="capabilities" className="capabilities" aria-labelledby="capabilities-title">
      <div className="grid grid--cap">
        <h2 id="capabilities-title" className="capabilities__title t-xl c1" data-split="lines">{CAPABILITIES_TITLE}</h2>
      </div>
      <ul className="capabilities__list">
        {CAPABILITIES.map((g) => (
          <li key={g.id} className="cap">
            <span className="rule-draw" data-reveal="span" aria-hidden="true" />
            <div className="cap__row grid grid--cap">
              <h3 className="cap__title t-l c1">{g.title}</h3>
              <div className="cap__body c5">
                <p className="cap__promise t-body">{g.promise}</p>
                <p className="cap__tools t-s muted">{g.tools}</p>
              </div>
              <div className="cap__seen c9">
                <p className="cap__seen-label t-xs muted">Seen in</p>
                <ul className="cap__seen-list t-s">
                  {g.seenIn.filter((s) => TITLES.has(s)).map((s) => (
                    <li key={s}><Link className="link" to={`/projects/${s}`}>{TITLES.get(s)}</Link></li>
                  ))}
                </ul>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="grid grid--cap">
        <p className="capabilities__foot t-s muted c5">{CAPABILITIES_FOOTNOTE}</p>
      </div>
    </section>
  );
}
