// One chunk per language: the client loads this file (and nothing else of the language) before it hydrates a page.
import type { Pack } from './data';
import { es } from './es';
import { data } from './projects.es';

export const pack: Pack = { t: es, d: data };
