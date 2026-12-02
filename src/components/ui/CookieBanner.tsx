import { useEffect, useState } from 'react';
import { analyticsEnabled, denyConsent, grantConsent, initAnalytics, readConsent } from '@/lib/analytics';

/**
 * Cookie notice, production only. Accept and Reject carry equal weight. It renders after mount, so the prerendered
 * HTML and the first client render match. It is a plain region, not a modal: the page stays usable behind it.
 */
export function CookieBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!analyticsEnabled()) return;
    initAnalytics();
    setShow(readConsent() === null);
  }, []);

  if (!show) return null;
  const choose = (accept: boolean) => {
    if (accept) grantConsent();
    else denyConsent();
    setShow(false);
  };

  return (
    <section className="consent" aria-labelledby="consent-title" data-lenis-prevent>
      <h2 id="consent-title" className="consent__title t-s">
        Cookies and analytics
      </h2>
      <p className="consent__text t-xs">
        This site uses cookies for anonymous analytics, which help me understand how it is used and improve it. Nothing is set unless you accept.
      </p>
      <div className="consent__actions">
        <button type="button" className="consent__btn t-s" onClick={() => choose(false)}>
          Reject
        </button>
        <button type="button" className="consent__btn t-s" onClick={() => choose(true)}>
          Accept
        </button>
      </div>
    </section>
  );
}
