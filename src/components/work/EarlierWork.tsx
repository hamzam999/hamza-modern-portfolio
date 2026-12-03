import { useEarlier } from '@/i18n/localize';
import { useT } from '@/i18n/react';

/** Earlier work: plain entries, no links, no pages (03-content "Earlier work"). Full descriptions from the previous site. */
export function EarlierWork() {
  const EARLIER_WORK = useEarlier();
  const t = useT();
  return (
    <section className="earlier grid grid--cap" aria-labelledby="earlier-h">
      <h2 id="earlier-h" className="t-m earlier__h c1">{t.index.earlier}</h2>
      <ul className="earlier__list c5">
        {EARLIER_WORK.map((w) => (
          <li key={w.name} className="t-s">
            <strong>{w.name}</strong>, <span className="num">{w.year}</span>, {w.context}. {w.description}
          </li>
        ))}
      </ul>
    </section>
  );
}
