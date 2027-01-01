import { Link } from '@/i18n/router';
import { useFeatured } from '@/i18n/localize';
import { useT } from '@/i18n/react';
import { URDU } from '@/content/urdu';
import { PageShell } from '@/components/ui/LevelShell';

export default function NotFound() {
  const t = useT();
  const FEATURED = useFeatured();
  return (
    <PageShell eyebrow={t.notFound.eyebrow} heading={t.notFound.title} urdu={URDU.notFound}>
      <p className="level__body">{t.notFound.body}</p>
      <ul className="notfound__links">
        <li><Link to="/">{t.notFound.home}</Link></li>
        <li><Link to="/projects">{t.ui.allProjects}</Link></li>
        <li><Link to="/arcade">{t.ui.arcade}</Link></li>
        {FEATURED.slice(0, 5).map((p) => (
          <li key={p.slug}>
            <Link to={`/projects/${p.slug}`}>{p.title}</Link>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}
