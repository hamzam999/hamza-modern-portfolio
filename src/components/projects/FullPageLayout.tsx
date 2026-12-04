import '@/content/i18n/en.register';
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { mediaOf } from '@/components/shelf/media';
import { ModalDialog } from '@/components/hud/ModalDialog';
import { IconClose } from '@/components/icons/Icons';
import type { FullPageImage, Project } from '@/types/content';
import { fmt } from '@/i18n/locales';
import { useLocale, useT } from '@/i18n/react';

type Device = 'desktop' | 'mobile';
const DEVICES: readonly Device[] = ['desktop', 'mobile'];

const host = (url: string) => {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
};

/** Remembers the last device the visitor chose for the rest of the visit (in memory only). Null until they choose. */
let lastTab: Device | null = null;

/** True when the project is live and has at least one full-page capture (so the viewer replaces the hero image). */
export function hasFullPage(p: Project): boolean {
  const full = mediaOf(p.slug)?.full;
  return p.link.kind === 'live' && !!full && DEVICES.some((d) => full[d]);
}

interface Props {
  project: Project;
  /** Heading level used by the surrounding page (the visually hidden title is one below the project title). */
  headingLevel: 1 | 2;
  /** Viewport width below which the layout is stacked; there the default tab is Mobile, otherwise Desktop. */
  stackBelow?: number;
}

/**
 * "Full-page layout" viewer (Round 4): sits where the hero image was. The whole homepage of a live site, desktop in a
 * browser frame or mobile in a phone frame, switched by Desktop | Mobile tabs once hydrated (before that, and without
 * JS, both frames stack). Each frame scrolls the tall image inside it (CSS only). Only the visible tab's image loads
 * eagerly; the other loads on first toggle. The home page never mounts it. Renders nothing without captures.
 */
export function FullPageLayout({ project: p, headingLevel, stackBelow = 1024 }: Props) {
  const t = useT();
  const locale = useLocale();
  const k = t.fullpage;
  const LABEL: Record<Device, string> = { desktop: k.desktop, mobile: k.mobile };
  const full = mediaOf(p.slug)?.full;
  const uid = useId();
  const [tab, setTabState] = useState<Device | null>(lastTab);
  const [stacked, setStacked] = useState(false);
  const setTab = (d: Device) => {
    lastTab = d;
    setTabState(d);
  };
  const [js, setJs] = useState(false);
  const [lb, setLb] = useState<Device | null>(null);
  const [lbShown, setLbShown] = useState<Device | null>(null);
  const tabRefs = useRef<Record<Device, HTMLButtonElement | null>>({ desktop: null, mobile: null });
  // Before hydration (and without JS) both frames stack. After it: the visitor's last choice, else Mobile on stacked layouts.
  useLayoutEffect(() => {
    setJs(true);
    const mq = window.matchMedia(`(max-width: ${stackBelow - 1}px)`);
    const on = () => setStacked(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [stackBelow]);

  const devices = DEVICES.filter((d) => full?.[d]);
  if (!full || devices.length === 0 || p.link.kind !== 'live') return null;
  const Heading = headingLevel === 1 ? 'h2' : 'h3';
  const hostname = host(p.link.url);
  const preferred: Device = tab ?? (stacked ? 'mobile' : 'desktop');
  const activeTab = devices.includes(preferred) ? preferred : devices[0]!;

  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = devices.indexOf(activeTab);
    let next = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % devices.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + devices.length) % devices.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = devices.length - 1;
    if (next < 0) return;
    e.preventDefault();
    const d = devices[next]!;
    setTab(d);
    tabRefs.current[d]?.focus();
  };

  const src = (img: FullPageImage) => `/projects/${p.slug}/${img.file}`;
  const alt = (d: Device) => fmt(k.altFull, { device: LABEL[d].toLocaleLowerCase(locale), title: p.title });
  const openFull = (d: Device) => {
    setLbShown(d);
    setLb(d);
  };
  const shown = lbShown ? full[lbShown] : undefined;

  return (
    <section className={`fpl${js ? ' fpl--js' : ''}`} aria-labelledby={`${uid}-h`}>
      <Heading id={`${uid}-h`} className="sr-only">{k.heading}</Heading>
      <p className="sr-only">{k.desc}</p>
      {devices.length > 1 && (
        <div className="fpl__tabs" role="tablist" aria-label={k.device}>
          {devices.map((d) => (
            <button
              key={d}
              type="button"
              role="tab"
              id={`${uid}-t-${d}`}
              aria-selected={activeTab === d}
              aria-controls={`${uid}-p-${d}`}
              tabIndex={activeTab === d ? 0 : -1}
              ref={(el) => {
                tabRefs.current[d] = el;
              }}
              onClick={() => setTab(d)}
              onKeyDown={onKey}
            >
              {LABEL[d]}
            </button>
          ))}
        </div>
      )}
      <div className="fpl__frames">
        {devices.map((d) => {
          const img = full[d]!;
          return (
            <div
              key={d}
              className={`fpl__panel fpl__panel--${d}`}
              role="tabpanel"
              id={`${uid}-p-${d}`}
              aria-labelledby={`${uid}-t-${d}`}
              data-active={activeTab === d}
            >
              <div className={`fpl__frame fpl__frame--${d}`}>
                <div className="fpl__bar">
                  <span className="fpl__dots" aria-hidden="true"><i /><i /><i /></span>
                  <span className="fpl__host">{hostname}</span>
                  <button type="button" className="fpl__open" onClick={() => openFull(d)} aria-haspopup="dialog">
                    <span className="fpl__open-pre">{k.open}</span>{k.fullSize}<span className="sr-only"> ({LABEL[d].toLocaleLowerCase(locale)})</span>
                  </button>
                </div>
                <div className="fpl__scroll" tabIndex={0} role="region" aria-label={fmt(k.scrollable, { device: LABEL[d] })}>
                  <img src={src(img)} width={img.width} height={img.height} alt={alt(d)} loading={js && activeTab === d ? 'eager' : 'lazy'} decoding="async" />
                  {img.cropped && <p className="fpl__more">{k.continues}</p>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <ModalDialog open={lb !== null} onClose={() => setLb(null)} labelledBy={`${uid}-lbt`} className="fpl-lb">
        <div className="fpl-lb__inner">
          <div className="fpl-lb__head">
            <h2 id={`${uid}-lbt`} className="fpl-lb__title">
              {fmt(k.lbTitle, { title: p.title, device: lbShown ? LABEL[lbShown] : '' })}
            </h2>
            <a className="fpl-lb__link" href={p.link.url} rel="noopener noreferrer" target="_blank">
              {fmt(k.visitHost, { host: hostname })}<span className="sr-only">{t.project.newTab}</span>
            </a>
            <button type="button" className="iconbtn" onClick={() => setLb(null)} aria-label={k.closeLb}>
              <IconClose />
            </button>
          </div>
          <div className="fpl-lb__scroll" tabIndex={0} role="region" aria-label={k.lbScroll}>
            {shown && lbShown && (
              <img className={`fpl-lb__img fpl-lb__img--${lbShown}`} src={src(shown)} width={shown.width} height={shown.height} alt={alt(lbShown)} decoding="async" />
            )}
            {shown?.cropped && <p className="fpl__more">{k.continues}</p>}
          </div>
        </div>
      </ModalDialog>
    </section>
  );
}
