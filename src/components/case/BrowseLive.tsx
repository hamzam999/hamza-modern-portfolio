import { useRef } from 'react';
import manifest from '@/content/media-manifest.json';
import { isFramable } from '@/content/preview';
import type { Catalogue } from '@/content/i18n/en';
import { fmt } from '@/i18n/locales';
import { useT } from '@/i18n/react';
import type { MediaManifest, Project } from '@/types/content';
import { DEVICE, DeviceFrame, type DeviceKind } from '@/components/device/DeviceFrame';
import { useLiveFrames } from '@/components/device/useLiveFrames';

const media = manifest as unknown as MediaManifest;
const KINDS: DeviceKind[] = ['desktop', 'tablet', 'phone'];

function noCapture(l: Project['link'], c: Catalogue['cards']): string {
  if (l.kind === 'offline') return c.noCaptureOffline;
  if (l.kind === 'repo') return c.noCaptureRepo;
  return c.noCapturePrivate;
}

/** "Browse it live": the real site in a desktop, a tablet and a phone frame; static captures where it cannot be embedded. */
export function BrowseLive({ project }: { project: Pick<Project, 'slug' | 'title' | 'link' | 'preview'> }) {
  const t = useT();
  const k = t.case;
  const ref = useRef<HTMLDivElement>(null);
  useLiveFrames(ref);
  const frameUrl = project.preview && isFramable(project.slug) ? project.preview.url : null;
  const openUrl = project.link.kind === 'live' ? project.link.url : null;
  const full = media[project.slug]?.full;
  const intro = frameUrl ? k.liveIntroFrame : openUrl ? k.liveIntroBlocked : k.liveIntroNone;
  const note = frameUrl ? undefined : openUrl ? k.blocksEmbedding : noCapture(project.link, t.cards);

  return (
    <section className="case-sec case-sec--live grid grid--cap" aria-labelledby="live-h">
      <h2 id="live-h" className="t-m case-sec__h">{k.liveH}</h2>
      <div className="case-sec__body c5"><p className="t-s muted">{intro}</p></div>
      <div className="live__row" ref={ref}>
        {KINDS.map((kind) => {
          const cap = kind === 'desktop' ? full?.desktop : full?.mobile;
          const d = DEVICE[kind];
          return (
            <DeviceFrame
              key={kind}
              kind={kind}
              liveUrl={frameUrl}
              openUrl={kind === 'desktop' ? openUrl : null}
              title={fmt(k.liveTitle, { title: project.title, w: d.w })}
              caption={fmt(k.liveCaption, { name: t.device[kind], w: d.w })}
              note={cap ? note : undefined}
              expand
            >
              {cap ? (
                <img
                  className="dev__shot"
                  src={`/projects/${project.slug}/${cap.file}`}
                  width={cap.width}
                  height={cap.height}
                  loading="lazy"
                  decoding="async"
                  alt={fmt(kind === 'desktop' ? k.shotDesktop : k.shotMobile, { title: project.title })}
                />
              ) : (
                <p className="dev__empty t-s">{note}</p>
              )}
            </DeviceFrame>
          );
        })}
      </div>
    </section>
  );
}
