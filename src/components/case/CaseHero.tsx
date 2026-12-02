import type { Card } from '@/content/cards';
import { Picture } from '@/components/media/Picture';

/** Shared-element target (DESIGN 11.3): the rect is fixed by `.case-hero` in case.css. No reveal attribute. */
export function CaseHero({ card }: { card: Card }) {
  return (
    <div className="case-hero">
      <Picture card={card} sizes="100vw" loading="eager" fetchPriority="high" critical />
    </div>
  );
}
