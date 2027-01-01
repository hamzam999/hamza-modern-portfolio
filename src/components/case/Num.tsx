import type { ReactNode } from 'react';

/** Wraps digit runs ('25,000+', '144', '35%') in `.num`. Text is otherwise untouched (claims stay verbatim). */
export function Num({ text }: { text: string }): ReactNode {
  const parts = text.split(/(\d[\d,.]*\+?%?)/);
  return parts.map((p, i) => (i % 2 ? <span key={i} className="num">{p}</span> : p));
}
