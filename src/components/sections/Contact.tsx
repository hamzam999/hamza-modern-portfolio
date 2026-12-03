import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ARCADE_TEASER as A, CONTACT, shown } from '@/content/site';

/** Contact: the address as a big pill, then one card for a project and one for a team. */
export function Contact() {
  const c = CONTACT;
  const reply = shown(c.project.reply);
  const available = shown(c.availability);
  const [status, setStatus] = useState('');
  const mailRef = useRef<HTMLAnchorElement | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(c.email);
      setStatus(c.copied);
    } catch {
      const el = mailRef.current;
      if (el) {
        const r = document.createRange();
        r.selectNodeContents(el);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(r);
      }
      setStatus(c.copyFailed);
    }
  };
  return (
    <section className="sec s6" id="contact" aria-labelledby="contact-title">
      <div className="wrap">
        <p className="kick" data-reveal="up">{c.kicker}</p>
        <h2 id="contact-title" data-type>
          {c.title[0]} <br />
          {c.title[1]}
          <mark>{c.titleMark}</mark>
        </h2>
        <p className="s6__lead">{c.lead}</p>
        {available && (
          <p className="badge">
            {available} <span className="ph">confirm availability</span>
          </p>
        )}
        <div className="mailrow">
          <a ref={mailRef} className="mail" href={c.mailto}>{c.email}</a>
          <button type="button" className="btn ghost copy" onClick={copy}>{c.copyLabel}</button>
          <p className="copy__st" role="status" aria-live="polite">{status}</p>
        </div>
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
              {c.team.after}{' '}
              <Link to={c.team.all.href}>{c.team.all.label}</Link>.
            </p>
          </div>
        </div>
        <aside className="arcade-teaser" aria-labelledby="arcade-teaser-title">
          <div>
            <h3 id="arcade-teaser-title">{A.title}</h3>
            <p>{A.text}</p>
          </div>
          <Link className="btn ghost arcade-teaser__cta" to={A.href}>{A.cta}</Link>
        </aside>
      </div>
    </section>
  );
}
