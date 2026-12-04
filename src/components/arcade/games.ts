import type { GameModule } from './runner';

/** The four arcade games. Reel Pong renders inline from the Arcade chunk (its text is prerendered); the other three load only when picked. */
export interface ArcadeGame {
  id: 'reel-pong' | 'bricks' | 'snake' | 'dodge';
  title: string;
  /** One true line of what the game is. */
  blurb: string;
  load?: () => Promise<GameModule>;
}

export const GAMES: readonly ArcadeGame[] = [
  { id: 'reel-pong', title: 'Reel Pong', blurb: 'Pong against the CPU. First to 5.' },
  { id: 'bricks', title: 'Brick Breaker', blurb: 'Squash a wall of bugs. Three balls.', load: () => import('./games/bricks') },
  { id: 'snake', title: 'Snake', blurb: 'Collect tech tiles. Grow, speed up.', load: () => import('./games/snake') },
  { id: 'dodge', title: 'Dodge', blurb: 'Slide under falling blocks.', load: () => import('./games/dodge') },
];
