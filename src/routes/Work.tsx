import { useEffect, useMemo, useRef, useState } from 'react';
import { tpl } from '@/i18n/react';
import { FEATURED, PROJECT_COUNT, type Card } from '@/content/cards';
import { fmt } from '@/i18n/locales';
import { useCards } from '@/i18n/localize';
import { useT } from '@/i18n/react';
import { CATEGORY_LABEL, type ProjectCategory } from '@/types/content';
import { WorkRow } from '@/components/work/WorkRow';
import { EarlierWork } from '@/components/work/EarlierWork';

const featured = FEATURED as readonly string[];
const order = (CARDS: readonly Card[]): readonly Card[] => [
  ...featured.map((s) => CARDS.find((c) => c.slug === s)).filter((c): c is Card => Boolean(c)),
  ...CARDS.filter((c) => !featured.includes(c.slug)),
];
const CATEGORIES = Object.keys(CATEGORY_LABEL) as ProjectCategory[];

export default function Work() {
  const t = useT();
  const cards = useCards();
  const ORDERED = useMemo(() => order(cards), [cards]);
  const [ready, setReady] = useState(false); // filter bar renders after hydration only
  const [filter, setFilter] = useState<ProjectCategory | 'all'>('all');
  useEffect(() => setReady(true), []);
  // On a phone the chips scroll sideways: while more lies past the end edge (either direction, RTL included) an arrow chip says so.
  const barRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const check = () => setMore(Math.abs(bar.scrollLeft) + bar.clientWidth < bar.scrollWidth - 6);
    check();
    bar.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => { bar.removeEventListener('scroll', check); window.removeEventListener('resize', check); };
  }, [ready]);
  const shown = useMemo(() => ORDERED.filter((c) => filter === 'all' || c.category === filter).length, [filter, ORDERED]);

  return (
    <main id="main" tabIndex={-1} className="work">
      <header className="work__head grid grid--cap">
        <h1 className="t-xl work__h1">{t.index.title}</h1>
        <p className="t-s work__count">
          {tpl(t.index.count, { n: <span className="num">{PROJECT_COUNT}</span>, from: <span className="num">2024</span>, to: <span className="num">2026</span> })}
        </p>
      </header>
      <div className="work__filter grid grid--cap">
        {ready && (
          <div className="work__filter-wrap" data-more={more ? '' : undefined}>
          <div className="work__filter-bar" ref={barRef} role="group" aria-label={t.index.filterLabel}>
            {(['all', ...CATEGORIES] as const).map((k) => (
              <button
                key={k}
                type="button"
                className="filter-btn t-s"
                aria-pressed={filter === k}
                onClick={() => setFilter(k)}
              >
                {k === 'all' ? t.index.all : t.cards.categories[k]}
              </button>
            ))}
          </div>
          </div>
        )}
        <p className="sr-only" role="status" aria-live="polite">
          {ready ? fmt(t.index.showing, { n: shown }) : ''}
        </p>
      </div>
      <ul className="work__list">
        {ORDERED.map((c, i) => (
          <WorkRow key={c.slug} card={c} priority={i === 0} hidden={filter !== 'all' && c.category !== filter} />
        ))}
      </ul>
      <EarlierWork />
    </main>
  );
}
