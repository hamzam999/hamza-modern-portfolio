import { LEVELS } from '@/content/levels';
import { HERO_CONTENT } from '@/content/profile';
import { PROJECTS } from '@/content/projects';
import { HeroCollage } from '@/components/art/HeroCollage';
import { Button } from '@/components/ui/Button';
import { LevelShell } from '@/components/ui/LevelShell';
import { MaskLine } from '@/components/ui/MaskLine';
import { TechIcon } from '@/components/ui/TechIcon';
import { fmt } from '@/i18n/locales';
import { useLocale, useT } from '@/i18n/react';

const level = LEVELS[0];

/** Level 1, Spawn (plan 5.1). The H1 is plain markup so it is the LCP element and paints immediately. */
export function L1Spawn() {
  const t = useT();
  const locale = useLocale();
  const h = t.hero;
  return (
    <LevelShell
      level={level}
      urduPosition="right"
      className="l1"
      heading={
        <>
          {t.name} <span className="l1__role">{h.title}</span>
        </>
      }
    >
      <MaskLine as="p" trigger="mount" delay={80} className="l1__lead">
        {h.lead}
      </MaskLine>
      <MaskLine as="p" trigger="mount" delay={200} className="l1__tagline">
        {h.tagline}
      </MaskLine>
      <div className="l1__meta">
        <ul className="l1__focus" aria-label={h.focus}>
          {HERO_CONTENT.focus.map((f) => (
            <li key={f}>
              <TechIcon name={f} />
              {f}
            </li>
          ))}
        </ul>
        <p className="l1__avail">
          {h.availability} · {t.location} · {h.remote}
        </p>
      </div>
      <div className="l1__actions">
        <Button as="a" href="#level-origin" size="lg">
          {h.start}
        </Button>
        <Button as="a" href="#level-archive" variant="secondary" size="lg">
          {h.skipProjects}
        </Button>
        <Button as="a" href="#level-contact" variant="ghost" size="lg" data-ab="cta_hire_me">
          {h.hire}
        </Button>
      </div>
      <HeroCollage />
      <p className="l1__note">{h.note}</p>
      <p className="l1__credits">
        {fmt(h.credits, { name: t.name.toLocaleUpperCase(locale), n: PROJECTS.length })}
      </p>
    </LevelShell>
  );
}
