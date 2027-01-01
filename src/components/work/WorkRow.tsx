import { LocaleLink as Link } from '@/i18n/react';
import type { Card } from '@/content/cards';
import { Picture } from '@/components/media/Picture';

const AXIS = [2024, 2027] as const; // the same time axis as the home trace
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** One index row: a single link to the case page; the slit figure is the shared-element source (DESIGN 8.9, 11.3). */
export function WorkRow({ card, hidden, priority }: { card: Card; hidden?: boolean; priority?: boolean }) {
  const flip = card.hasCapture
    ? { 'data-flip-img': `/projects/${card.slug}/hero-1280.webp`, 'data-focal': `${card.focal.x * 100}% ${card.focal.y * 100}%` }
    : { 'data-type-title': card.title, 'data-year': card.year };
  const lo = clamp01((card.range.start - AXIS[0]) / (AXIS[1] - AXIS[0]));
  const w = clamp01((card.range.end - card.range.start) / (AXIS[1] - AXIS[0]));
  return (
    <li className="work-row" hidden={hidden} data-category={card.category}>
      <Link to={`/projects/${card.slug}`} className="work-row__link grid grid--cap">
        <span className="work-row__title t-l"><span className="work-row__name">{card.title}</span></span>
        <span className="work-row__text">
          <span className="work-row__one t-s">{card.oneLiner}</span>
          <span className="work-row__role t-s muted">{card.roleLine}</span>
        </span>
        <span className="work-row__meter">
          {card.metric && <span className="work-row__metric num">{card.metric.value} <span className="work-row__unit">{card.metric.unit}</span></span>}
          <span className="work-row__track" aria-hidden="true"><i style={{ left: `${lo * 100}%`, width: `${Math.max(w, 0.05) * 100}%` }} /></span>
          <span className="work-row__year num">{card.year}</span>
        </span>
        <span className="work-row__kind t-xs">{card.linkLabel}</span>
        <figure className="work-row__fig" data-flip-src={card.slug} {...flip} aria-hidden="true">
          <Picture card={card} sizes="(min-width: 768px) 120px, 100vw" width={1280} height={800} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'low'} />
        </figure>
      </Link>
    </li>
  );
}
