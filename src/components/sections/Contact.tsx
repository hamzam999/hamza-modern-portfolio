import { CONTACT, shown } from '@/content/site';

/** Contact: the address as a big pill, then one card for a project and one for a team. */
export function Contact() {
  const c = CONTACT;
  const reply = shown(c.project.reply);
  return (
    <section className="sec s6" id="contact" aria-labelledby="contact-title">
      <div className="wrap">
        <p className="kick" data-reveal="up">{c.kicker}</p>
        <h2 id="contact-title" data-reveal="up">
          {c.title[0]} <br />
          {c.title[1]}
          <mark>{c.titleMark}</mark>
        </h2>
        <a className="mail" href={c.mailto}>{c.email}</a>
        <div className="two">
          <div>
            <h3>{c.project.title}</h3>
            <p>
              {c.project.body}
              {reply && (
                <>
                  {' '}
                  {reply} <span className="ph">confirm reply time</span>
                </>
              )}
            </p>
          </div>
          <div>
            <h3>{c.team.title}</h3>
            <p>
              {c.team.before}
              <a href={c.team.linkedin.href} target="_blank" rel="noopener noreferrer">{c.team.linkedin.label}</a>
              {c.team.middle}
              <a href={c.team.github.href} target="_blank" rel="noopener noreferrer">{c.team.github.label}</a>
              {c.team.after}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
