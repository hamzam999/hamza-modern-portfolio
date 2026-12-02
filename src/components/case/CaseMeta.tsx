import type { Project } from '@/types/content';
import { formatRange, linkLabel } from '@/content/format';

type Meta = Pick<Project, 'role' | 'year' | 'stack' | 'link' | 'roleLine'>;

export function CaseMeta({ project }: { project: Meta }) {
  const { link } = project;
  return (
    <dl className="case-meta t-s">
      <div><dt className="muted">Role</dt><dd>{project.roleLine}</dd></div>
      {project.year && <div><dt className="muted">Year</dt><dd className="num">{formatRange(project.year)}</dd></div>}
      <div><dt className="muted">Stack</dt><dd>{project.stack.join(', ')}</dd></div>
      <div>
        <dt className="muted">Link</dt>
        <dd>
          {link.kind === 'live' || link.kind === 'repo' ? (
            <a className="link" href={link.url} rel="noopener">{linkLabel(link)}{link.kind === 'live' ? ': visit the live site' : ''}</a>
          ) : (
            linkLabel(link)
          )}
          {link.kind === 'live' && link.note ? <span className="muted"> {link.note}</span> : null}
        </dd>
      </div>
    </dl>
  );
}
