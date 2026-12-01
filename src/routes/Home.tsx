import { Link } from 'react-router-dom';

/** WP1 stub. WP4 replaces this with the home sections. */
export default function Home() {
  return (
    <main id="main" tabIndex={-1}>
      <h1>Mohammad Hamza, senior frontend engineer</h1>
      <p>
        Senior frontend engineer building React, Next.js, Shopify and WebGL interfaces. <Link to="/projects">See the work</Link>.
      </p>
    </main>
  );
}
