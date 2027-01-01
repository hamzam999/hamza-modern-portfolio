// Side-effect module: adds the project-page and arcade strings to the English catalogue. Imported by those route modules.
import { en } from './en';
import { enRoutes } from './en.routes';

Object.assign(en, enRoutes);
