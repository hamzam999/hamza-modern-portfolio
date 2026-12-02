import { Link } from 'react-router-dom';
import { PROJECT_COUNT } from '@/content/cards';
import { ALL_PROJECTS_LINK } from '@/content/site';

/** Link row under the trace (DESIGN 8.3). Count comes from the data, never typed. */
export function AllProjectsLink() {
  return (
    <section className="all-projects" aria-label="All projects">
      <div className="grid grid--cap">
        <p className="all-projects__link t-l c1">
          <Link className="link" to={ALL_PROJECTS_LINK.href}>{ALL_PROJECTS_LINK.label(PROJECT_COUNT)}</Link>
        </p>
      </div>
    </section>
  );
}
