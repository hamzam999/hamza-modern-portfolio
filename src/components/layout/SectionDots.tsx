import { useEffect, useRef, useState } from 'react';
import { SECTIONS } from '@/content/site';

/**
 * Home only: a side nav of real anchors (one dot per section) plus the thin accent progress bar at the top.
 * The current section is the last one whose top has passed the middle of the screen. Plain scroll listener, no
 * animation library, so it ships in the initial bundle at a few hundred bytes.
 */
export function SectionDots() {
  const [current, setCurrent] = useState(0);
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      let c = 0;
      SECTIONS.forEach((s, i) => {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top < innerHeight * 0.5) c = i;
      });
      setCurrent(c);
      const max = document.documentElement.scrollHeight - innerHeight;
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0})`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(read); };
    read();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    return () => {
      removeEventListener('scroll', onScroll);
      removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <>
      <div className="prog" ref={bar} aria-hidden="true" />
      <nav className="dots" aria-label="Sections">
        {SECTIONS.map((s, i) => (
          <a key={s.id} href={`#${s.id}`} data-l={s.label} aria-label={s.label} aria-current={i === current ? 'location' : undefined} />
        ))}
      </nav>
    </>
  );
}
