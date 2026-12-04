import type { GameModule } from './runner';

/** The four arcade games. Reel Pong renders inline from the Arcade chunk (its text is prerendered); the other three load only when picked. Names and blurbs are in the catalogue. */
export interface ArcadeGame {
  id: 'reel-pong' | 'bricks' | 'snake' | 'dodge';
  load?: () => Promise<GameModule>;
}

export const GAMES: readonly ArcadeGame[] = [
  { id: 'reel-pong' },
  { id: 'bricks', load: () => import('./games/bricks') },
  { id: 'snake', load: () => import('./games/snake') },
  { id: 'dodge', load: () => import('./games/dodge') },
];
