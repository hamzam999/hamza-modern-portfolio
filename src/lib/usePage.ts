import { useEffect } from 'react';
import { lifecycle, type PageFn } from './lifecycle';

/** Register `fn` for every page load while this component is mounted (runs inside the page's gsap.context). */
export function usePage(fn: PageFn) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => lifecycle.onPage(fn), []);
}
