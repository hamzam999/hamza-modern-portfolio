/** Tiny pictures for the picker cards: plain SVG, so they render without script and add no canvas code. */
const S = { fill: 'none', stroke: '#14131a', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export function GameIcon({ id }: { id: 'pong' | 'bricks' | 'snake' | 'dodge' }) {
  return (
    <svg className="arc-card__art" viewBox="0 0 160 100" width="160" height="100" aria-hidden="true" focusable="false">
      {id === 'pong' && (
        <g {...S}>
          <path d="M80 8v84" strokeDasharray="4 8" strokeOpacity=".35" />
          <rect x="16" y="28" width="9" height="40" rx="4.5" fill="#ffdcc4" />
          <rect x="135" y="42" width="9" height="40" rx="4.5" fill="#fff" />
          <circle cx="88" cy="46" r="7" fill="#e8472b" />
        </g>
      )}
      {id === 'bricks' && (
        <g {...S} strokeWidth={2.5}>
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3].map((c) => (
              <g key={`${r}${c}`}>
                <rect x={20 + c * 32} y={12 + r * 18} width="28" height="12" rx="5" fill={['#fff', '#cfdcff', '#d2efdf'][r]} />
                <path d={`M${30 + c * 32} ${18 + r * 18}h.01M${38 + c * 32} ${18 + r * 18}h.01`} strokeWidth="3.5" />
              </g>
            )),
          )}
          <circle cx="92" cy="72" r="6" fill="#e8472b" />
          <rect x="62" y="86" width="44" height="8" rx="4" fill="#14131a" />
        </g>
      )}
      {id === 'snake' && (
        <g {...S} strokeWidth={2.5}>
          <path d="M20 70h50V40h40" strokeWidth="14" stroke="#14131a" />
          <path d="M20 70h50V40h40" strokeWidth="9" stroke="#3b3947" />
          <circle cx="112" cy="40" r="3" fill="#f7f3ea" stroke="none" />
          <rect x="124" y="56" width="22" height="22" rx="6" fill="#cfdcff" />
          <path d="M131 67h8" />
        </g>
      )}
      {id === 'dodge' && (
        <g {...S} strokeWidth={2.5}>
          <rect x="22" y="10" width="26" height="22" rx="6" fill="#ffdcc4" />
          <rect x="74" y="30" width="34" height="26" rx="6" fill="#cfdcff" />
          <rect x="124" y="8" width="22" height="20" rx="6" fill="#d2efdf" />
          <rect x="62" y="76" width="44" height="14" rx="7" fill="#ffe27a" />
          <path d="M77 83h.01M92 83h.01" strokeWidth="4" />
        </g>
      )}
    </svg>
  );
}
