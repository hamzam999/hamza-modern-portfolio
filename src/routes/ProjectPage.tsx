import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Link } from '@/i18n/router';
import { useProjects } from '@/i18n/localize';
import { useT } from '@/i18n/react';
import { projectOpenId } from '@/game/rules';
import { useGame } from '@/game/store';
import { ProjectDetail } from '@/components/projects/ProjectDetail';
import { ProjectDevices } from '@/components/projects/ProjectDevices';
import NotFound from './NotFound';

/** Standalone project page (plan 4.4). Visiting it counts as opening the project (7.2). */
export default function ProjectPage() {
  const { slug } = useParams();
  const t = useT();
  const project = useProjects().find((p) => p.slug === slug);
  useEffect(() => {
    if (project) useGame.getState().grant(projectOpenId(project.slug));
  }, [project]);
  if (!project) return <NotFound />;
  return (
    <main id="main" tabIndex={-1} className="level level--page project-page">
      <div className="level__inner">
        <nav aria-label={t.ui.breadcrumb} className="crumbs">
          <Link to="/projects">{t.ui.allProjects}</Link>
          <span aria-hidden="true"> / </span>
          <span>{t.categories[project.category]}</span>
        </nav>
        <ProjectDetail project={project} headingLevel={1} />
        <ProjectDevices project={project} />
      </div>
    </main>
  );
}
