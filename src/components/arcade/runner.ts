/** What the shared game frame needs from a game. Each game wraps its pure engine in one of these and draws it. */
export type Dir = 'left' | 'right' | 'up' | 'down';
export type RunnerPhase = 'ready' | 'running' | 'paused' | 'over';
export type Sfx = 'hit' | 'point' | 'eat' | 'life' | 'over' | 'win';

export interface RunnerEvent {
  /** A short sound, played only when the visitor turned sound on. */
  sfx?: Sfx;
  /** Text for the polite status line: score milestones and game over. */
  say?: string;
}

export interface Runner {
  /** Logical field size; the frame scales it to the canvas. */
  readonly w: number;
  readonly h: number;
  /** Which on-screen buttons to show on touch screens. */
  readonly pad: 'lr' | 'ud' | 'dpad';
  /** `position`: the pointer sets the paddle or player. `swipe`: a drag steers. */
  readonly pointer: 'position' | 'swipe';
  /** One line of how to play, shown under the board and used as the canvas label. */
  readonly hint: string;
  phase: () => RunnerPhase;
  score: () => number;
  /** Extra HUD text next to the score, for example lives. */
  extra: () => string;
  start: () => void;
  pause: () => void;
  resume: () => void;
  advance: (dt: number) => void;
  draw: (ctx: CanvasRenderingContext2D) => void;
  /** Pointer position in field units. */
  aim: (x: number, y: number) => void;
  /** A direction key or button went down or up. */
  dir: (d: Dir, down: boolean) => void;
  drain: () => RunnerEvent[];
}

import type { Catalogue } from '@/content/i18n/en';

export interface RunnerOptions {
  /** Strings of the visitor's language (hints and the spoken status lines). */
  a: Catalogue['arcade'];
  /** Motion off: no screen shake, no particles. */
  reduced: boolean;
  /** Narrow screens: Pong stands upright. */
  portrait: boolean;
}

export type CreateRunner = (o: RunnerOptions) => Runner;

/** What a game module exports. */
export interface GameModule {
  createRunner: CreateRunner;
}
