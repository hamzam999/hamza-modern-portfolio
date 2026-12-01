// Open Graph card templates (plan 9.9) as plain satori element trees (no JSX runtime needed in a .mjs script).
export const COLORS = { paper: '#F3F4F2', ink: '#0C0D10', accent: '#0C0D10', graphite: '#2A2A2A', muted: '#596069' };
const SWATCH = { accent: COLORS.accent, ink: COLORS.ink, graphite: COLORS.graphite, paper: '#D9DBD6' };
const h = (type, style, ...children) => ({ type, props: { style: { display: 'flex', ...style }, children: children.flat().filter((c) => c !== null) } });
const text = (style, s) => ({ type: 'div', props: { style: { display: 'flex', ...style }, children: s } });

function ruler() {
  const ticks = Array.from({ length: 41 }, (_, i) => h('div', { width: 2, height: i % 5 === 0 ? 22 : 12, background: COLORS.ink, marginRight: 28 }));
  return h('div', { position: 'absolute', left: 0, bottom: 0, width: 1200, height: 34, alignItems: 'flex-end', paddingLeft: 40, paddingBottom: 0, borderTop: `2px solid ${COLORS.ink}` }, ...ticks);
}

/** Site card: default and projects. */
export function siteCard({ title, line, focus, logo }) {
  return h(
    'div',
    { width: 1200, height: 630, background: COLORS.paper, position: 'relative', fontFamily: 'Archivo', color: COLORS.ink },
    h('div', { position: 'absolute', left: 64, top: 48 }, { type: 'img', props: { src: logo, width: 72, height: 72 } }),
    h(
      'div',
      { flexDirection: 'column', position: 'absolute', left: 64, top: 130, width: 1000 },
      text({ fontSize: title.length > 20 ? 72 : 112, fontWeight: 600, color: COLORS.accent, lineHeight: 1.05, letterSpacing: -2 }, title),
      text({ fontSize: 40, marginTop: 22, fontWeight: 600 }, line),
      focus ? text({ fontSize: 30, marginTop: 26, color: COLORS.muted }, focus) : null,
    ),
    ruler(),
  );
}

/** Project card: hero crop (or swatch poster) on the left, text on paper on the right. */
export function projectCard({ eyebrow, title, summary, imageUri, swatch, spine, logo }) {
  const left = imageUri
    ? h('div', { width: 600, height: 630, flexShrink: 0 }, { type: 'img', props: { src: imageUri, width: 600, height: 630 } })
    : h('div', { width: 600, height: 630, flexShrink: 0, background: SWATCH[swatch] ?? COLORS.ink, alignItems: 'center', justifyContent: 'center', padding: 40 }, text({ fontSize: 76, fontWeight: 600, color: swatch === 'paper' ? COLORS.ink : COLORS.paper, letterSpacing: 2, textAlign: 'center' }, spine));
  return h(
    'div',
    { width: 1200, height: 630, background: COLORS.paper, fontFamily: 'Archivo', color: COLORS.ink, position: 'relative' },
    left,
    h(
      'div',
      { flexDirection: 'column', width: 600, flexShrink: 0, height: 630, paddingTop: 64, paddingBottom: 64, paddingLeft: 56, paddingRight: 48, justifyContent: 'space-between' },
      h(
        'div',
        { flexDirection: 'column' },
        text({ fontSize: 22, fontWeight: 600, color: COLORS.accent }, eyebrow),
        text({ fontSize: title.length > 18 ? 56 : 68, fontWeight: 600, lineHeight: 1.05, marginTop: 20, letterSpacing: -1.5 }, title),
        text({ fontSize: 28, lineHeight: 1.35, marginTop: 24, color: COLORS.muted }, summary),
      ),
      h('div', { alignItems: 'center' }, { type: 'img', props: { src: logo, width: 44, height: 44 } }, text({ fontSize: 26, fontWeight: 600, marginLeft: 14 }, 'Mohammad Hamza')),
    ),
    h('div', { position: 'absolute', left: 600, top: 0, width: 4, height: 630, background: COLORS.accent }),
  );
}
