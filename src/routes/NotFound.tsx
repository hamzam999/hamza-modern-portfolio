import { Link } from 'react-router-dom';

/** WP1 stub. WP7 replaces this with the dropped-frame page. */
export default function NotFound() {
  return (
    <main id="main" tabIndex={-1}>
      <h1>Nothing rendered here</h1>
      <p>
        This page does not exist. <Link to="/">Back to the home page</Link>.
      </p>
    </main>
  );
}
