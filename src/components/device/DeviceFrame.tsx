import type { CSSProperties, ReactNode } from 'react';
import { fmt } from '@/i18n/locales';
import { useT } from '@/i18n/react';

export type DeviceKind = 'desktop' | 'tablet' | 'phone';

/** Layout size of each device in CSS px. The live site is laid out at this size and scaled down with CSS. */
export const DEVICE: Record<DeviceKind, { w: number; h: number; name: string }> = {
  desktop: { w: 1440, h: 900, name: 'Desktop' },
  tablet: { w: 820, h: 1180, name: 'Tablet' },
  phone: { w: 390, h: 844, name: 'Phone' },
};

interface Props {
  kind: DeviceKind;
  /** Framable live URL: the enhancer mounts an iframe on top of the children. Omit for a static capture. */
  liveUrl?: string | null;
  /** Accessible title of the iframe. */
  title: string;
  /** Public site, for the "Open live site" link. */
  openUrl?: string | null;
  /** Visible caption lines under the frame. */
  caption?: string;
  note?: string;
  /** Detail pages: adds the Expand button. */
  expand?: boolean;
  className?: string;
  children: ReactNode;
}

const host = (u: string) => new URL(u).host.replace(/^www\./, '');

/**
 * A device (desktop, tablet or phone) around a screen. Server-rendered with its poster or static capture, so it works
 * without script; src/components/device/attach.ts adds the live iframe, scaling and buttons after load and idle.
 */
export function DeviceFrame({ kind, liveUrl, title, openUrl, caption, note, expand, className, children }: Props) {
  const d = DEVICE[kind];
  const dv = useT().device;
  const shown = liveUrl ?? openUrl;
  return (
    <figure
      className={['dev', `dev--${kind}`, className].filter(Boolean).join(' ')}
      data-dev={kind}
      data-live={liveUrl ?? undefined}
      data-expand={expand ? '' : undefined}
      data-title={title}
      data-w={d.w}
      data-h={d.h}
    >
      <div className="dev__chrome">
        <span className="dev__dots" aria-hidden="true"><i /><i /><i /></span>
        {kind === 'desktop' && shown && <span className="dev__url" aria-hidden="true">{host(shown)}</span>}
        {kind === 'desktop' && <span className="dev__tools" />}
      </div>
      <div className="dev__screen" style={{ aspectRatio: `${d.w} / ${d.h}` } as CSSProperties}>{children}</div>
      {kind !== 'desktop' && <div className="dev__tools dev__tools--chin" />}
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
