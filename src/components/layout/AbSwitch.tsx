import { useLocation } from 'react-router-dom';
import { useT } from '@/i18n/react';
import { abSwitchHref } from '@/lib/abSwitch';

/**
 * Pill link to the other variant (A, the classic site). A plain link: a full page load, no client router, so the A/B router
 * can set the cookie and rewrite. The hash is added on click (it is not known on the server). `data-ab` lets the lazy
 * ab chunk send `ab_switch` after consent. Rendered only when `AB_SWITCH` is on (see Header and Footer).
 */
export function AbSwitch({ className }: { className: string }) {
  const { pathname, search } = useLocation();
  const t = useT();
  const sync = (e: { currentTarget: HTMLAnchorElement }) => {
    e.currentTarget.hash = location.hash;
  };
  return (
    <a className={className} href={abSwitchHref(pathname, search)} data-no-transition data-ab="ab_switch" rel="nofollow" onClick={sync} onAuxClick={sync}>
      {t.ui.abSwitch}
    </a>
  );
}
