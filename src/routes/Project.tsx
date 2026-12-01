import { Link, useParams } from 'react-router-dom';
import { PROJECTS } from '@/content/projects';
import NotFound from './NotFound';

/** WP1 stub. WP6 replaces this with the two-tier case page. */
export default function Project() {
  const { slug } = useParams();
  const project = PROJECTS.find((p) => p.slug === slug);
  if (!project) return <NotFound />;
  return (
    <main id="main" tabIndex={-1}>
      <h1>{project.title}</h1>
      <p>{project.synopsis}</p>
      <p>
        <Link to="/projects">Back to work</Link>
      </p>
    </main>
  );
}
