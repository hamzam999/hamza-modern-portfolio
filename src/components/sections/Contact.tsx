import type { CSSProperties } from 'react';
import { CONTACT } from '@/content/site';
import { NOW } from '@/content/trace';

const vars = (o: Record<string, number | string>) => o as CSSProperties;

/** Contact (DESIGN 8.7): split frame, two paths, a strong vertical rule at column 8. */
export function Contact() {
  const { clients: c, hiring: h } = CONTACT;
  // Mini axis 2026 to a bit past now, in the contact section only.
  const lane = { x: 0, w: (NOW - 2026) / (NOW + 0.5 - 2026) };
  return (
    <section id="contact" className="contact" aria-labelledby="contact-title">
      <div className="grid grid--cap">
        <h2 id="contact-title" className="contact__title t-xl c1" data-split="lines">{CONTACT.title}</h2>
      </div>
      <div className="contact__frame grid grid--cap">
        <div className="contact__clients c1">
          <h3 className="t-m">{c.title}</h3>
          <p className="t-body">{c.body}</p>
          {!c.reply.placeholder && <p className="t-s muted">{c.reply.text}</p>}
          <p className="t-s muted">{c.remote}</p>
          <div className="contact__axis" aria-hidden="true" style={vars({ '--lane-w': Math.round(lane.w * 1e4) / 1e4 })}>
            <span className="contact__years num"><span>2026</span><span>now</span></span>
            <span className="contact__lane t-xs"><span className="contact__freelance">{c.laneLabel}</span></span>
          </div>
          <a className="btn-primary btn-primary--dashed btn-primary--block" href={c.cta.href}>{c.cta.label}</a>
          <p className="contact__next t-xs muted" aria-hidden="true">{c.next}</p>
        </div>
        <div className="contact__hiring c9">
          <h3 className="t-m">{h.title}</h3>
          <p className="t-body">{h.body}</p>
          <p className="t-s">
            {h.resume ? <a className="link" href={h.resume.href}>{h.resume.label}</a> : <a className="link" href={h.fallback.href} target="_blank" rel="noopener noreferrer">{h.fallback.label}</a>}
          </p>
          <ul className="contact__links t-s">
            <li><a className="util-link" href={h.linkedin.href} target="_blank" rel="noopener noreferrer">{h.linkedin.label}</a></li>
            <li><a className="util-link" href={h.github.href} target="_blank" rel="noopener noreferrer">{h.github.label}</a></li>
          </ul>
          <p className="t-s"><a className="util-link" href={`mailto:${h.email}`}>{h.email}</a></p>
        </div>
      </div>
    </section>
  );
}
