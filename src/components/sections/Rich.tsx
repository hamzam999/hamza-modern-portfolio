import { Fragment } from 'react';
import type { Rich as RichText } from '@/content/site';

/** Marks hold phrases only: the comma (Latin or Arabic) and the full stop stay outside, so a highlight never wraps around punctuation. */
function phrases(mark: string): { text: string; marked: boolean }[] {
  const out: { text: string; marked: boolean }[] = [];
  const tail = /[.,،;:!?]+$/.exec(mark)?.[0] ?? '';
  const body = tail ? mark.slice(0, -tail.length) : mark;
  body.split(/([,،]\s+)/).forEach((t, i) => { if (t) out.push({ text: t, marked: i % 2 === 0 }); });
  if (tail) out.push({ text: tail, marked: false });
  return out;
}

/**
 * Renders copy with highlighted runs: plain strings stay text, { mark } runs become <mark>.
 * `as="b"` renders the runs as <b data-t> instead (key phrases that gain weight as they cross the screen middle).
 */
export function Rich({ text, as = 'mark' }: { text: RichText; as?: 'mark' | 'b' }) {
  return (
    <>
      {text.map((part, i) =>
        typeof part === 'string' ? (
          <Fragment key={i}>{part}</Fragment>
        ) : as === 'b' ? (
          <b key={i} data-t={part.mark}>{part.mark}</b>
        ) : (
          <Fragment key={i}>
            {phrases(part.mark).map((q, j) => (q.marked ? <mark key={j}>{q.text}</mark> : q.text))}
          </Fragment>
        ),
      )}
    </>
  );
}
