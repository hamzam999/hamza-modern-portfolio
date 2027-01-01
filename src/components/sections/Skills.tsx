import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { TechIcon } from '@/components/ui/TechIcon';
import type { Catalogue } from '@/content/i18n/en';
import { SKILL_BRANCHES as EN_BRANCHES } from '@/content/skills';
import { useBranches, useCards } from '@/i18n/localize';
import { fmt } from '@/i18n/locales';
import { LocaleLink as Link, useT } from '@/i18n/react';
import type { SkillBranch } from '@/types/content';
import { Rich } from './Rich';

const TONES = ['blue', 'mint', 'butter', 'aqua', 'peach', 'lilac', 'blue', 'mint', 'aqua', 'peach'] as const;
type Branch = SkillBranch<string>;
/** English skill names by id: icons and project matching always use them. */
const EN_NAMES = new Map(EN_BRANCHES.flatMap((b) => b.nodes.map((n) => [n.id, n.name] as const)));

/** "Next.js (App Router, SSR, SSG)" reads as "Next.js" in the core strip and in sentences. */
const short = (name: string) => name.replace(/ \(.*\)$/, '');

/** Cards whose own stack names the skill: exact word match only, so nothing is implied that the project data does not say. */
function projectsFor(name: string, CARDS: readonly { stackShort: string[]; slug: string }[]) {
  const n = short(name).toLowerCase();
  return CARDS.filter((c) => c.stackShort.some((s) => {
    const e = s.toLowerCase();
    return e === n || e.startsWith(`${n} `) || n.startsWith(`${e} `);
  }));
}

function UsedIn({ branch, skillId, SKILLS, enNames }: { branch: Branch; skillId: string | null; SKILLS: Catalogue['skills']; enNames: Map<string, string> }) {
  const CARDS = useCards();
  const TITLE = new Map(CARDS.map((c) => [c.slug, c.cardTitle]));
  const node = skillId ? branch.nodes.find((n) => n.id === skillId) : undefined;
  const direct = node ? projectsFor(enNames.get(node.id) ?? node.name, CARDS) : [];
  const fallback = !!node && direct.length === 0;
  const slugs = direct.length > 0 ? direct.map((c) => c.slug) : branch.evidence;
  return (
    <div className="sk2__used">
      <h4>{SKILLS.usedIn}{node ? <span>{`: ${short(node.name)}`}</span> : null}</h4>
      {fallback ? <p className="sk2__note">{SKILLS.noDirect}</p> : null}
      <ul>
        {slugs.map((e) => (
          <li key={e}>
            {e.startsWith('experience:') ? (
              <span className="sk2__plain">{SKILLS.experience[e.slice('experience:'.length)] ?? SKILLS.career}</span>
            ) : (
              <Link to={`/projects/${e}`}>{TITLE.get(e) ?? e}</Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Skills: a "Core stack" strip, then a two-pane picker. Every category panel is server-rendered and visible as a simple
 * grouped list; once hydrated, `.is-ready` turns it into tabs that show one panel at a time (so no-JS and crawlers see all 77 skills).
 */
export function Skills() {
  const SKILLS = useT().skills;
  const SKILL_BRANCHES = useBranches();
  const enNames = EN_NAMES;
  const [cat, setCat] = useState<string>(SKILL_BRANCHES[0]!.id);
  const [skill, setSkill] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const tabs = useRef<Record<string, HTMLButtonElement | null>>({});
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => setReady(true), []);

  const core = SKILL_BRANCHES.flatMap((b) => b.nodes.filter((n) => n.depth === 'core'));

  const pick = (id: string, focus = false) => {
    setCat(id);
    setSkill(null);
    const t = tabs.current[id];
    if (focus) t?.focus();
    const l = list.current;
    if (t && l && l.scrollWidth > l.clientWidth) l.scrollLeft = t.offsetLeft - (l.clientWidth - t.offsetWidth) / 2; // row mode on phones
  };
  const onKey = (e: KeyboardEvent) => {
    const ids = SKILL_BRANCHES.map((b) => b.id);
    const i = ids.indexOf(cat);
    const next = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? (i + 1) % ids.length
      : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? (i - 1 + ids.length) % ids.length
      : e.key === 'Home' ? 0 : e.key === 'End' ? ids.length - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    pick(ids[next]!, true);
  };

  return (
    <section className="sec s8" id="skills" aria-labelledby="skills-title">
      <div className="wrap">
        <p className="kick" data-reveal="up">{SKILLS.kicker}</p>
        <h2 id="skills-title" data-lines><Rich text={SKILLS.title} /></h2>
        <p className="sk__intro">{SKILLS.intro}</p>

        <div className="sk__core">
          <h3>{SKILLS.coreTitle} <small>{SKILLS.legend}</small></h3>
          <ul tabIndex={0} aria-label={SKILLS.coreTitle}>
            {core.map((n) => (
              <li key={n.id}>
                <TechIcon name={enNames.get(n.id) ?? n.name} size={28} />
                <span>{short(n.name)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className={`sk2${ready ? ' is-ready' : ''}`}>
          <div className="sk2__tabs" role="tablist" aria-label={SKILLS.tabsLabel} ref={list} onKeyDown={onKey}>
            <span className="sk2__ind" aria-hidden="true" />
            {SKILL_BRANCHES.map((b, i) => (
              <button
                key={b.id}
                type="button"
                role="tab"
                id={`sk-tab-${b.id}`}
                aria-selected={cat === b.id}
                aria-controls={`sk-panel-${b.id}`}
                tabIndex={cat === b.id ? 0 : -1}
                className="sk2__tab"
                data-tone={TONES[i]}
                ref={(el) => { tabs.current[b.id] = el; }}
                onClick={() => pick(b.id)}
              >
                <i className="sk2__dot" aria-hidden="true" />
                <span className="sk2__nm">{b.title}</span>
                <span className="sk2__ct">{b.nodes.length}<span className="sr-only"> {SKILLS.skillsWord}</span></span>
              </button>
            ))}
          </div>

          <div className="sk2__main">
            {SKILL_BRANCHES.map((b, i) => (
              <div
                key={b.id}
                role="tabpanel"
                id={`sk-panel-${b.id}`}
                aria-labelledby={`sk-tab-${b.id}`}
                className={`sk2__panel${cat === b.id ? ' is-active' : ''}`}
                data-tone={TONES[i]}
              >
                <div className="sk2__ph">
                  <h3>{b.title}</h3>
                  <span className="sk2__badge" data-n={b.nodes.length} data-fmt={SKILLS.skillsCount}>{fmt(SKILLS.skillsCount, { n: b.nodes.length })}</span>
                </div>
                <div className="sk2__body">
                  <ul className="sk2__pills" aria-label={fmt(SKILLS.skillsOf, { title: b.title })}>
                    {b.nodes.map((n) => (
                      <li key={n.id}>
                        <button
                          type="button"
                          className={`sk2__pill${n.depth === 'core' ? ' is-core' : ''}`}
                          aria-pressed={cat === b.id && skill === n.id}
                          onClick={() => setSkill(skill === n.id ? null : n.id)}
                        >
                          <TechIcon name={enNames.get(n.id) ?? n.name} size={24} />
                          <span>{n.name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <UsedIn branch={b} skillId={cat === b.id ? skill : null} SKILLS={SKILLS} enNames={enNames} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
