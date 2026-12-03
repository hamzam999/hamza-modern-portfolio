/**
 * Brick Breaker engine: paddle, ball and rows of bugs to squash. Pure TypeScript, no DOM, no dependencies.
 * The field is 360 x 480 with y pointing down. The ball moves in fixed 120 Hz steps.
 */

export type BrickPhase = 'idle' | 'serve' | 'play' | 'paused' | 'over';
export type BrickEvent = 'wall' | 'paddle' | 'hit' | 'squash' | 'life' | 'wave' | 'over';

export const W = 360;
export const H = 480;
export const BALL_R = 6;
export const PADDLE_W = 64;
export const PADDLE_H = 10;
export const PADDLE_Y = H - 34;
export const COLS = 8;
export const ROWS = 5;
export const BRICK_W = 40;
export const BRICK_H = 18;
export const GAP = 4;
/** Vertical gap between rows of bugs: roomy enough for legs and antennae. */
export const VGAP = 9;
export const TOP = 56;
export const LEFT = (W - (COLS * BRICK_W + (COLS - 1) * GAP)) / 2;
export const LIVES = 3;
export const BASE_SPEED = 250;
export const MAX_SPEED = 520;
export const KEY_SPEED = 380;
export const SERVE_DELAY = 0.8;
export const STEP = 1 / 120;
/** Widest bounce angle off the paddle, in radians from straight up. */
export const MAX_ANGLE = 1.05;

export interface Bug {
  col: number;
  row: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
}

export interface BrickState {
  phase: BrickPhase;
  resumeTo: BrickPhase;
  score: number;
  lives: number;
  wave: number;
  squashed: number;
  bugs: Bug[];
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  paddleX: number;
  axis: -1 | 0 | 1;
  timer: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Bugs for one wave: the top row takes two hits. */
export function makeBugs(): Bug[] {
  const bugs: Bug[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const hp = row === 0 ? 2 : 1;
      bugs.push({ col, row, x: LEFT + col * (BRICK_W + GAP), y: TOP + row * (BRICK_H + VGAP), hp, maxHp: hp });
    }
  }
  return bugs;
}

/** Ball speed for the current wave and the number of bugs squashed so far. */
export const speedFor = (wave: number, squashed: number): number => Math.min(MAX_SPEED, BASE_SPEED + (wave - 1) * 28 + squashed * 2.2);

/**
 * Circle against a rectangle. Returns the push-out normal and depth, or null when apart.
 * The axis with the larger offset wins, so a corner hit bounces along its dominant side.
 */
export function circleRect(cx: number, cy: number, r: number, rx: number, ry: number, rw: number, rh: number): { nx: number; ny: number; depth: number } | null {
  const px = clamp(cx, rx, rx + rw);
  const py = clamp(cy, ry, ry + rh);
  let dx = cx - px;
  let dy = cy - py;
  const d2 = dx * dx + dy * dy;
  if (d2 > r * r) return null;
  if (d2 === 0) {
    // Centre inside the rectangle: leave through the nearest side.
    const left = cx - rx, right = rx + rw - cx, up = cy - ry, down = ry + rh - cy;
    const m = Math.min(left, right, up, down);
    if (m === up) return { nx: 0, ny: -1, depth: r + up };
    if (m === down) return { nx: 0, ny: 1, depth: r + down };
    if (m === left) return { nx: -1, ny: 0, depth: r + left };
    return { nx: 1, ny: 0, depth: r + right };
  }
  const d = Math.sqrt(d2);
  if (Math.abs(dx) > Math.abs(dy)) { dy = 0; dx = Math.sign(dx); } else { dx = 0; dy = Math.sign(dy); }
  return { nx: dx, ny: dy, depth: r - d };
}

export interface Bricks {
  readonly s: BrickState;
  start: () => void;
  pause: () => void;
  resume: () => void;
  setPaddle: (x: number) => void;
  setAxis: (a: -1 | 0 | 1) => void;
  advance: (dt: number) => void;
  drain: () => BrickEvent[];
}

