import type { GameModule } from './runner';

/** The four games. Each module loads only when its card is picked, so the picker stays small. */
export interface GameInfo {
  id: 'pong' | 'bricks' | 'snake' | 'dodge';
  name: string;
  tone: 'mint' | 'butter' | 'aqua' | 'lilac';
  load: () => Promise<GameModule>;
}

export const GAMES: readonly GameInfo[] = [
  { id: 'pong', name: 'Pong', tone: 'mint', load: () => import('./games/pong') },
  { id: 'bricks', name: 'Brick Breaker', tone: 'butter', load: () => import('./games/bricks') },
  { id: 'snake', name: 'Snake', tone: 'aqua', load: () => import('./games/snake') },
  { id: 'dodge', name: 'Dodge', tone: 'lilac', load: () => import('./games/dodge') },
];
