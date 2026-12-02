import { Link } from 'react-router-dom';
import { PROJECT_COUNT } from '@/content/cards';
import { WORK } from '@/content/site';
import { Rich } from './Rich';

/** Selected work: a sticky stack of browser-frame mockups (the full-page captures), then chips to the rest. */
export function Work() {
  return (
    <section className="sec s3" id="work" aria-labelledby="work-title">
      <div className="wrap">
        <p className="kick" data-reveal="up">{WORK.kicker}</p>
        <h2 id="work-title" data-lines><Rich text={WORK.title} /></h2>
        <div className="stack">
          {WORK.cards.map((c) => (
            <article key={c.slug} className="card" aria-labelledby={`work-${c.slug}`}>
              <div className="fr">
                <div className="bar" aria-hidden="true"><i /><i /><i /></div>
                <div className="vp">
                  <img src={`/projects/${c.slug}/full-desktop.webp`} alt={c.alt} width={c.w} height={c.h} loading="lazy" decoding="async" />
                </div>
              </div>
              <div className="pr">
                <p className="n">
                  {c.big}
                  <small>{c.unit}</small>
                </p>
                <h3 id={`work-${c.slug}`}>{c.title}</h3>
                <p data-words>{c.text}</p>
                <ul className="tg">
                  {c.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <Link className="case-link" to={`/projects/${c.slug}`}>
                  {WORK.caseLabel}
                  <span className="sr-only">: {c.title}</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
        <h3 className="more-h">{WORK.moreLabel}</h3>
        <ul className="chipbar">
          {WORK.more.map((m) => (
            <li key={m.slug}>
              <Link to={`/projects/${m.slug}`}>{m.label}</Link>
            </li>
          ))}
          <li>
            <Link className="chipbar__all" to={WORK.all.href}>{WORK.all.label(PROJECT_COUNT)}</Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
