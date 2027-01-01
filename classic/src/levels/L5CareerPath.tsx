import { useRef } from 'react';
import { LEVELS } from '@/content/levels';
import { fmt } from '@/i18n/locales';
import { useExperiences, useProfile, useProjects } from '@/i18n/localize';
import { Link } from '@/i18n/router';
import { useT } from '@/i18n/react';
import { LevelShell } from '@/components/ui/LevelShell';
import { MaskLine } from '@/components/ui/MaskLine';
import { useInView } from '@/lib/useInView';
import type { Experience, YearMonth } from '@/types/content';
import { withBase } from '@/i18n/locales';

const level = LEVELS[4];
function fmtYM(ym: YearMonth, months: readonly string[]): string {
  const [y, m] = ym.split('-');
  return `${months[Number(m) - 1]} ${y}`;
}
/** Position on the ruler, 0..1 (plan 5.5): p = (year + (month - 1) / 12 - 2020) / 6, clamped. */
export function careerP(ym: YearMonth): number {
  const [y, m] = ym.split('-').map(Number) as [number, number];
  return Math.min(1, Math.max(0, (y + (m - 1) / 12 - 2020) / 6));
}

const ICON: Record<string, string> = { edu: 'c-edu', founder: 'c-store', thl: 'c-tag', ith: 'c-hex', freelance: 'c-laptop' };

/** Passport visa stamp at the foot of a checkpoint card. Decorative: the year and company are already in the text. */
function Visa({ icon, year, word }: { icon: string; year: string; word: string }) {
  return (
    <span className="l5__visa" aria-hidden="true">
      <svg width="30" height="30" focusable="false">
        <use href={withBase(`/art/sprite.svg#${icon}`)} />
      </svg>
      <span className="l5__visa-t">
        <b>{word}</b>
        <span className="tabular">{year}</span>
      </span>
    </span>
  );
}

function Checkpoint({ children, p, label, year, kind, icon, word }: { children: React.ReactNode; p: number; label: string; year: string; kind: string; icon: string; word: string }) {
  const ref = useRef<HTMLLIElement | null>(null);
  const seen = useInView(ref, { rootMargin: '0px 0px -45% 0px' });
  return (
    <li ref={ref} className={`l5__cp l5__cp--${kind}`} data-state={seen ? 'in' : 'pending'}>
      <span className="l5__year tabular">{year}</span>
      <span className="l5__node" aria-hidden="true" />
      <article className="l5__card" data-checkpoint="" data-p={p} data-label={label}>
        {children}
        <Visa icon={icon} year={year} word={word} />
      </article>
    </li>
  );
}

function ExpCard({ e }: { e: Experience<string> }) {
  const t = useT();
  const k = t.career;
  const projects = useProjects();
  const related = (e.relatedProjects ?? []).map((s) => projects.find((p) => p.slug === s)).filter((p) => !!p);
  return (
    <>
      <MaskLine as="h3" className="l5__role">
        {e.role}
      </MaskLine>
      <p className="l5__co">
        {e.company}
        {e.location ? ` · ${e.location}` : ''}
      </p>
      <p className="l5__dates tabular">
        <time dateTime={e.start}>{fmtYM(e.start, k.months)}</time> – {e.end ? <time dateTime={e.end}>{fmtYM(e.end, k.months)}</time> : k.present}
      </p>
      <ul className="l5__bul">
        {e.details.map((d) => (
          <li key={d}>{d}</li>
        ))}
      </ul>
      {e.id === 'ith' && <p className="l5__award">{k.award}</p>}
      {e.id === 'thl' && (
        <p className="l5__rel">
          <Link to="/#earlier-work">{t.earlier.relatedLink}</Link>
        </p>
      )}
      {related.length > 0 && (
        <p className="l5__rel">
          {k.related}{' '}
          {related.map((p, i) => (
            <span key={p.slug} className="l5__rel-i">
              <Link to={`/projects/${p.slug}`}>{p.cardTitle}</Link>
              {i < related.length - 1 && ' '}
            </span>
          ))}
        </p>
      )}
    </>
  );
}

/** Level 5, Career Path (plan 5.5): chronological checkpoints; the ruler switches to career mode while this level is active. */
export function L5CareerPath() {
  const t = useT();
  const k = t.career;
  const EXPERIENCES = useExperiences();
  const PROFILE = useProfile();
  const now = EXPERIENCES[EXPERIENCES.length - 1];
  return (
    <LevelShell level={level} urduPosition="right" className="l5">
      {now && (
        <p className="l5__now">
          {fmt(k.now, { role: now.role, company: now.company, date: fmtYM(now.start, k.months), location: now.location.toLowerCase() })}
        </p>
      )}
      <ol className="l5__path">
        <Checkpoint kind="edu" icon="c-edu" word={k.degree} p={0} label={`2020 · ${PROFILE.education.school}`} year="2020">
          <h3 className="l5__role l5__role--small">{k.education}</h3>
          <p className="l5__co">
            {fmt(k.eduLine, { degree: PROFILE.education.degree, school: PROFILE.education.school, city: PROFILE.education.city, year: PROFILE.education.year })}
          </p>
        </Checkpoint>
        {EXPERIENCES.map((e) => (
          <Checkpoint key={e.id} kind="exp" icon={ICON[e.id] ?? 'c-laptop'} word={k.entry} p={careerP(e.start)} label={`${e.start.slice(0, 4)} · ${e.company}`} year={e.start.slice(0, 4)}>
            <ExpCard e={e} />
          </Checkpoint>
        ))}
      </ol>
    </LevelShell>
  );
}
