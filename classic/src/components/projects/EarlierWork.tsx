import { useEffect, useRef } from 'react';
import { fmt } from '@/i18n/locales';
import { useEarlier } from '@/i18n/localize';
import { useT } from '@/i18n/react';
import { withBase } from '@/i18n/locales';

/** Earlier work name to its print under public/archive (built by `npm run media`). The alt text is in the catalogue. No links: these projects are offline. */
const PRINTS: Record<string, string> = {
  'Louis Cardin': 'louis-cardin',
  'Sedef Anatolia': 'sedefanatolia',
  Slurvo: 'slurvo',
  'WanHam Leathers': 'wanhamleathers',
  'Bizthon Cursor': 'cursor',
};

function Wall() {
  const t = useT();
  const EARLIER_WORK = useEarlier();
  return (
    <ul className="earlier__wall">
      {EARLIER_WORK.map((w) => {
        const art = PRINTS[w.name];
        const alt = t.earlier.alts[w.name] ?? '';
        return art ? (
          <li key={w.name}>
            <figure className="earlier__print">
              <img src={withBase(`/archive/${art}-360.webp`)} srcSet={`${withBase(`/archive/${art}-360.webp`)} 360w, ${withBase(`/archive/${art}-720.webp`)} 720w`} sizes="(min-width: 640px) 140px, 30vw" width={360} height={450} alt={alt} loading="lazy" decoding="async" />
              <i className="strip" aria-hidden="true" />
            </figure>
            <span className="earlier__cap">{w.name}</span>
          </li>
        ) : null;
      })}
    </ul>
  );
}

function List({ prints }: { prints: boolean }) {
  const t = useT();
  const EARLIER_WORK = useEarlier();
  return (
    <ul className="earlier__list">
      {EARLIER_WORK.map((w) => (
        <li key={w.name} className="earlier__item">
          {prints && PRINTS[w.name] && (
            <figure className="earlier__print">
              <img
                src={withBase(`/archive/${PRINTS[w.name]}-360.webp`)}
                srcSet={`${withBase(`/archive/${PRINTS[w.name]}-360.webp`)} 360w, ${withBase(`/archive/${PRINTS[w.name]}-720.webp`)} 720w`}
                sizes="(min-width: 768px) 180px, 40vw"
                width={360}
                height={450}
                alt={t.earlier.alts[w.name] ?? ''}
                loading="lazy"
                decoding="async"
              />
              <i className="strip" aria-hidden="true" />
            </figure>
          )}
          <div className="earlier__text">
          <p className="earlier__name">
            <strong>{w.name}</strong> <span className="badge badge--oop">{t.earlier.oop}</span>
          </p>
          <p className="earlier__meta tabular">{w.year} · {w.context}</p>
          <p className="earlier__desc">{w.description}</p>
          <p className="earlier__stack">{w.stack.join(' · ')}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Earlier work (plan 5.4a): plain list, no pages, no links. `details` in Level 4, open list on /projects. */
export function EarlierWork({ variant }: { variant: 'details' | 'open' }) {
  const t = useT();
  const EARLIER_WORK = useEarlier();
  const ref = useRef<HTMLDetailsElement | null>(null);
  useEffect(() => {
    if (variant !== 'details') return;
    const open = () => {
      if (window.location.hash === '#earlier-work' && ref.current) ref.current.open = true;
    };
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, [variant]);

  if (variant === 'open') {
    return (
      <section id="earlier-work" aria-labelledby="earlier-work-h" className="earlier earlier--open">
        <h2 id="earlier-work-h" className="archive__h">{t.earlier.title}</h2>
        <p className="earlier__intro">{t.earlier.intro}</p>
        <List prints />
      </section>
    );
  }
  return (
    <section id="earlier-work" aria-label={t.earlier.title} className="earlier">
      <Wall />
      <details ref={ref}>
        <summary>{fmt(t.earlier.summary, { n: EARLIER_WORK.length })}</summary>
        <List prints={false} />
      </details>
    </section>
  );
}
