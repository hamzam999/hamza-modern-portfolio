import { Link } from 'react-router-dom';
import type { Card } from '@/content/cards';
import { Picture } from '@/components/media/Picture';

/** Full-width 96 px bar; its slit figure is a shared-element source into the next case hero. */
export function NextBar({ card }: { card: Card }) {
  const flip = card.hasCapture
    ? { 'data-flip-img': `/projects/${card.slug}/hero-1280.webp`, 'data-focal': `${card.focal.x * 100}% ${card.focal.y * 100}%` }
    : { 'data-type-title': card.title, 'data-year': card.year };
  return (
    <Link to={`/projects/${card.slug}`} className="next-bar">
      <span className="next-bar__label t-l">Next: {card.title}</span>
      <figure className="next-bar__fig" data-flip-src={card.slug} {...flip} aria-hidden="true">
        <Picture card={card} sizes="100vw" width={1280} height={800} />
      </figure>
    </Link>
  );
}
