import { LEVELS } from '@/content/levels';
import { FEATURED, PROJECTS } from '@/content/projects';
import { fmt } from '@/i18n/locales';
import { Link } from '@/i18n/router';
import { useT } from '@/i18n/react';
import { ArchiveIndex } from '@/components/projects/ArchiveIndex';
import { EarlierWork } from '@/components/projects/EarlierWork';
import { ShelfBox } from '@/components/shelf/ShelfBox';
import { LevelShell } from '@/components/ui/LevelShell';

const level = LEVELS[3];

/** Level 4, Archive (plan 5.4). The static tape grid is the SSR and no-JS view; ShelfBox mounts the shelf into the same box. */
export function L4Archive() {
  const a = useT().archive;
  return (
    <LevelShell level={level} urduPosition="right" className="l4">
      <p className="l4__intro">{fmt(a.intro, { f: FEATURED.length, n: PROJECTS.length })}</p>
      <ShelfBox />
      <h3 className="l4__h3">{a.full}</h3>
      <ArchiveIndex variant="compact" />
      <p className="l4__more">
        <Link to="/projects" className="btn btn--secondary">
          {a.open}
        </Link>
      </p>
      <EarlierWork variant="details" />
    </LevelShell>
  );
}