export function createBricks(rng: () => number = Math.random): Bricks {
  const events: BrickEvent[] = [];
  const s: BrickState = {
    phase: 'idle', resumeTo: 'idle', score: 0, lives: LIVES, wave: 1, squashed: 0, bugs: makeBugs(),
    x: W / 2, y: PADDLE_Y - BALL_R - 1, vx: 0, vy: 0, speed: BASE_SPEED, paddleX: W / 2, axis: 0, timer: 0,
  };
  let acc = 0;

  const half = PADDLE_W / 2;
  const setSpeed = (v: number) => {
    const cur = Math.hypot(s.vx, s.vy);
    s.speed = v;
    if (cur > 0) { s.vx *= v / cur; s.vy *= v / cur; }
  };
  const park = () => { s.x = s.paddleX; s.y = PADDLE_Y - BALL_R - 1; s.vx = 0; s.vy = 0; };
  const beginServe = () => { s.phase = 'serve'; s.timer = SERVE_DELAY; park(); };
  const launch = () => {
    const a = (rng() * 2 - 1) * 0.45;
    s.vx = Math.sin(a) * s.speed;
    s.vy = -Math.cos(a) * s.speed;
    s.phase = 'play';
  };

  const hitBug = (b: Bug) => {
    b.hp--;
    if (b.hp > 0) { events.push('hit'); return; }
    s.bugs.splice(s.bugs.indexOf(b), 1);
    s.squashed++;
    s.score += 10 * b.maxHp;
    events.push('squash');
    setSpeed(speedFor(s.wave, s.squashed));
    if (s.bugs.length === 0) {
      s.wave++;
      s.score += 50;
      s.bugs = makeBugs();
      s.speed = speedFor(s.wave, 0);
      s.squashed = 0;
      events.push('wave');
      beginServe();
    }
  };

  const step = (dt: number) => {
    if (s.axis !== 0) s.paddleX = clamp(s.paddleX + s.axis * KEY_SPEED * dt, half, W - half);
    if (s.phase === 'serve') {
      park();
      s.timer -= dt;
      if (s.timer <= 0) launch();
      return;
    }
    if (s.phase !== 'play') return;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.x < BALL_R) { s.x = BALL_R; s.vx = Math.abs(s.vx); events.push('wall'); }
    else if (s.x > W - BALL_R) { s.x = W - BALL_R; s.vx = -Math.abs(s.vx); events.push('wall'); }
    if (s.y < BALL_R) { s.y = BALL_R; s.vy = Math.abs(s.vy); events.push('wall'); }

    // Paddle: the bounce angle follows where the ball lands on it.
    if (s.vy > 0 && s.y + BALL_R >= PADDLE_Y && s.y - BALL_R <= PADDLE_Y + PADDLE_H && Math.abs(s.x - s.paddleX) <= half + BALL_R * 0.6) {
      const a = clamp((s.x - s.paddleX) / half, -1, 1) * MAX_ANGLE;
      s.vx = Math.sin(a) * s.speed;
      s.vy = -Math.cos(a) * s.speed;
      s.y = PADDLE_Y - BALL_R;
      events.push('paddle');
    }

    // Bugs: one hit per step keeps a corner from flipping the ball twice.
    for (const b of s.bugs) {
      const c = circleRect(s.x, s.y, BALL_R, b.x, b.y, BRICK_W, BRICK_H);
      if (!c) continue;
      s.x += c.nx * c.depth;
      s.y += c.ny * c.depth;
      if (c.nx !== 0) s.vx = Math.abs(s.vx) * c.nx;
      if (c.ny !== 0) s.vy = Math.abs(s.vy) * c.ny;
      hitBug(b);
      break;
    }

    if (s.phase === 'play' && s.y > H + BALL_R) {
      s.lives--;
      events.push('life');
      if (s.lives <= 0) { s.phase = 'over'; s.vx = 0; s.vy = 0; events.push('over'); }
      else beginServe();
    }
  };

  return {
    s,
    start: () => {
      if (s.phase === 'paused') { s.phase = s.resumeTo; return; }
      if (s.phase !== 'idle' && s.phase !== 'over') return;
      s.score = 0; s.lives = LIVES; s.wave = 1; s.squashed = 0; s.bugs = makeBugs(); s.speed = BASE_SPEED; s.paddleX = W / 2; s.axis = 0;
      acc = 0;
      beginServe();
    },
    pause: () => {
      if (s.phase === 'serve' || s.phase === 'play') { s.resumeTo = s.phase; s.phase = 'paused'; s.axis = 0; }
    },
    resume: () => { if (s.phase === 'paused') s.phase = s.resumeTo; },
    setPaddle: (x) => { s.paddleX = clamp(x, half, W - half); },
    setAxis: (a) => { s.axis = a; },
    advance: (dt) => {
      acc += Math.min(Math.max(dt, 0), 0.1);
      while (acc >= STEP) { step(STEP); acc -= STEP; }
    },
    drain: () => events.splice(0, events.length),
  };
}
