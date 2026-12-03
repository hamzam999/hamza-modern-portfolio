import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import manifest from './media-manifest.json';
import { PROJECT_CORE } from './projects.core';
import { recordingFor } from './previews';
import type { MediaManifest } from '../types/content';

const media = manifest as unknown as MediaManifest;
const PUBLIC = path.resolve(__dirname, '../../public');
const CAP = { desktop: 2.5 * 1024 * 1024, mobile: 2 * 1024 * 1024 };
const isPublic = (p: (typeof PROJECT_CORE)[number]) => p.link.kind === 'live' || Boolean((p as { preview?: { url: string } }).preview?.url);
/** Public sites whose recording failed (blank or error page): they keep the typographic fallback. Listed here on purpose, with the reason. */
const NO_RECORDING: Record<string, string> = {};

describe('screen recordings (npm run previews)', () => {
  const sites = PROJECT_CORE.filter(isPublic);

  it('there are public projects', () => expect(sites.length).toBeGreaterThan(5));

  for (const p of sites) {
    if (NO_RECORDING[p.slug]) continue;
    for (const take of ['desktop', 'mobile'] as const) {
      it(`${p.slug} has a ${take} recording in the manifest, files exist and fit the cap`, () => {
        const t = media[p.slug]?.preview?.[take];
        expect(t, 'missing in media-manifest.json: run npm run previews').toBeTruthy();
        for (const f of [t!.webm.file, t!.mp4.file, t!.poster.avif, t!.poster.webp]) expect(existsSync(path.join(PUBLIC, 'projects', p.slug, f)), f).toBe(true);
        for (const f of [t!.webm, t!.mp4]) {
          const bytes = statSync(path.join(PUBLIC, 'projects', p.slug, f.file)).size;
          expect(bytes, f.file).toBeLessThanOrEqual(CAP[take]);
          expect(bytes).toBe(f.bytes);
        }
        expect(t!.width).toBe(take === 'desktop' ? 1280 : 390);
        expect(t!.height).toBe(take === 'desktop' ? 800 : 844);
        expect(t!.duration).toBeGreaterThanOrEqual(12);
        expect(t!.duration).toBeLessThanOrEqual(18);
      });
    }
  }

  it('private, offline and repository-only projects have no recording', () => {
    for (const p of PROJECT_CORE.filter((x) => !isPublic(x))) expect(media[p.slug]?.preview, p.slug).toBeUndefined();
  });

  it('tablets and phones use the mobile take, the browser the desktop take', () => {
    const slug = sites.find((p) => !NO_RECORDING[p.slug])!.slug;
    expect(recordingFor(slug, 'desktop')!.webm).toContain('preview-desktop.webm');
    expect(recordingFor(slug, 'phone')!.webm).toContain('preview-mobile.webm');
    expect(recordingFor(slug, 'tablet')!.mp4).toContain('preview-mobile.mp4');
  });

  it('the whole-page captures are gone from the manifest', () => {
    for (const [slug, e] of Object.entries(media)) {
      expect(e as unknown as Record<string, unknown>, slug).not.toHaveProperty('full');
      expect(e as unknown as Record<string, unknown>, slug).not.toHaveProperty('frame');
    }
  });
});
