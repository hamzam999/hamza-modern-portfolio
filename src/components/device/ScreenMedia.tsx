import manifest from '@/content/media-manifest.json';
import type { MediaManifest } from '@/types/content';
import type { DeviceKind } from './specs';

const media = manifest as unknown as MediaManifest;

/**
 * What a device shows before (or instead of) the live site: the capture that matches the device (desktop layout in the browser,
 * phone layout in the phone and the tablet), or the typographic note for private, offline and capture-less work.
 */
export function ScreenMedia({ slug, kind, alt, note }: { slug: string; kind: DeviceKind; alt: string; note?: string }) {
  const full = media[slug]?.full;
  const cap = kind === 'desktop' ? full?.desktop : full?.mobile;
  if (!cap) return <p className="dev__empty t-s">{note}</p>;
  return (
    <img
      className={kind === 'desktop' ? 'dev__shot' : 'dev__shot dev__shot--scroll'}
      src={`/projects/${slug}/${cap.file}`}
      width={cap.width}
      height={cap.height}
      loading="lazy"
      decoding="async"
      alt={alt}
    />
  );
}
