import { URDU } from '@/content/urdu';
import { FEATURED, PROJECTS } from '@/content/projects';
import { fmt } from '@/i18n/locales';
import { useT } from '@/i18n/react';
import { ArchiveIndex } from '@/components/projects/ArchiveIndex';
import { EarlierWork } from '@/components/projects/EarlierWork';
import { PageShell } from '@/components/ui/LevelShell';

export default function ProjectsIndex() {
  const a = useT().archive;
  return (
    <PageShell eyebrow={a.pageEyebrow} heading={a.pageTitle} urdu={URDU.archive}>
      <p className="level__body">{fmt(a.pageBody, { n: PROJECTS.length, f: FEATURED.length })}</p>
      <div className="projects-index">
        <ArchiveIndex variant="full" />
        <EarlierWork variant="open" />
      </div>
    </PageShell>
  );
}
