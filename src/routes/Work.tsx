import { useEffect, useMemo, useState } from 'react';
import { CARDS, FEATURED, PROJECT_COUNT, type Card } from '@/content/cards';
import { CATEGORY_LABEL, type ProjectCategory } from '@/types/content';
import { WorkRow } from '@/components/work/WorkRow';
import { EarlierWork } from '@/components/work/EarlierWork';

const featured = FEATURED as readonly string[];
const ORDERED: readonly Card[] = [
  ...featured.map((s) => CARDS.find((c) => c.slug === s)).filter((c): c is Card => Boolean(c)),
  ...CARDS.filter((c) => !featured.includes(c.slug)),
];
const CATEGORIES = Object.keys(CATEGORY_LABEL) as ProjectCategory[];

export default function Work() {
  const [ready, setReady] = useState(false); // filter bar renders after hydration only
  const [filter, setFilter] = useState<ProjectCategory | 'all'>('all');
  useEffect(() => setReady(true), []);
  const shown = useMemo(() => ORDERED.filter((c) => filter === 'all' || c.category === filter).length, [filter]);

  return (
    <main id="main" tabIndex={-1} className="work">
      <header className="work__head grid grid--cap">
        <h1 className="t-xl work__h1">Work</h1>
        <p className="t-s work__count">
          <span className="num">{PROJECT_COUNT}</span> projects, <span className="num">2024</span> to <span className="num">2026</span>
        </p>
      </header>
      <div className="work__filter grid grid--cap">
        {ready && (
          <div className="work__filter-bar" role="group" aria-label="Filter projects by category">
            {(['all', ...CATEGORIES] as const).map((k) => (
              <button
                key={k}
                type="button"
                className="filter-btn t-s"
                aria-pressed={filter === k}
                onClick={() => setFilter(k)}
              >
                {k === 'all' ? 'All' : CATEGORY_LABEL[k]}
              </button>
            ))}
          </div>
        )}
        <p className="sr-only" role="status" aria-live="polite">
          {ready ? `Showing ${shown} projects` : ''}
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
