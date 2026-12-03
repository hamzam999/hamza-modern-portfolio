import type { GameModule } from './runner';

/** The four games. Each module loads only when its card is picked, so the picker stays small. */
export interface GameInfo {
  id: 'pong' | 'bricks' | 'snake' | 'dodge';
  name: string;
  line: string;
  tone: 'mint' | 'butter' | 'aqua' | 'lilac';
  load: () => Promise<GameModule>;
}

export const GAMES: readonly GameInfo[] = [
  { id: 'pong', name: 'Pong', line: 'You against the computer. First to 7 points wins.', tone: 'mint', load: () => import('./games/pong') },
  { id: 'bricks', name: 'Brick Breaker', line: 'Bounce a ball to squash a wall of bugs. Three lives.', tone: 'butter', load: () => import('./games/bricks') },
  { id: 'snake', name: 'Snake', line: 'Collect tech tiles and grow, without hitting a wall or your tail.', tone: 'aqua', load: () => import('./games/snake') },
  { id: 'dodge', name: 'Dodge', line: 'Slide under falling blocks and last as long as you can.', tone: 'lilac', load: () => import('./games/dodge') },
];
