// One chunk per language: the client loads this file (and nothing else of the language) before it hydrates a page.
import type { Pack } from './data';
import { fr } from './fr';
import { data } from './projects.fr';

export const pack: Pack = { t: fr, d: data };
