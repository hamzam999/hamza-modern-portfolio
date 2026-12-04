// Side-effect module: adds the cookie banner and language hint strings to the English catalogue. Imported by those lazy chunks.
import { en } from './en';
import { enLate } from './en.late';

Object.assign(en, enLate);
