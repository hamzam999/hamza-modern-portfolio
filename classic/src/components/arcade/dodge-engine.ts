/**
 * Dodge engine: slide left and right under falling blocks and last as long as you can.
 * Pure TypeScript, no DOM, no dependencies. The field is 360 x 480 with y pointing down.
 */

export type DodgePhase = 'idle' | 'play' | 'paused' | 'over';
export type DodgeEvent = 'dodge' | 'over';

export const W = 360;
export const H = 480;
export const PLAYER_W = 44;
export const PLAYER_H = 16;
export const PLAYER_Y = H - 36;
export const KEY_SPEED = 320;
export const STEP = 1 / 120;
/** Forgiveness: the hit box is this much smaller than the drawn shapes on every side. */
export const SLACK = 3;
export const MAX_FALL = 440;

export interface Block { x: number; y: number; w: number; h: number; v: number; tone: number; passed: boolean }

export interface DodgeState {
  phase: DodgePhase;
  resumeTo: DodgePhase;
  time: number;
  dodged: number;
  score: number;
  px: number;
  axis: -1 | 0 | 1;
  blocks: Block[];
  spawnIn: number;
  /** Index of the block that ended the run. */
  hit: Block | null;
}

/** Seconds between new blocks after `t` seconds of play. */
export const spawnEvery = (t: number): number => Math.max(0.26, 0.85 - t * 0.011);
/** Base fall speed in px/s after `t` seconds of play. */
export const fallSpeed = (t: number): number => Math.min(MAX_FALL, 140 + t * 6);
export const scoreOf = (time: number, dodged: number): number => Math.floor(time * 10) + dodged * 5;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Axis-aligned overlap between the player and a block, with the forgiveness applied. */
export function hits(px: number, b: Block): boolean {
  const pl = px - PLAYER_W / 2 + SLACK, pr = px + PLAYER_W / 2 - SLACK, pt = PLAYER_Y + SLACK, pb = PLAYER_Y + PLAYER_H - SLACK;
  return b.x + SLACK < pr && b.x + b.w - SLACK > pl && b.y + SLACK < pb && b.y + b.h - SLACK > pt;
}

export interface Dodge {
  readonly s: DodgeState;
  start: () => void;
  pause: () => void;
  resume: () => void;
  setPlayer: (x: number) => void;
  setAxis: (a: -1 | 0 | 1) => void;
  advance: (dt: number) => void;
  drain: () => DodgeEvent[];
}

export function createDodge(rng: () => number = Math.random): Dodge {
  const events: DodgeEvent[] = [];
  const s: DodgeState = { phase: 'idle', resumeTo: 'idle', time: 0, dodged: 0, score: 0, px: W / 2, axis: 0, blocks: [], spawnIn: 0.6, hit: null };
  let acc = 0;
  const half = PLAYER_W / 2;

  const spawn = () => {
    const w = 24 + Math.floor(rng() * 40);
    const h = 20 + Math.floor(rng() * 22);
    s.blocks.push({ x: rng() * (W - w), y: -h, w, h, v: fallSpeed(s.time) * (0.85 + rng() * 0.3), tone: Math.floor(rng() * 5), passed: false });
  };

  const step = (dt: number) => {
    if (s.axis !== 0) s.px = clamp(s.px + s.axis * KEY_SPEED * dt, half, W - half);
    s.time += dt;
    s.spawnIn -= dt;
    if (s.spawnIn <= 0) { spawn(); s.spawnIn += spawnEvery(s.time); }
    for (const b of s.blocks) {
      b.y += b.v * dt;
      if (hits(s.px, b)) { s.hit = b; s.phase = 'over'; events.push('over'); break; }
      if (!b.passed && b.y > PLAYER_Y + PLAYER_H) {
        b.passed = true;
        s.dodged++;
        events.push('dodge');
      }
    }
    s.blocks = s.blocks.filter((b) => b.y < H + 4);
    s.score = scoreOf(s.time, s.dodged);
  };

  return {
    s,
    start: () => {
      if (s.phase === 'paused') { s.phase = s.resumeTo; return; }
      if (s.phase !== 'idle' && s.phase !== 'over') return;
      s.time = 0; s.dodged = 0; s.score = 0; s.px = W / 2; s.axis = 0; s.blocks = []; s.spawnIn = 0.6; s.hit = null;
      acc = 0;
      s.phase = 'play';
    },
    pause: () => { if (s.phase === 'play') { s.resumeTo = 'play'; s.phase = 'paused'; s.axis = 0; } },
    resume: () => { if (s.phase === 'paused') s.phase = s.resumeTo; },
    setPlayer: (x) => { s.px = clamp(x, half, W - half); },
    setAxis: (a) => { s.axis = a; },
    advance: (dt) => {
      if (s.phase !== 'play') return;
      acc += Math.min(Math.max(dt, 0), 0.1);
      while (s.phase === 'play' && acc >= STEP) { step(STEP); acc -= STEP; }
    },
    drain: () => events.splice(0, events.length),
  };
}
