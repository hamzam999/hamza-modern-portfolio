import { useParams } from 'react-router-dom';
import { PROJECTS } from '@/content/projects';
import { CARDS, FEATURED } from '@/content/cards';
import { CaseFull } from '@/components/case/CaseFull';
import { CaseCompact } from '@/components/case/CaseCompact';
import NotFound from './NotFound';

const featured = FEATURED as readonly string[];
const ORDER = [...featured, ...CARDS.map((c) => c.slug).filter((s) => !featured.includes(s))];

export default function Project() {
  const { slug } = useParams();
  const project = PROJECTS.find((p) => p.slug === slug);
  const card = CARDS.find((c) => c.slug === slug);
  if (!project || !card) return <NotFound />;
  const nextSlug = ORDER[(ORDER.indexOf(project.slug) + 1) % ORDER.length];
  const next = CARDS.find((c) => c.slug === nextSlug) ?? card;
  return project.tier === 'full' ? (
    <CaseFull project={project} card={card} next={next} />
  ) : (
    <CaseCompact project={project} card={card} next={next} />
  );
}
