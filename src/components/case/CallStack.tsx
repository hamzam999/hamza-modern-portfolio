import { LocaleLink as Link, useLocale, useT } from '@/i18n/react';

/** Breadcrumb as a call stack (DESIGN 8.10): each frame is indented one step more than its parent. */
export function CallStack({ lane, year, title }: { lane: 'ith' | 'freelance'; year: string; title: string }) {
  const k = useT().case;
  const comma = useLocale() === 'ar' ? '\u060c' : ','; // Arabic comma
  const laneLabel = lane === 'ith' ? k.laneIth : k.laneFreelance;
  return (
    <nav className="callstack grid grid--cap" aria-label={k.breadcrumb}>
      <ol className="callstack__list">
        <li className="callstack__frame" style={{ ['--depth' as string]: 0 }} data-reveal="span">
          <Link to="/" className="callstack__bar t-s">{k.career}</Link>
        </li>
        <li className="callstack__frame" style={{ ['--depth' as string]: 1 }} data-reveal="span">
          <Link to="/projects" className="callstack__bar t-s">{`${laneLabel}${comma}\u00a0`}<span className="num">{year}</span></Link>
        </li>
        <li className="callstack__frame" style={{ ['--depth' as string]: 2 }} data-reveal="span">
          <span className="callstack__bar t-s" aria-current="page">{title}</span>
        </li>
      </ol>
    </nav>
  );
}
