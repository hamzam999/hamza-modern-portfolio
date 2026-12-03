// Side-effect module: adds the cookie banner and language hint strings to the English catalogue.
import { en } from './en';
import { enLate } from './en.late';

Object.assign(en, enLate);
