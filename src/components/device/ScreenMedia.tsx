import { recordingFor } from '@/content/previews';
import { fmt } from '@/i18n/locales';
import type { DeviceKind } from './specs';

/** The `video` prop of a DeviceFrame for this project and device, or null when there is no recording. `dv` is the catalogue's `device` block. */
export function videoFor(slug: string, kind: DeviceKind, title: string, dv: { videoLabel: string } & Record<DeviceKind, string>) {
  const rec = recordingFor(slug, kind);
  return rec ? { webm: rec.webm, mp4: rec.mp4, label: fmt(dv.videoLabel, { title, device: dv[kind] }) } : null;
}

/**
 * What a device shows before (or instead of) the recording and the live site: the recording's poster frame (lazy, so it works without
 * script, under reduced motion and with Save-Data), or the typographic note for private, offline and failed-capture work.
 * The enhancer (attach.ts) lays the <video> over this image when the screen is in view.
 */
export function ScreenMedia({ slug, kind, alt, note }: { slug: string; kind: DeviceKind; alt: string; note?: string }) {
  const rec = recordingFor(slug, kind);
  if (!rec) return <p className="dev__empty t-s">{note}</p>;
  return (
    <picture>
      <source type="image/avif" srcSet={rec.posterAvif} />
      <img className="dev__poster" src={rec.posterWebp} width={rec.width} height={rec.height} loading="lazy" decoding="async" alt={alt} />
    </picture>
  );
}
