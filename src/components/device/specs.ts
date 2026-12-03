export type DeviceKind = 'desktop' | 'tablet' | 'phone';

/**
 * Logical screen sizes in CSS px. The site inside a frame is laid out at exactly this size and the whole device is scaled to fit.
 *
 * PHONE: 440 x 956 is the logical size of the current Pro Max class phone (iPhone 16/17 Pro Max). The owner asked for the
 * "iPhone 18 Pro Max"; its specs cannot be verified, so this is the one place to change when they are known. Everything
 * else (frame, status bar, island, recordings' aspect) follows from these numbers except the recordings in
 * public/projects, which `npm run previews` re-records at 440 x 956.
 */
export const PHONE_VIEWPORT = { w: 440, h: 956 } as const;
/** iPad Pro 11 class. */
export const TABLET_VIEWPORT = { w: 834, h: 1194 } as const;
/** Browser window content area. */
export const DESKTOP_VIEWPORT = { w: 1440, h: 900 } as const;

/** Below this viewport width every Selected-work card shows the phone mockup. */
export const PHONE_MAX_WIDTH = 699;

/** Native (unscaled) geometry in CSS px: the device is drawn at this size and scaled with the container width. */
export interface Geometry {
  /** Screen content size (the iframe or video layout size). */
  vw: number;
  vh: number;
  /** Total width and height of the figure's device part, side buttons included. */
  w: number;
  h: number;
  /** Screen offset from the left and top of that box. */
  x: number;
  y: number;
  /** Horizontal room for side buttons on each side. */
  side: number;
  /** Metal frame thickness, then black bezel thickness. */
  metal: number;
  bezel: number;
  /** Screen corner radius. */
  radius: number;
}

function build(v: { w: number; h: number }, o: { side: number; metal: number; bezel: number; radius: number; chrome?: number }): Geometry {
  const edge = o.metal + o.bezel;
  const chrome = o.chrome ?? 0;
  return {
    vw: v.w,
    vh: v.h,
    side: o.side,
    metal: o.metal,
    bezel: o.bezel,
    radius: o.radius,
    x: o.side + edge,
    y: chrome || edge,
    w: v.w + 2 * (o.side + edge),
    h: chrome ? v.h + chrome : v.h + 2 * edge,
  };
}

export const GEOMETRY: Record<DeviceKind, Geometry> = {
  desktop: build(DESKTOP_VIEWPORT, { side: 0, metal: 0, bezel: 0, radius: 0, chrome: 128 }),
  tablet: build(TABLET_VIEWPORT, { side: 3, metal: 4, bezel: 22, radius: 24 }),
  phone: build(PHONE_VIEWPORT, { side: 4, metal: 6, bezel: 8, radius: 55 }),
};
/** The layout size used for iframe titles and the stage. */
export const DEVICE = {
  desktop: { w: DESKTOP_VIEWPORT.w, h: DESKTOP_VIEWPORT.h },
  tablet: { w: TABLET_VIEWPORT.w, h: TABLET_VIEWPORT.h },
  phone: { w: PHONE_VIEWPORT.w, h: PHONE_VIEWPORT.h },
} satisfies Record<DeviceKind, { w: number; h: number }>;
