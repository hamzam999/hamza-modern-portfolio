import { fmt } from '@/i18n/locales';
import { LocaleLink as Link, useT } from '@/i18n/react';
import type { Card } from '@/content/cards';
import { Picture } from '@/components/media/Picture';

/** Full-width 96 px bar; its slit figure is a shared-element source into the next case hero. */
export function NextBar({ card }: { card: Card }) {
  const k = useT().case;
  const flip = card.hasCapture
    ? { 'data-flip-img': `/projects/${card.slug}/hero-1280.webp`, 'data-focal': `${card.focal.x * 100}% ${card.focal.y * 100}%` }
    : { 'data-type-title': card.title, 'data-year': card.year };
  return (
    <Link to={`/projects/${card.slug}`} className="next-bar">
      <span className="next-bar__label t-l">
        {fmt(k.next, { title: card.title })}
        <svg className="next-bar__arrow" viewBox="0 0 32 16" width="32" height="16" aria-hidden="true" focusable="false">
          <path d="M0 8h29M22 1l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      </span>
      <figure className="next-bar__fig" data-flip-src={card.slug} {...flip} aria-hidden="true">
        <Picture card={card} sizes="100vw" width={1280} height={800} />
      </figure>
    </Link>
  );
}
