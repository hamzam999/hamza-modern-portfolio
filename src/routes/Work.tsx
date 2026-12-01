import { Link } from 'react-router-dom';
import { PROJECTS } from '@/content/projects';

/** WP1 stub. WP6 replaces this with the Work index. */
export default function Work() {
  return (
    <main id="main" tabIndex={-1}>
      <h1>Work</h1>
      <p>All {PROJECTS.length} projects.</p>
      <ul>
        {PROJECTS.map((p) => (
          <li key={p.slug}>
            <Link to={`/projects/${p.slug}`}>{p.title}</Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
