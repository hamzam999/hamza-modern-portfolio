import { useParams } from 'react-router-dom';
import '@/content/i18n/en.register';
import { useCards, useProjectText } from '@/i18n/localize';
import { PROJECTS } from '@/content/projects';
import { CARDS, FEATURED } from '@/content/cards';
import { CaseFull } from '@/components/case/CaseFull';
import { CaseCompact } from '@/components/case/CaseCompact';
import NotFound from './NotFound';

const featured = FEATURED as readonly string[];
const ORDER = [...featured, ...CARDS.map((c) => c.slug).filter((s) => !featured.includes(s))];

export default function Project() {
  const { slug } = useParams();
  const base = PROJECTS.find((p) => p.slug === slug);
  const project = useProjectText(base ?? PROJECTS[0]!);
  const cards = useCards();
  const card = cards.find((c) => c.slug === slug);
  if (!base || !card) return <NotFound />;
  const nextSlug = ORDER[(ORDER.indexOf(project.slug) + 1) % ORDER.length];
  const next = cards.find((c) => c.slug === nextSlug) ?? card;
  return project.tier === 'full' ? (
    <CaseFull project={project} card={card} next={next} />
  ) : (
    <CaseCompact project={project} card={card} next={next} />
  );
}
