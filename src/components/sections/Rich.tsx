import { Fragment } from 'react';
import type { Rich as RichText } from '@/content/site';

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
          <mark key={i}>{part.mark}</mark>
        ),
      )}
    </>
  );
}
