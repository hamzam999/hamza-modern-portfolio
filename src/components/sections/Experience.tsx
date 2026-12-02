import { Link } from 'react-router-dom';
import { CARDS } from '@/content/cards';
import { EXPERIENCES } from '@/content/experience';
import { PROFILE } from '@/content/profile';
import { EXPERIENCE } from '@/content/site';
import { Rich } from './Rich';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ym = (v: string | null) => (v === null ? 'present' : `${MONTHS[Number(v.slice(5, 7)) - 1]!.slice(0, 3)} ${v.slice(0, 4)}`);
const TITLE = new Map(CARDS.map((c) => [c.slug, c.cardTitle]));

/** Experience: every role, newest first, with exact months, company, location and every detail line; then education and the award. */
export function Experience() {
  const roles = [...EXPERIENCES].reverse();
  return (
    <section className="sec s5" id="experience" aria-labelledby="experience-title">
      <div className="wrap">
        <p className="kick" data-reveal="up">{EXPERIENCE.kicker}</p>
        <h2 id="experience-title" data-lines><Rich text={EXPERIENCE.title} /></h2>
        <ol className="xl">
          {roles.map((e) => (
            <li key={e.id} id={`exp-${e.id}`} className="xl__r">
              <div className="xl__when">
                <b>
                  {e.end === null && <span className="xl__now">{EXPERIENCE.nowLabel}</span>}
                  {ym(e.start)} to {ym(e.end)}
                </b>
                <span>{[e.company, e.location].filter(Boolean).join(', ')}</span>
              </div>
              <div className="xl__body">
                <h3>{e.role}</h3>
                <ul className="xl__d">
                  {e.details.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
                {e.relatedProjects && e.relatedProjects.length > 0 && (
                  <p className="xl__rel">
                    <span>{EXPERIENCE.relatedLabel}</span>
                    {e.relatedProjects.map((p) => (
                      <Link key={p} to={`/projects/${p}`}>{TITLE.get(p) ?? p}</Link>
                    ))}
                  </p>
                )}
                {e.id === 'ith' && <p className="xl__award"><b>{EXPERIENCE.awardLabel}</b> {PROFILE.award}</p>}
              </div>
            </li>
          ))}
          <li className="xl__r xl__edu">
            <div className="xl__when">
              <b>{PROFILE.education.year}</b>
              <span>{PROFILE.education.city}</span>
            </div>
            <div className="xl__body">
              <h3>{EXPERIENCE.educationLabel}</h3>
              <p>{PROFILE.education.degree}, {PROFILE.education.school}, {PROFILE.education.city}, {PROFILE.education.year}.</p>
            </div>
          </li>
        </ol>
      </div>
    </section>
  );
}
