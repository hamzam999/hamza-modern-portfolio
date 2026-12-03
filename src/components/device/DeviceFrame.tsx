import type { CSSProperties, ReactNode } from 'react';
import { fmt } from '@/i18n/locales';
import { useT } from '@/i18n/react';
import { DEVICE, GEOMETRY, type DeviceKind } from './specs';

export type { DeviceKind };
export { DEVICE };

interface Props {
  kind: DeviceKind;
  /** Framable live URL: the enhancer mounts an iframe on top of the children. Omit for a static capture. */
  liveUrl?: string | null;
  /** Accessible title of the iframe. */
  title: string;
  /** Public site, for the "Open live site" link and the address bar. */
  openUrl?: string | null;
  /** Page title shown on the browser tab (desktop). */
  tabTitle?: string;
  /** Visible caption lines under the frame. */
  caption?: string;
  note?: string;
  /** Detail pages: adds the Expand button. */
  expand?: boolean;
  className?: string;
  children: ReactNode;
}

const host = (u: string) => new URL(u).host.replace(/^www\./, '');
const address = (u: string) => {
  const x = new URL(u);
  return x.host.replace(/^www\./, '') + (x.pathname === '/' ? '' : x.pathname.replace(/\/$/, ''));
};

const Svg = ({ d, w = 24 }: { d: string; w?: number }) => (
  <svg viewBox="0 0 24 24" width={w} height={w} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

/** Browser window chrome: traffic lights, a tab with favicon and title, back/forward/reload, an address bar with lock and URL. */
function Chrome({ tabTitle, url }: { tabTitle?: string; url?: string | null }) {
  return (
    <div className="dev__chrome" aria-hidden="true">
      <div className="dev__tabs">
        <span className="dev__lights"><i /><i /><i /></span>
        <span className="dev__tab">
          <svg className="dev__fav" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></svg>
          <b>{tabTitle}</b>
          <Svg d="M7 7l10 10M17 7L7 17" w={18} />
        </span>
        <span className="dev__plus"><Svg d="M12 5v14M5 12h14" w={20} /></span>
      </div>
      <div className="dev__bar">
        <Svg d="M15 5l-7 7 7 7" />
        <Svg d="M9 5l7 7-7 7" />
        <Svg d="M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5" />
        <span className="dev__addr">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
          {url && <span className="dev__url">{address(url)}</span>}
        </span>
        <span className="dev__tdots"><i /><i /><i /></span>
      </div>
    </div>
  );
}

/** Status bar, dynamic island and home indicator of the phone. Purely decorative and drawn over the screen. */
function PhoneOverlay() {
  return (
    <>
      <div className="dev__sb" aria-hidden="true">
        <span className="dev__time">9:41</span>
        <span className="dev__sbr">
          <span className="dev__sig"><i /><i /><i /><i /></span>
          <svg viewBox="0 0 20 14" width="20" height="14" fill="currentColor" aria-hidden="true"><path d="M10 12.2l2.3-2.5a3.3 3.3 0 0 0-4.6 0zM3.9 6a8.6 8.6 0 0 1 12.2 0l1.4-1.5a10.7 10.7 0 0 0-15 0zM6.8 8.9a4.5 4.5 0 0 1 6.4 0l1.4-1.5a6.6 6.6 0 0 0-9.2 0z" /></svg>
          <span className="dev__bat"><i /></span>
        </span>
      </div>
      <div className="dev__isl" aria-hidden="true"><i /></div>
      <div className="dev__home" aria-hidden="true" />
    </>
  );
}

/**
 * A device (desktop, tablet or phone) around a screen, drawn in CSS at its native size and scaled with the container width
 * (every length is `--u` times a number, `--u` being one native pixel at the current scale), so the box is known before anything loads.
 * Server-rendered with its poster, so it works without script; src/components/device/attach.ts adds the live iframe and buttons after load and idle.
 */
export function DeviceFrame({ kind, liveUrl, title, openUrl, tabTitle, caption, note, expand, className, children }: Props) {
  const d = DEVICE[kind];
  const g = GEOMETRY[kind];
  const dv = useT().device;
  const shown = liveUrl ?? openUrl;
  const vars = { '--W': g.w, '--H': g.h, '--vw': g.vw, '--vh': g.vh, '--ox': g.x, '--oy': g.y, '--sd': g.side, '--mt': g.metal, '--bz': g.bezel, '--rd': g.radius, '--dw': d.w, '--dh': d.h } as CSSProperties;
  return (
    <figure
      className={['dev', `dev--${kind}`, className].filter(Boolean).join(' ')}
      style={vars}
      data-dev={kind}
      data-live={liveUrl ?? undefined}
      data-expand={expand ? '' : undefined}
      data-title={title}
      data-w={d.w}
      data-h={d.h}
    >
      <div className="dev__body">
        <div className="dev__shell" aria-hidden="true">
          <div className="dev__glass" />
          {kind === 'tablet' && <i className="dev__cam" />}
        </div>
        {kind !== 'desktop' && (
          <span className="dev__btns" aria-hidden="true"><i /><i /><i /><i /></span>
        )}
        {kind === 'desktop' && <Chrome tabTitle={tabTitle} url={shown} />}
        <div className="dev__screen">
          {children}
          {kind === 'phone' && <PhoneOverlay />}
        </div>
      </div>
      <div className="dev__tools" />
      {(caption || note || openUrl) && (
        <figcaption className="dev__cap t-xs">
          {caption && <span className="dev__name">{caption}</span>}
          {note && <span className="dev__note">{note}</span>}
          {openUrl && (
            <a className="dev__open" href={openUrl} target="_blank" rel="noopener noreferrer">
              {dv.open}<span className="sr-only">{fmt(dv.openNote, { host: host(openUrl) })}</span>
            </a>
          )}
        </figcaption>
      )}
    </figure>
  );
}
