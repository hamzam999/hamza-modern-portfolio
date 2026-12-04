import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import '@/content/i18n/en.register.late';
import { useT } from '@/i18n/react';
import { analyticsEnabled, denyConsent, grantConsent, initAnalytics, readConsent } from '@/lib/analytics';

/**
 * Cookie notice, production only. Accept and Reject carry equal weight. It renders after mount, so the prerendered
 * HTML and the first client render match. It is a plain region, not a modal: the page stays usable behind it.
 */
export function CookieBanner() {
  const k = useT().late.consent;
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
    <section className="consent" aria-labelledby="consent-title">
      <h2 id="consent-title" className="consent__title">
        {k.title}
      </h2>
      <p className="consent__text">
        {k.text}
      </p>
      <div className="consent__actions">
        <Button variant="secondary" onClick={() => choose(false)}>
          {k.reject}
        </Button>
        <Button variant="secondary" onClick={() => choose(true)}>
          {k.accept}
        </Button>
      </div>
    </section>
  );
}
