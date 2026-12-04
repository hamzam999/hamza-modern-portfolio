import type { Level } from '../types/content';
import { URDU } from './urdu';

export const LEVELS = [
  {
    id: 'spawn',
    index: 1,
    anchor: 'level-spawn',
    urdu: URDU.spawn,
    xp: { enter: 40, clear: 60 },
  },
  {
    id: 'origin',
    index: 2,
    anchor: 'level-origin',
    urdu: URDU.origin,
    xp: { enter: 40, clear: 60 },
  },
  {
    id: 'skills',
    index: 3,
    anchor: 'level-skills',
    urdu: URDU.skills,
    xp: { enter: 40, clear: 60 },
  },
  {
    id: 'archive',
    index: 4,
    anchor: 'level-archive',
    urdu: URDU.archive,
    xp: { enter: 40, clear: 60 },
  },
  {
    id: 'career',
    index: 5,
    anchor: 'level-career',
    urdu: URDU.career,
    xp: { enter: 40, clear: 60 },
  },
  {
    id: 'contact',
    index: 6,
    anchor: 'level-contact',
    urdu: URDU.contact,
    xp: { enter: 40, clear: 60 },
  },
] as const satisfies readonly Level[];
