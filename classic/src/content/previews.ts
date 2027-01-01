// Screen recordings per project (media-manifest.json `preview`, written by scripts/record-previews.mjs).
import manifest from './media-manifest.json';
import type { MediaManifest, PreviewTake } from '../types/content';
import type { DeviceKind } from '../components/device/specs';
import { withBase } from '../i18n/locales';

const media = manifest as unknown as MediaManifest;

export interface Recording {
  webm: string;
  mp4: string;
  posterAvif: string;
  posterWebp: string;
  width: number;
  height: number;
}

const url = (slug: string, f: string) => withBase(`/projects/${slug}/${f}`);
const toRecording = (slug: string, t: PreviewTake): Recording => ({
  webm: url(slug, t.webm.file),
  mp4: url(slug, t.mp4.file),
  posterAvif: url(slug, t.poster.avif),
  posterWebp: url(slug, t.poster.webp),
  width: t.width,
  height: t.height,
});

/** The recording a device shows: the desktop take in the browser, the mobile take in the phone and (scaled) the tablet. Null when the project has none. */
export function recordingFor(slug: string, kind: DeviceKind): Recording | null {
  const t = media[slug]?.preview?.[kind === 'desktop' ? 'desktop' : 'mobile'];
  return t ? toRecording(slug, t) : null;
}
