import { ABOUT } from '@/content/site';

/** About (DESIGN 8.5), reworked as an instrument readout: statement and bio, four measured results as a spans row,
 *  three working rules, and the quick facts as one ruled strip. Every figure is already stated elsewhere in the content. */
export function About() {
  return (
    <section id="about" className="about" aria-labelledby="about-title">
      <div className="about__grid grid grid--cap">
        <h2 id="about-title" className="about__title t-s c1">{ABOUT.title}</h2>
        <p className="about__statement t-xl c1" data-split="lines">{ABOUT.statement}</p>
        <p className="about__bio t-body c9" data-reveal="span">{ABOUT.bio}</p>

        <div className="about__readouts" data-reveal="span">
          <h3 className="about__sub t-s">{ABOUT.readoutsTitle}</h3>
          <ul className="readouts">
            {ABOUT.readouts.map((r) => (
              <li key={r.label} className="readout">
                <span className="readout__rule" aria-hidden="true" />
                <p className="readout__value num">{r.value}{r.unit ? <span className="readout__unit"> {r.unit}</span> : null}</p>
                <p className="readout__label t-s">{r.label}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="about__how" data-reveal="span">
          <h3 className="about__sub t-s">{ABOUT.howIWorkTitle}</h3>
          <ol className="how">
            {ABOUT.howIWork.map((h, i) => (
              <li key={h.lead} className="how__item">
                <span className="how__n num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <p className="t-body"><strong>{h.lead}</strong> {h.text}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="about__facts" data-reveal="span">
          <h3 className="sr-only">{ABOUT.quickFactsTitle}</h3>
          <dl className="facts t-s">
            {ABOUT.quickFacts.map((f) => (
              <div key={f.label} className="facts__row">
                <dt className="muted">{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
