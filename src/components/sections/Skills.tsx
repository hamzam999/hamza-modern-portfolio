import { Link } from 'react-router-dom';
import { TechIcon } from '@/components/ui/TechIcon';
import { CARDS } from '@/content/cards';
import { SKILL_BRANCHES } from '@/content/skills';
import { SKILLS } from '@/content/site';
import { Rich } from './Rich';

const TONES = ['mint', 'aqua', 'butter', 'blue', 'lilac', 'peach', 'cream', 'mint', 'aqua', 'butter'] as const;
const WIDE = new Set(['frontend', 'devops-tools']);
const TITLE = new Map(CARDS.map((c) => [c.slug, c.cardTitle]));

/** Skills: every branch and every skill, always visible, as pastel colour blocks with logos and "Seen in" links. */
export function Skills() {
  return (
    <section className="sec s8" id="skills" aria-labelledby="skills-title">
      <div className="wrap">
        <p className="kick" data-reveal="up">{SKILLS.kicker}</p>
        <h2 id="skills-title" data-lines><Rich text={SKILLS.title} /></h2>
        <p className="sk__intro">{SKILLS.intro}</p>
        <p className="sk__legend"><span className="sk__core" aria-hidden="true" /> {SKILLS.legend}</p>
        <ul className="sk">
          {SKILL_BRANCHES.map((b, i) => (
            <li key={b.id} className={`sk__b${WIDE.has(b.id) ? ' sk__b--wide' : ''}`} data-tone={TONES[i % TONES.length]}>
              <h3>{b.title}</h3>
              <p className="sk__n">
                {b.nodes.length} skills{b.nodes.some((n) => n.depth === 'core') ? `, ${b.nodes.filter((n) => n.depth === 'core').length} ${SKILLS.coreLabel}` : ''}
              </p>
              <ul className="sk__l">
                {b.nodes.map((n) => (
                  <li key={n.id} className={n.depth === 'core' ? 'is-core' : undefined}>
                    <TechIcon name={n.name} size={24} />
                    <span>{n.name}</span>
                  </li>
                ))}
              </ul>
              <p className="sk__seen">
                <span>{SKILLS.seenIn}</span>
                {b.evidence.map((e) => {
                  if (e.startsWith('experience:')) {
                    const label = SKILLS.experience[e.slice('experience:'.length)] ?? 'Career';
                    return <a key={e} href="#experience">{label}</a>;
                  }
                  return <Link key={e} to={`/projects/${e}`}>{TITLE.get(e) ?? e}</Link>;
                })}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
