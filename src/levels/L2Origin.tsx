import { LEVELS } from '@/content/levels';
import { ABOUT_STATS } from '@/content/profile';
import { Portrait } from '@/components/art/Portrait';
import { LevelShell } from '@/components/ui/LevelShell';
import { MaskLine } from '@/components/ui/MaskLine';
import { fmt } from '@/i18n/locales';
import { useProfile } from '@/i18n/localize';
import { useT } from '@/i18n/react';

const level = LEVELS[1];

/** Level 2, Origin (plan 5.2): bio, quick facts as a definition list, stats as credits. */
export function L2Origin() {
  const t = useT();
  const profile = useProfile();
  const f = t.origin.facts;
  const facts: ReadonlyArray<readonly [string, React.ReactNode]> = [
    [f.role, fmt(f.roleValue, { title: profile.title, current: profile.currentRole.replace(' (Freelance)', ', freelance') })],
    [f.experience, f.experienceValue],
    [f.focus, f.focusValue],
    [f.education, `${profile.education.degree}, ${profile.education.school}, ${profile.education.city}, ${profile.education.year}`],
    [f.recognition, f.recognitionValue],
    [f.basedIn, t.location],
    [f.works, t.hero.remote],
    [f.email, <a key="e" href={`mailto:${profile.email}`}>{profile.email}</a>],
  ];
  return (
    <LevelShell level={level} urduPosition="right" className="l2">
      <div className="l2__grid">
        <div className="l2__bio">
          {profile.summary.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <Portrait />
        <dl className="l2__facts">
          {facts.map(([k, v]) => (
            <div key={k} className="l2__fact">
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <ul className="l2__stats" aria-label={t.origin.stats}>
        {ABOUT_STATS.map((s, i) => (
          <li key={s.value} className={`l2__stat${i === 4 ? ' l2__stat--extra' : ''}`}>
            <MaskLine as="span" className="l2__num" delay={i * 60}>
              {s.value}
            </MaskLine>
            <span className="l2__label">{t.origin.statLabels[i]}</span>
          </li>
        ))}
      </ul>
    </LevelShell>
  );
}
