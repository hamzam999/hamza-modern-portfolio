import { SECTIONS } from '@/content/site';
import { useT } from '@/i18n/react';

/**
 * Home only: a side rail of real anchors (one dot per section), a line that fills with scroll progress and the thin
 * accent bar at the top. Static markup: src/motion/home.ts moves aria-current and fills the line and the bar from
 * ScrollTrigger, so nothing here listens to scroll.
 */
export function SectionDots() {
  const t = useT();
  return (
    <>
      <div className="prog" aria-hidden="true">
        <i className="prog__bar" />
        <span className="prog__ms num"><b>0.0</b> ms / 16.7</span>
      </div>
      <nav className="dots" aria-label={t.ui.sectionsNav}>
        <span className="dots__track" aria-hidden="true">
          <i className="dots__fill" />
        </span>
        {SECTIONS.map((s, i) => (
          <a key={s.id} href={`#${s.id}`} data-l={t.ui.sections[s.id]} aria-label={t.ui.sections[s.id]} aria-current={i === 0 ? 'location' : undefined} />
        ))}
      </nav>
    </>
  );
}
