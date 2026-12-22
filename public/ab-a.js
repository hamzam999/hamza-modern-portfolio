/*
 * A/B measurement for VARIANT A (this classic site). Loaded by the inline loader in index.html only when the build has
 * VITE_AB_SWITCH=1 (the deployment behind the A/B router); standalone builds never request it.
 * Source: hamza-portoflio-v2 ab-router/a-snippet/ab-a.js. Event spec: hamza-portoflio-v2 docs/AB_TESTING.md.
 *
 * It implements the same events, parameters and dataLayer conventions as variant B (src/lib/ab.ts in the v2 repo):
 *   ab_assignment (once per session), cta_start_project, cta_hire_me, email_copy, email_click, linkedin_click, project_open,
 *   scroll_75, time_60s. Every event carries ab_variant:'a' and page_locale; project_open adds project_slug.
 * Consent: nothing is pushed unless localStorage 'consent:v1' === 'granted' (the key src/lib/analytics.ts writes). A "reject" or no
 * choice means nothing is pushed and nothing is queued. No PII: no email, no link text, no URLs.
 * It pushes to window.dataLayer; the GTM container (same GA4 tags and same measurement ID as variant B) forwards the events.
 * GTM loading and Clarity are untouched. Clarity tag: calls window.clarity('set','ab_variant','a') if Clarity is loaded.
 * Buttons without an obvious href carry data-ab="<event>" in the markup (TopBar and hero "Hire me", contact "Copy email").
 */
(function () {
  'use strict';
  var VARIANT = 'a';
  var CONSENT_KEY = 'consent:v1';

  /** Selectors for the clicks that have no obvious href. Adjust after reading master's markup, or add data-ab="<event>" there. */
  var CONFIG = {
    copyButton: '[data-ab="email_copy"], .copy-email, button[aria-label*="copy" i]',
    startProject: '[data-ab="cta_start_project"]',
    hireMe: '[data-ab="cta_hire_me"]',
  };

  function allowed() {
    try { return window.localStorage.getItem(CONSENT_KEY) === 'granted'; } catch (e) { return false; }
  }
  function locale() {
    var m = /^\/(ar|de|es|fr)(?=\/|$)/.exec(location.pathname);
    return m ? m[1] : 'en';
  }
  function once(key) {
    try {
      if (sessionStorage.getItem('ab:' + key) === '1') return false;
      sessionStorage.setItem('ab:' + key, '1');
    } catch (e) {
      if (once.mem[key]) return false;
      once.mem[key] = true;
    }
    return true;
  }
  once.mem = {};

  function push(name, extra) {
    if (!allowed()) return false;
    var e = { event: name, ab_variant: VARIANT, page_locale: locale() };
    if (extra) for (var k in extra) e[k] = extra[k];
    (window.dataLayer = window.dataLayer || []).push(e);
    return true;
  }
  function pushOnce(name, extra) {
    if (!allowed() || !once(name)) return;
    push(name, extra);
  }

  function source() {
    if (/[?&]variant=[ab](&|$)/i.test(location.search)) return 'override';
    var m = /(?:^|;\s*)ab_variant=([ab])(?:;|$)/.exec(document.cookie);
    return m ? (m[1] === VARIANT ? 'router' : 'mismatch') : 'direct';
  }

  function classify(el) {
    var explicit = el.getAttribute('data-ab');
    if (explicit && /^(cta_start_project|cta_hire_me|email_copy|email_click|linkedin_click|project_open)$/.test(explicit)) return { name: explicit };
    if (el.matches(CONFIG.copyButton)) return { name: 'email_copy' };
    if (el.matches(CONFIG.startProject)) return { name: 'cta_start_project' };
    if (el.matches(CONFIG.hireMe)) return { name: 'cta_hire_me' };
    var href = el.getAttribute('href');
    if (!href) return null;
    if (/^mailto:/i.test(href)) return { name: 'email_click' };
    var u;
    try { u = new URL(href, location.href); } catch (e) { return null; }
    if (/(^|\.)linkedin\.com$/i.test(u.hostname)) return { name: 'linkedin_click' };
    if (u.origin === location.origin) {
      var m = /^(?:\/(?:ar|de|es|fr))?\/projects\/([a-z0-9][a-z0-9-]*)\/?$/i.exec(u.pathname);
      if (m) return { name: 'project_open', extra: { project_slug: m[1].toLowerCase() } };
    }
    return null;
  }

  function start() {
    if (!allowed()) return;
    pushOnce('ab_assignment', { ab_source: source() });

    document.addEventListener('click', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('a[href], button, [data-ab]') : null;
      if (!el) return;
      var c = classify(el);
      if (c) push(c.name, c.extra);
    }, true);

    var queued = false;
    function onScroll() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        var h = document.documentElement.scrollHeight;
        if (h > 0 && (window.scrollY + window.innerHeight) / h >= 0.75) {
          pushOnce('scroll_75');
          window.removeEventListener('scroll', onScroll);
        }
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });

    var seconds = 0;
    var timer = setInterval(function () {
      if (document.visibilityState !== 'visible') return;
      if (++seconds >= 60) { clearInterval(timer); pushOnce('time_60s'); }
    }, 1000);

    if (typeof window.clarity === 'function') window.clarity('set', 'ab_variant', VARIANT);
  }

  if (allowed()) start();
  // Consent given later on the same page: the banner writes localStorage and does not reload, so poll briefly for the choice.
  else {
    var tries = 0;
    var wait = setInterval(function () {
      if (allowed()) { clearInterval(wait); start(); }
      else if (++tries > 600) clearInterval(wait); // 10 minutes, then stop looking
    }, 1000);
  }
})();
