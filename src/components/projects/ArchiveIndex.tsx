import { Link } from '@/i18n/router';
import { fmt } from '@/i18n/locales';
import { useProjects } from '@/i18n/localize';
import { useT } from '@/i18n/react';
import type { Catalogue } from '@/content/i18n/en';
import type { Project, ProjectCategory } from '@/types/content';

const ORDER: readonly ProjectCategory[] = ['interactive', 'ecommerce', 'web3', 'product', 'ai', 'wordpress'];

export function statusOf(p: Pick<Project, 'link'>, t: Catalogue): { label: string; kind: 'live' | 'repo' | 'private' | 'oop' } {
  const kind = p.link.kind === 'offline' ? 'oop' : p.link.kind;
  return { label: t.archive.status[kind], kind };
}

/** Year text, empty when genuinely unknown (nothing is rendered for an empty label). */
export function yearLabel(p: Pick<Project, 'year' | 'yearStatus'>, t: Catalogue): string {
  if (!p.year) return '';
  return p.yearStatus === 'inferred' ? fmt(t.archive.approx, { year: p.year }) : p.year;
}

interface Props {
  variant: 'compact' | 'full';
}

/** Semantic list of all projects grouped by category (plan 6.10). SSR-rendered. */
export function ArchiveIndex({ variant }: Props) {
  const t = useT();
  const PROJECTS = useProjects();
  const H = variant === 'full' ? 'h2' : 'h4';
  return (
    <div className={`archive archive--${variant}`}>
      {ORDER.map((cat) => {
        const items = PROJECTS.filter((p) => p.category === cat);
        if (items.length === 0) return null;
        const hid = `archive-${variant}-${cat}`;
        return (
          <section key={cat} aria-labelledby={hid} className="archive__group">
            <H id={hid} className="archive__h">
              {t.categories[cat]} <span className="archive__count">({items.length})</span>
            </H>
            <ul className="archive__list">
              {items.map((p) => {
                const st = statusOf(p, t);
                return (
                  <li key={p.slug} className="archive__row">
                    <div className="archive__main">
                      <Link to={`/projects/${p.slug}`} className="archive__link">
                        {p.title}
                        <span className="sr-only">: {p.genre.toLowerCase()}</span>
                      </Link>
                      <p className="archive__sum">{p.seo.llmsSummary}</p>
                      <p className="archive__stack">{p.stack.slice(0, 3).join(' · ')}</p>
                    </div>
                    <div className="archive__side">
                      <span className={`badge badge--${st.kind}`}>{st.label}</span>
                      {variant === 'full' && yearLabel(p, t) && <span className="archive__year">{yearLabel(p, t)}</span>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
