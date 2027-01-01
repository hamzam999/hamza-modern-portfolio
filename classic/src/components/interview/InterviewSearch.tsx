interface Props {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;
  categories: string[];
}

import { useT } from '@/i18n/react';

export default function InterviewSearch({ searchQuery, setSearchQuery, selectedCategory, setSelectedCategory, categories }: Props) {
  const k = useT().interview;
  return (
    <div className="iv-search">
      <label className="iv-search__label" htmlFor="iv-q">
        {k.search}
      </label>
      <input
        id="iv-q"
        type="search"
        name="q"
        autoComplete="off"
        className="iv-search__input"
        placeholder={k.placeholder}
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
      />
      <div role="group" aria-label={k.category} className="iv-cats">
        {categories.map((cat) => (
          <button key={cat} type="button" aria-pressed={selectedCategory === cat} className="iv-cat" onClick={() => setSelectedCategory(cat)}>
            {cat === 'All' ? k.all : cat}
          </button>
        ))}
      </div>
    </div>
  );
}
