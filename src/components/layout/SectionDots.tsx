import { SECTIONS } from '@/content/site';

/**
 * Home only: a side rail of real anchors (one dot per section), a line that fills with scroll progress and the thin
 * accent bar at the top. Static markup: src/motion/home.ts moves aria-current and fills the line and the bar from
 * ScrollTrigger, so nothing here listens to scroll.
 */
export function SectionDots() {
  return (
    <>
      <div className="prog" aria-hidden="true" />
      <nav className="dots" aria-label="Sections">
        <span className="dots__track" aria-hidden="true">
          <i className="dots__fill" />
        </span>
        {SECTIONS.map((s, i) => (
          <a key={s.id} href={`#${s.id}`} data-l={s.label} aria-label={s.label} aria-current={i === 0 ? 'location' : undefined} />
        ))}
      </nav>
    </>
  );
}
