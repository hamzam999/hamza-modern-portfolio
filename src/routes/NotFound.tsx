import { LocaleLink as Link, useT } from '@/i18n/react';

/** Frame budget axis: 0 to 16.7 ms across the width, the 6.94 ms line (144 FPS) and the dropped frame at 14 ms. */
const AXIS_MS = 16.7;
const BUDGET_MS = 6.94;
const FRAME_MS = 14;
const pct = (ms: number) => `${((ms / AXIS_MS) * 100).toFixed(3)}%`;

/** DESIGN 8.11: the dropped-frame chart. The chart is decorative (`aria-hidden`); the page text carries the message. */
export default function NotFound() {
  const NOT_FOUND = useT().ui.notFound;
  return (
    <main id="main" tabIndex={-1} className="nf">
      <div className="nf__inner grid grid--cap">
        <figure className="nf__chart" aria-hidden="true" data-dropped-frame>
          <div className="nf__axis num">
            <span className="nf__tick" style={{ left: 0 }}>0 ms</span>
            <span className="nf__tick nf__tick--budget" style={{ left: pct(BUDGET_MS) }}>6.94 ms</span>
            <span className="nf__tick nf__tick--end" style={{ left: '100%' }}>16.7 ms</span>
          </div>
          <div className="nf__track">
            <span className="nf__bar" data-reveal="span" style={{ width: pct(FRAME_MS) }}>
              <i className="nf__cap" data-dropped-end />
            </span>
            <span className="nf__budget" style={{ left: pct(BUDGET_MS) }} />
          </div>
          <figcaption className="nf__label t-xs">{NOT_FOUND.label}</figcaption>
        </figure>
        <h1 className="nf__title t-xl">{NOT_FOUND.title}</h1>
        <p className="nf__body t-m">{NOT_FOUND.body}</p>
        <p className="nf__links t-body">
          <Link to="/" className="btn nf__link">{NOT_FOUND.home}</Link>
          <Link to="/projects" className="btn ghost nf__link">{NOT_FOUND.work}</Link>
        </p>
      </div>
    </main>
  );
}
