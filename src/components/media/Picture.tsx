import type { Card } from '@/content/cards';
import { fmt } from '@/i18n/locales';
import { useT } from '@/i18n/react';

type CardImage = Pick<Card, 'slug' | 'title' | 'year' | 'focal' | 'alt' | 'hasCapture' | 'keyFact' | 'captureNote'>;

interface Props {
  card: CardImage;
  /** `sizes` attribute for the responsive srcSet (640w and 1280w). */
  sizes: string;
  width?: number;
  height?: number;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
  /** Adds `data-critical`: the loader waits for this image to decode before it exits. */
  critical?: boolean;
  className?: string;
  /** Inside a link that already has an accessible name: empty alt, so the visible text matches the name. */
  decorative?: boolean;
}

/**
 * Project image: avif + webp at 640w and 1280w from the media pipeline (public/projects/<slug>/hero-*).
 * Projects without a capture render a typographic cover (`.type-cover`, ink tone) instead.
 */
export function Picture({ card, sizes, width = 1280, height = 800, loading = 'lazy', fetchPriority, critical, className, decorative }: Props) {
  const t = useT();
  if (!card.hasCapture) {
    return (
      <div
        className={['type-cover', className].filter(Boolean).join(' ')}
        data-tone="ink"
        {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': fmt(t.cards.coverLabel, { title: card.title, note: card.captureNote.toLowerCase(), fact: card.keyFact }) })}
        style={{ aspectRatio: `${width} / ${height}` }}
      >
        <span className="type-cover__note t-xs" aria-hidden="true">{card.captureNote}</span>
        <span className="type-cover__fact" aria-hidden="true">{card.keyFact}</span>
        <span className="type-cover__title t-xs" aria-hidden="true">{card.title}</span>
        <span className="type-cover__year num" aria-hidden="true">{card.year}</span>
      </div>
    );
  }
  const base = `/projects/${card.slug}/hero`;
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={`${base}-640.avif 640w, ${base}-1280.avif 1280w`} sizes={sizes} />
      <source type="image/webp" srcSet={`${base}-640.webp 640w, ${base}-1280.webp 1280w`} sizes={sizes} />
      <img
        src={`${base}-1280.webp`}
        alt={decorative ? '' : card.alt}
        width={width}
        height={height}
        loading={loading}
        decoding="async"
        fetchPriority={fetchPriority}
        data-critical={critical ? '' : undefined}
        style={{ objectPosition: `${card.focal.x * 100}% ${card.focal.y * 100}%` }}
      />
    </picture>
  );
}
