import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CARDS } from '@/content/cards';
import { Picture } from '@/components/media/Picture';
import { BUILD, type BuildCard } from '@/content/site';
import { Rich } from './Rich';

/**
 * One flip card: a real button, plus a sibling link to the project page (a link cannot sit inside a button). Button: hover or focus slides the detail panel up, a tap or Enter toggles it and
 * aria-expanded follows. The detail text is always in the DOM. With no JS the panel is shown below the face.
 */
function Card({ c }: { c: BuildCard }) {
  const [open, setOpen] = useState(false);
  const card = CARDS.find((x) => x.slug === c.slug);
  return (
    <div className={`bxw b-${c.id}`} data-span={c.span}>
    <button
      type="button"
      className={`bx${open ? ' open' : ''}`}
      data-tone={c.tone}
      aria-expanded={open}
      onClick={() => setOpen((o) => !o)}
    >
      <span className="bx__top">
        <span className="bx__plus" aria-hidden="true" />
        <span className="big">{c.big}</span>
      </span>
      <span className="bx__face">
        <span className="bx__title">{c.title}</span>
        <span className="bx__line">{c.line}</span>
      </span>
      <span className="alt">
        <span className="alt__t">
          <Rich text={c.detail} />
        </span>
        {card && (
          <span className="alt__fig" aria-hidden="true">
            {card.hasCapture ? (
              <Picture card={card} sizes="(min-width: 901px) 20vw, 60vw" width={640} height={400} decorative />
            ) : (
              <span className="alt__ph">{card.captureNote}</span>
            )}
          </span>
        )}
      </span>
    </button>
    {card && (
      <Link className="bx__go" to={`/projects/${card.slug}`}>
        {card.cardTitle}
        <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
      </Link>
    )}
    </div>
  );
}

export function Build() {
  return (
    <section className="sec s2" id="build" aria-labelledby="build-title">
      <div className="wrap">
        <p className="kick" data-reveal="up">{BUILD.kicker}</p>
        <h2 id="build-title" data-lines><Rich text={BUILD.title} /></h2>
        <p className="bento-hint" aria-hidden="true">{BUILD.hint}</p>
        <div className="bento">
          {BUILD.cards.map((c) => (
            <Card key={c.id} c={c} />
          ))}
        </div>
      </div>
    </section>
  );
}
