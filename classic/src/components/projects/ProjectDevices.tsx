import { useRef } from 'react';
import { recordingFor } from '@/content/previews';
import { isFramable } from '@/content/preview';
import { fmt } from '@/i18n/locales';
import { useT } from '@/i18n/react';
import type { Project } from '@/types/content';
import { DeviceFrame, type DeviceKind } from '@/components/device/DeviceFrame';
import { ScreenMedia, videoFor } from '@/components/device/ScreenMedia';
import { DEVICE } from '@/components/device/specs';
import { useLiveFrames } from '@/components/device/useLiveFrames';

const KINDS: DeviceKind[] = ['desktop', 'tablet', 'phone'];

/** Desktop, tablet and phone mockups of the real site: a recording plays on hover (desktop pointer) or with a Play button; "Try it live" where the site allows embedding. */
export function ProjectDevices({ project }: { project: Pick<Project, 'slug' | 'title' | 'link'> }) {
  const t = useT();
  const d = t.devices;
  const ref = useRef<HTMLDivElement>(null);
  useLiveFrames(ref);
  const openUrl = project.link.kind === 'live' ? project.link.url : null;
  const frameUrl = openUrl && isFramable(project.slug) ? openUrl : null;
  const note = frameUrl ? undefined : openUrl ? d.blocksEmbedding : project.link.kind === 'offline' ? d.noCaptureOffline : project.link.kind === 'repo' ? d.noCaptureRepo : d.noCapturePrivate;
  const intro = frameUrl ? d.introFrame : openUrl ? d.introBlocked : d.introNone;
  // Nothing to show for private, offline or repo-only work that has no recording.
  if (!KINDS.some((k) => recordingFor(project.slug, k))) return null;
  return (
    <section className="devs" aria-labelledby={`devs-${project.slug}`}>
      <h2 className="pd__h" id={`devs-${project.slug}`}>{d.h}</h2>
      <p className="devs__intro t-s">{intro}</p>
      <div className="live__row" ref={ref}>
        {KINDS.map((kind) => {
          const dim = DEVICE[kind];
          return (
            <DeviceFrame
              key={kind}
              kind={kind}
              liveUrl={frameUrl}
              openUrl={kind === 'desktop' ? openUrl : null}
              title={fmt(d.liveTitle, { title: project.title, w: dim.w })}
              caption={fmt(d.liveCaption, { name: t.device[kind], w: dim.w })}
              note={note && recordingFor(project.slug, kind) ? note : undefined}
              tabTitle={project.title}
              video={videoFor(project.slug, kind, project.title, t.device)}
              expand
            >
              <ScreenMedia slug={project.slug} kind={kind} alt={fmt(kind === 'desktop' ? d.shotDesktop : d.shotMobile, { title: project.title })} note={note} />
            </DeviceFrame>
          );
        })}
      </div>
    </section>
  );
}
