import manifest from '@/content/media-manifest.json';
import type { Catalogue } from '@/content/i18n/en';
import { fmt } from '@/i18n/locales';
import { useT } from '@/i18n/react';
import type { MediaManifest, Project } from '@/types/content';

const media = manifest as unknown as MediaManifest;

function emptyNote(p: Pick<Project, 'slug' | 'link'>, k: Catalogue['case']): string {
  const l = p.link;
  if (l.kind === 'offline') return k.emptyOffline;
  if (l.kind === 'private') return l.reason === 'private-repo' ? k.emptyPrivateRepo : k.emptyPrivateClient;
  return k.emptyRepo;
}

/** Full-page desktop and mobile captures from media-manifest.json; a plain note when the project has none. */
export function Captures({ project }: { project: Pick<Project, 'slug' | 'title' | 'link'> }) {
  const k = useT().case;
  const full = media[project.slug]?.full;
  if (!full || (!full.desktop && !full.mobile)) return <p className="t-s muted case-captures__none">{emptyNote(project, k)}</p>;
  const { desktop, mobile } = full;
  const img = (kind: 'desktop' | 'mobile', f: typeof desktop) => !f ? null : (
    <figure className={`case-captures__${kind}`}>
      <div className={kind === 'desktop' && f.height / f.width > 1.6 ? 'case-captures__win case-captures__win--skip' : 'case-captures__win'}><img
        src={`/projects/${project.slug}/${f.file}`}
        width={f.width}
        height={f.height}
        loading="lazy"
        decoding="async"
        alt={fmt(kind === 'desktop' ? k.captureAltDesktop : k.captureAltMobile, { title: project.title })}
      /></div>
      <figcaption className="t-xs muted case-captures__cap">{kind === 'desktop' ? k.captureDesktop : k.captureMobile}{f.cropped ? k.continues : ''}</figcaption>
    </figure>
  );
  return (
    <div className="case-captures">
      {img('desktop', desktop)}
      {img('mobile', mobile)}
    </div>
  );
}
