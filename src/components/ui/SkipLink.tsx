/** First focusable element on every page; visible on focus only. */
export function SkipLink() {
  return (
    <a
      className="skip-link"
      href="#main"
      onClick={(e) => {
        const el = document.getElementById('main');
        if (!el) return;
        e.preventDefault();
        el.scrollIntoView({ block: 'start' });
        el.focus({ preventScroll: true });
      }}
    >
      Skip to content
    </a>
  );
}
