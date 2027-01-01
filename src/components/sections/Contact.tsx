import { useRef, useState } from 'react';
import { ARCADE_HREF, CONTACT_LINKS, shown } from '@/content/site';
import { LocaleLink as Link, useT } from '@/i18n/react';

/** Contact: the address as a big pill, then one card for a project and one for a team. */
export function Contact() {
  const t = useT();
  const c = { ...t.contact, ...CONTACT_LINKS };
  const A = t.arcadeTeaser;
  const reply = shown(c.reply);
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
            {available} <span className="ph">{t.ui.placeholderAvailability}</span>
          </p>
        )}
        <div className="mailrow">
          <a ref={mailRef} className="mail" href={c.mailto}><bdi>{c.email}</bdi></a>
          <button type="button" className="btn ghost copy" onClick={copy}>{c.copyLabel}</button>
          <p className="copy__st" role="status" aria-live="polite">{status}</p>
        </div>
        <div className="two">
          <div>
            <h3>{c.projectTitle}</h3>
            <p>
              {c.projectBody}
              {reply && (
                <>
                  {' '}
                  {reply} <span className="ph">{t.ui.placeholderReply}</span>
                </>
              )}
            </p>
          </div>
          <div>
            <h3>{c.teamTitle}</h3>
            <p>
              {c.teamBefore}
              <a href={c.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
              {c.teamMiddle}
              <a href={c.github} target="_blank" rel="noopener noreferrer">GitHub</a>
              {c.teamAfter}{' '}
              <Link to="/projects">{c.allProjects}</Link>.
            </p>
          </div>
        </div>
        <aside className="arcade-teaser" aria-labelledby="arcade-teaser-title">
          <div>
            <h3 id="arcade-teaser-title">{A.title}</h3>
            <p>{A.text}</p>
          </div>
          <Link className="btn ghost arcade-teaser__cta" to={ARCADE_HREF}>{A.cta}</Link>
        </aside>
      </div>
    </section>
  );
}
