// Side-effect module: adds the lazy-route strings (arcade, interview, shelf) to the English catalogue. Imported by those chunks.
import { en } from './en';
import { enLazy } from './en.lazy';

Object.assign(en, enLazy);
