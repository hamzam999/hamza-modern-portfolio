import { Fragment } from 'react';
import type { Rich as RichText } from '@/content/site';

/** Renders copy with highlighted runs: plain strings stay text, { mark } runs become <mark>. */
export function Rich({ text }: { text: RichText }) {
  return (
    <>
      {text.map((part, i) =>
        typeof part === 'string' ? <Fragment key={i}>{part}</Fragment> : <mark key={i}>{part.mark}</mark>,
      )}
    </>
  );
}
