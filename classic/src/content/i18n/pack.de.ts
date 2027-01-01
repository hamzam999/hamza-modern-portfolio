// One chunk per language: the client loads this file (and nothing else of the language) before it hydrates a page.
import type { Pack } from './data';
import { de } from './de';
import { data } from './projects.de';

export const pack: Pack = { t: de, d: data };
