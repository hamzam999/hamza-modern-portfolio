import { useState } from 'react';
import { Picture } from '@/components/media/Picture';
import { BUILD_CARDS, type BuildCard } from '@/content/site';
import { useCards } from '@/i18n/localize';
import { LocaleLink as Link, useT } from '@/i18n/react';
import type { Catalogue } from '@/content/i18n/en';
import { Rich } from './Rich';

/**
 * One flip card: a real button, plus a sibling link to the project page (a link cannot sit inside a button). Button: hover or focus slides the detail panel up, a tap or Enter toggles it and
 * aria-expanded follows. The detail text is always in the DOM. With no JS the panel is shown below the face.
 */
function Card({ c, x }: { c: BuildCard; x: Catalogue['build']['cards'][number] }) {
  const [open, setOpen] = useState(false);
  const card = useCards().find((y) => y.slug === c.slug);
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
        <span className="big">{x.big}</span>
      </span>
      <span className="bx__face">
        <span className="bx__title">{x.title}</span>
        <span className="bx__line">{x.line}</span>
      </span>
      <span className="alt">
        <span className="alt__t">
          <Rich text={x.detail} />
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
  const BUILD = useT().build;
  return (
    <section className="sec s2" id="build" aria-labelledby="build-title">
      <div className="wrap">
        <p className="kick" data-reveal="up">{BUILD.kicker}</p>
        <h2 id="build-title" data-lines><Rich text={BUILD.title} /></h2>
        <p className="bento-hint" aria-hidden="true">{BUILD.hint}</p>
        <div className="bento">
          {BUILD_CARDS.map((c, i) => (
            <Card key={c.id} c={c} x={BUILD.cards[i]!} />
          ))}
        </div>
      </div>
    </section>
  );
}
