import { ABOUT } from '@/content/site';

/** About (DESIGN 8.5): statement left, bio and how I work right. No portrait slot until the owner sends one. */
export function About() {
  return (
    <section id="about" className="about" aria-labelledby="about-title">
      <div className="about__grid grid grid--cap">
        <h2 id="about-title" className="about__title t-s c1">{ABOUT.title}</h2>
        <p className="about__statement t-xl c1" data-split="lines">{ABOUT.statement}</p>
        <div className="about__facts c1" data-reveal="span">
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
        <div className="about__text c9" data-reveal="span">
          <p className="about__bio t-body">{ABOUT.bio}</p>
          <h3 className="about__how-title t-m">{ABOUT.howIWorkTitle}</h3>
          <ul className="about__how">
            {ABOUT.howIWork.map((h) => (
              <li key={h.lead} className="t-body"><strong>{h.lead}</strong> {h.text}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
