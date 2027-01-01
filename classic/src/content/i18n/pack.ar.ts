// One chunk per language: the client loads this file (and nothing else of the language) before it hydrates a page.
import type { Pack } from './data';
import { ar } from './ar';
import { data } from './projects.ar';

export const pack: Pack = { t: ar, d: data };
