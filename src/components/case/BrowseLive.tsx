import { useRef } from 'react';
import manifest from '@/content/media-manifest.json';
import { isFramable } from '@/content/preview';
import type { MediaManifest, Project } from '@/types/content';
import { DEVICE, DeviceFrame, type DeviceKind } from '@/components/device/DeviceFrame';
import { useLiveFrames } from '@/components/device/useLiveFrames';

const media = manifest as unknown as MediaManifest;
const KINDS: DeviceKind[] = ['desktop', 'tablet', 'phone'];

function noCapture(l: Project['link']): string {
  if (l.kind === 'offline') return 'Shut down, no public capture';
  if (l.kind === 'repo') return 'No public capture';
  return 'Private work, no public capture';
}

/** "Browse it live": the real site in a desktop, a tablet and a phone frame; static captures where it cannot be embedded. */
export function BrowseLive({ project }: { project: Pick<Project, 'slug' | 'title' | 'link' | 'preview'> }) {
  const ref = useRef<HTMLDivElement>(null);
  useLiveFrames(ref);
  const frameUrl = project.preview && isFramable(project.slug) ? project.preview.url : null;
  const openUrl = project.link.kind === 'live' ? project.link.url : null;
  const full = media[project.slug]?.full;
  const intro = frameUrl
    ? 'The real site at three screen sizes. Scroll and click inside a frame, or use Expand to see one larger.'
    : openUrl
      ? 'This site blocks embedding, so these are captures at three screen sizes. Open the live site to browse it.'
      : 'There is no public site to show. These frames hold the place of the three screen sizes.';
  const note = frameUrl ? undefined : openUrl ? 'This site blocks embedding' : noCapture(project.link);

  return (
    <section className="case-sec case-sec--live grid grid--cap" aria-labelledby="live-h">
      <h2 id="live-h" className="t-m case-sec__h">Browse it live</h2>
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
              title={`${project.title}, live site at ${d.w} pixels wide`}
              caption={`${d.name}, ${d.w} px`}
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
                  alt={`${project.title}, ${kind === 'desktop' ? 'desktop' : 'mobile layout'} capture`}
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
