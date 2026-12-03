import type { Project } from '@/types/content';
import { formatRange, linkLabel } from '@/content/format';
import { useT } from '@/i18n/react';

type Meta = Pick<Project, 'role' | 'year' | 'stack' | 'link' | 'roleLine'>;

export function CaseMeta({ project }: { project: Meta }) {
  const t = useT();
  const k = t.case;
  const { link } = project;
  return (
    <dl className="case-meta t-s">
      <div><dt className="muted">{k.metaRole}</dt><dd>{project.roleLine}</dd></div>
      {project.year && <div><dt className="muted">{k.metaYear}</dt><dd className="num">{formatRange(project.year, t.ui.number.to)}</dd></div>}
      <div><dt className="muted">{k.metaStack}</dt><dd><bdi>{project.stack.join(', ')}</bdi></dd></div>
      <div>
        <dt className="muted">{k.metaLink}</dt>
        <dd>
          {link.kind === 'live' || link.kind === 'repo' ? (
            <a className="link" href={link.url} rel="noopener">{linkLabel(link, t.cards.link)}{link.kind === 'live' ? k.visit : ''}</a>
          ) : (
            linkLabel(link, t.cards.link)
          )}
          {link.kind === 'live' && link.note ? <span className="muted"> {link.note}</span> : null}
        </dd>
      </div>
    </dl>
  );
}
