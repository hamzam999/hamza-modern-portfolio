/**
 * Snake engine: a grid, a growing snake and tech tiles to collect. Pure TypeScript, no DOM, no dependencies.
 * Cells are (x, y) with y pointing down. Walls and the snake's own body end the run.
 */

export type SnakePhase = 'idle' | 'play' | 'paused' | 'over';
export type SnakeDir = 'left' | 'right' | 'up' | 'down';
export type SnakeEvent = 'eat' | 'wall' | 'self' | 'win';

export const COLS = 15;
export const ROWS = 15;
export const CELL = 24;
export const W = COLS * CELL;
export const H = ROWS * CELL;
export const START_LEN = 3;
export const SLOWEST = 0.18;
export const FASTEST = 0.075;
export const SPEED_UP = 0.004;
/** Number of different tiles the renderer draws; food kind cycles through them. */
export const KINDS = 8;

export interface Cell { x: number; y: number }
const VEC: Record<SnakeDir, Cell> = { left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, up: { x: 0, y: -1 }, down: { x: 0, y: 1 } };

export interface SnakeState {
  phase: SnakePhase;
  resumeTo: SnakePhase;
  /** Head first. */
  body: Cell[];
  dir: SnakeDir;
  queue: SnakeDir[];
  food: Cell;
  kind: number;
  eaten: number;
  score: number;
  /** Set when the board is full. */
  won: boolean;
  /** Why the run ended. */
  cause: 'wall' | 'self' | 'full' | null;
}

/** Seconds between steps after `eaten` tiles: it gets faster, down to a floor. */
export const intervalFor = (eaten: number): number => Math.max(FASTEST, SLOWEST - eaten * SPEED_UP);
const opposite = (a: SnakeDir, b: SnakeDir) => VEC[a].x + VEC[b].x === 0 && VEC[a].y + VEC[b].y === 0;

export interface Snake {
  readonly s: SnakeState;
  start: () => void;
  pause: () => void;
  resume: () => void;
  /** Queues a turn. Reversing into the neck and repeating the current direction are ignored. */
  turn: (d: SnakeDir) => void;
  advance: (dt: number) => void;
  drain: () => SnakeEvent[];
}

export function createSnake(rng: () => number = Math.random): Snake {
  const events: SnakeEvent[] = [];
  const s: SnakeState = {
    phase: 'idle', resumeTo: 'idle', body: [], dir: 'right', queue: [], food: { x: 0, y: 0 }, kind: 0, eaten: 0, score: 0, won: false, cause: null,
  };
  let acc = 0;

  const placeFood = (): boolean => {
    const taken = new Set(s.body.map((c) => c.y * COLS + c.x));
    const free: number[] = [];
    for (let i = 0; i < COLS * ROWS; i++) if (!taken.has(i)) free.push(i);
    if (free.length === 0) return false;
    const i = free[Math.min(free.length - 1, Math.floor(rng() * free.length))]!;
    s.food = { x: i % COLS, y: Math.floor(i / COLS) };
    s.kind = s.eaten % KINDS;
    return true;
  };

  const reset = () => {
    const cy = Math.floor(ROWS / 2);
    const cx = Math.floor(COLS / 2);
    s.body = Array.from({ length: START_LEN }, (_, i) => ({ x: cx - i, y: cy }));
    s.dir = 'right'; s.queue = []; s.eaten = 0; s.score = 0; s.won = false; s.cause = null;
    placeFood();
    acc = 0;
  };

  const end = (cause: 'wall' | 'self' | 'full') => {
    s.phase = 'over'; s.cause = cause;
    if (cause === 'full') { s.won = true; events.push('win'); } else events.push(cause);
  };

  const step = () => {
    if (s.queue.length) s.dir = s.queue.shift()!;
    const v = VEC[s.dir];
    const head = s.body[0]!;
    const next = { x: head.x + v.x, y: head.y + v.y };
    if (next.x < 0 || next.y < 0 || next.x >= COLS || next.y >= ROWS) return end('wall');
    const grows = next.x === s.food.x && next.y === s.food.y;
    // The tail cell is free this step unless the snake grows.
    const solid = grows ? s.body : s.body.slice(0, -1);
    if (solid.some((c) => c.x === next.x && c.y === next.y)) return end('self');
    s.body.unshift(next);
    if (!grows) { s.body.pop(); return; }
    s.eaten++;
    s.score += 10;
    events.push('eat');
    if (!placeFood()) end('full');
  };

  return {
    s,
    start: () => {
      if (s.phase === 'paused') { s.phase = s.resumeTo; return; }
      if (s.phase !== 'idle' && s.phase !== 'over') return;
      reset();
      s.phase = 'play';
    },
    pause: () => { if (s.phase === 'play') { s.resumeTo = 'play'; s.phase = 'paused'; } },
    resume: () => { if (s.phase === 'paused') s.phase = s.resumeTo; },
    turn: (d) => {
      if (s.phase !== 'play') return;
      const last = s.queue.length ? s.queue[s.queue.length - 1]! : s.dir;
      if (d === last || opposite(d, last) || s.queue.length >= 2) return;
      s.queue.push(d);
    },
    advance: (dt) => {
      if (s.phase !== 'play') return;
      acc += Math.min(Math.max(dt, 0), 0.25);
      let guard = 0;
      while (s.phase === 'play' && acc >= intervalFor(s.eaten) && guard++ < 8) {
        acc -= intervalFor(s.eaten);
        step();
      }
    },
    drain: () => events.splice(0, events.length),
  };
}
