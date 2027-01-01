import { useLocation } from '@/i18n/router';
import { PROJECTS } from '@/content/projects';
import type { Catalogue } from '@/content/i18n/en';
import { useGame } from '@/game/store';
import { fmt } from '@/i18n/locales';
import { useLocale, useT } from '@/i18n/react';

export function pageLabel(pathname: string, p: Catalogue['ui']['pages']): string {
  if (pathname === '/projects') return p.archive;
  if (pathname.startsWith('/projects/')) {
    const slug = pathname.split('/')[2];
    const pr = PROJECTS.find((x) => x.slug === slug);
    return pr ? `${p.archive} / ${pr.spineTitle}` : p.archive;
  }
  if (pathname === '/arcade') return p.arcade;
  if (pathname === '/interview-framework') return p.interview;
  return p.lost;
}

/** "LEVEL 04 / 06 · ARCHIVE" on desktop, "04/06" on mobile; page name on other routes. Text swap is a mask slide. */
export function LevelLabel() {
  const { pathname } = useLocation();
  const t = useT();
  const locale = useLocale();
  const active = useGame((s) => s.activeLevel);
  if (pathname !== '/') {
    return (
      <span className="levellabel levellabel--page">
        <span className="levellabel__mask">
          <span className="levellabel__in">{pageLabel(pathname, t.ui.pages)}</span>
        </span>
      </span>
    );
  }
  const n = Math.max(1, active);
  const name = (t.levels[n - 1]?.name ?? '').toLocaleUpperCase(locale);
  const nn = String(n).padStart(2, '0');
  return (
    <span className="levellabel">
      <span className="levellabel__mask">
        <span key={n} className="levellabel__in levellabel__in--swap">
          <span className="levellabel__full">{fmt(t.levelLabel.full, { level: t.ui.level, nn, name })}</span>
          <span className="levellabel__short" aria-hidden="true">{fmt(t.levelLabel.short, { nn })}</span>
        </span>
      </span>
    </span>
  );
}
