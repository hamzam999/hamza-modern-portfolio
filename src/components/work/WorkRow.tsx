import { Link } from 'react-router-dom';
import type { Card } from '@/content/cards';
import { Picture } from '@/components/media/Picture';

/** One index row: a single link to the case page; the slit figure is the shared-element source (DESIGN 8.9, 11.3). */
export function WorkRow({ card, hidden, priority }: { card: Card; hidden?: boolean; priority?: boolean }) {
  const flip = card.hasCapture
    ? { 'data-flip-img': `/projects/${card.slug}/hero-1280.webp`, 'data-focal': `${card.focal.x * 100}% ${card.focal.y * 100}%` }
    : { 'data-type-title': card.title, 'data-year': card.year };
  return (
    <li className="work-row" hidden={hidden} data-category={card.category}>
      <Link to={`/projects/${card.slug}`} className="work-row__link grid grid--cap">
        <span className="work-row__title t-l"><span className="work-row__name">{card.title}</span></span>
        <span className="work-row__text">
          <span className="work-row__one t-s">{card.oneLiner}</span>
          <span className="work-row__role t-s muted">{card.roleLine}</span>
        </span>
        <span className="work-row__year num">{card.year}</span>
        <span className="work-row__kind t-xs">{card.linkLabel}</span>
        <figure className="work-row__fig" data-flip-src={card.slug} {...flip} aria-hidden="true">
          <Picture card={card} sizes="(min-width: 768px) 120px, 100vw" width={1280} height={800} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'low'} />
        </figure>
      </Link>
    </li>
  );
}
