import { useRef, useState } from 'react';
import { Link } from '@/i18n/router';
import { LEVELS } from '@/content/levels';
import { LevelShell } from '@/components/ui/LevelShell';
import { TechIcon } from '@/components/ui/TechIcon';
import { useInView } from '@/lib/useInView';
import { fmt } from '@/i18n/locales';
import { useBranches, useExperiences, useProjects, type LocalBranch } from '@/i18n/localize';
import { useT } from '@/i18n/react';
import type { Experience, Project } from '@/types/content';
import { withBase } from '@/i18n/locales';

const level = LEVELS[2];
const PREVIEW = 6;

const ICON: Record<string, string> = {
  frontend: 'i-frontend',
  architecture: 'i-architecture',
  '3d-animation': 'i-3d',
  shopify: 'i-shopify',
  web3: 'i-web3',
  'ecommerce-saas': 'i-ecom',
  erp: 'i-erp',
  'devops-tools': 'i-devops',
  'ai-automation': 'i-ai',
  'learning-backend': 'i-learning',
};

function seenIn(branch: LocalBranch, experiences: readonly Experience<string>[], projects: readonly Project[]) {
  return branch.evidence.map((e) => {
    if (e.startsWith('experience:')) {
      const exp = experiences.find((x) => `experience:${x.id}` === e);
      return exp ? { key: e, label: exp.company, to: '#level-career' } : null;
    }
    const p = projects.find((x) => x.slug === e);
    return p ? { key: e, label: p.cardTitle, to: `/projects/${p.slug}` } : null;
  });
}

function BranchCard({ branch, page, delay, next }: { branch: LocalBranch; page: number; delay: number; next: boolean }) {
  const t = useT();
  const k = t.skills;
  const experiences = useExperiences();
  const projects = useProjects();
  const ref = useRef<HTMLLIElement | null>(null);
  const seen = useInView(ref, { rootMargin: '0px 0px -12% 0px' });
  const [open, setOpen] = useState(false);
  // Collapsed preview: core skills first, topped up with the rest in resume order, so every card is about the same height.
  const previewIds = new Set(
    [...branch.nodes.filter((n) => n.depth === 'core'), ...branch.nodes.filter((n) => n.depth !== 'core')].slice(0, PREVIEW).map((n) => n.id),
  );
  const extraN = branch.nodes.length - previewIds.size;
  const links = seenIn(branch, experiences, projects).filter((x): x is NonNullable<typeof x> => x !== null);
  const id = `branch-${branch.id}`;
  const coreN = branch.nodes.filter((n) => n.depth === 'core').length;
  const core = Math.round((coreN / Math.max(1, branch.nodes.length)) * 100);
  return (
    <li ref={ref} className={`l3__card${next ? ' l3__card--next' : ''}`} data-state={seen ? 'in' : 'pending'} data-open={open}>
      <span className="l3__visa" aria-hidden="true" style={{ '--d': `${delay}ms` } as React.CSSProperties}>
        <span>P.{String(page).padStart(2, '0')}</span>
      </span>
      <div className="l3__head">
        <span className="l3__icon" aria-hidden="true" style={{ '--core': `${core}` } as React.CSSProperties}>
          <svg width="30" height="30" focusable="false">
            <use href={withBase(`/art/sprite.svg#${ICON[branch.id] ?? 'i-frontend'}`)} />
          </svg>
        </span>
        <div>
          <h3 id={id} className="l3__h3">
            {branch.title}
          </h3>
          <p className="l3__tags">
            <span>{fmt(k.count, { n: branch.nodes.length })}</span>
            <span>{coreN > 0 ? fmt(k.coreCount, { n: coreN }) : branch.nodes.some((n) => n.depth === 'familiar') ? k.familiar : k.workingSkills}</span>
          </p>
        </div>
      </div>
      <ul className="l3__chips" id={`${id}-chips`} aria-labelledby={id}>
        {branch.nodes.map((n) => (
          <li key={n.id} className={`l3__chip l3__chip--${n.depth}${previewIds.has(n.id) ? '' : ' l3__chip--extra'}`}>
            <span className="l3__dot" aria-hidden="true" />
            <TechIcon name={n.tech} size={28} />
            {n.name}
            <span className="sr-only">, {k[n.depth]}</span>
          </li>
        ))}
      </ul>
      {/* Desktop: preview of 6 + "more". Phone: the whole card body is folded, so the section stays short. */}
      <button
        type="button"
        className={`l3__more${extraN > 0 ? '' : ' l3__more--phone'}`}
        aria-expanded={open}
        aria-controls={`${id}-chips`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="l3__more-wide">{open ? k.fewer : extraN === 1 ? k.moreOne : fmt(k.more, { n: extraN })}</span>
        <span className="l3__more-phone">{open ? k.hide : fmt(k.showAll, { n: branch.nodes.length })}</span>
        <span className="sr-only">{fmt(k.srIn, { title: branch.title })}</span>
      </button>
      {links.length > 0 && (
        <p className="l3__seen">
          <span>{k.seenIn}</span>{' '}
          {links.map((l, i) => (
            <span key={l.key}>
              {i > 0 && ' · '}
              {l.to.startsWith('#') ? <a href={l.to}>{l.label}</a> : <Link to={l.to}>{l.label}</Link>}
            </span>
          ))}
        </p>
      )}
    </li>
  );
}

/** Level 3, Skill Tree (plan 5.3): resume branches as passport pages, each with a visa stamp and "Seen in" links. */
export function L3SkillTree() {
  const k = useT().skills;
  const branches = useBranches();
  return (
    <LevelShell level={level} urduPosition="right" className="l3">
      <p className="l3__intro">{k.intro}</p>
      <ul className="l3__legend" aria-label={k.legend}>
        <li><span className="l3__dot l3__dot--core" aria-hidden="true" /> {k.core}</li>
        <li><span className="l3__dot l3__dot--working" aria-hidden="true" /> {k.working}</li>
        <li><span className="l3__dot l3__dot--familiar" aria-hidden="true" /> {k.familiar}</li>
      </ul>
      <ul className="l3__grid">
        {branches.map((b, i) => (
          <BranchCard key={b.id} branch={b} page={i + 1} delay={(i % 5) * 80} next={i === branches.length - 1} />
        ))}
      </ul>
    </LevelShell>
  );
}
