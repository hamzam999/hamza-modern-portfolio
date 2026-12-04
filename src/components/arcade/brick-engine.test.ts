import { describe, expect, it } from 'vitest';
import {
  BALL_R, BASE_SPEED, BRICK_H, BRICK_W, COLS, H, LIVES, MAX_SPEED, PADDLE_W, PADDLE_Y, ROWS, W,
  circleRect, createBricks, makeBugs, speedFor, type Bricks,
} from './brick-engine';

const mid = () => 0.5;
const run = (b: Bricks, seconds: number) => { for (let i = 0; i < seconds * 10; i++) b.advance(0.1); };
const playing = () => { const b = createBricks(mid); b.start(); run(b, 0.9); expect(b.s.phase).toBe('play'); return b; };

describe('layout and speed', () => {
  it('builds ROWS x COLS bugs inside the field, the top row takes two hits', () => {
    const bugs = makeBugs();
    expect(bugs).toHaveLength(ROWS * COLS);
    expect(bugs.every((b) => b.x >= 0 && b.x + BRICK_W <= W)).toBe(true);
    expect(bugs.filter((b) => b.hp === 2)).toHaveLength(COLS);
  });
  it('speed ramps with squashed bugs and waves, and is capped', () => {
    expect(speedFor(1, 0)).toBe(BASE_SPEED);
    expect(speedFor(1, 10)).toBeGreaterThan(speedFor(1, 0));
    expect(speedFor(3, 0)).toBeGreaterThan(speedFor(1, 0));
    expect(speedFor(50, 500)).toBe(MAX_SPEED);
  });
});

describe('circleRect', () => {
  it('reports no hit when apart and a side normal when touching', () => {
    expect(circleRect(0, 0, 5, 20, 20, 10, 10)).toBeNull();
    expect(circleRect(18, 25, 5, 20, 20, 10, 10)).toMatchObject({ nx: -1, ny: 0 });
    expect(circleRect(25, 16, 5, 20, 20, 10, 10)).toMatchObject({ nx: 0, ny: -1 });
  });
  it('handles a centre inside the rectangle', () => {
    const c = circleRect(25, 25, 5, 20, 20, 10, 10);
    expect(c).not.toBeNull();
    expect(c!.depth).toBeGreaterThan(0);
  });
});

describe('serve and movement', () => {
  it('serves after 0.8 s, upward', () => {
    const b = createBricks(mid);
    b.start();
    expect(b.s.phase).toBe('serve');
    run(b, 0.5);
    expect(b.s.phase).toBe('serve');
    run(b, 0.4);
    expect(b.s.phase).toBe('play');
    expect(b.s.vy).toBeLessThan(0);
    expect(Math.hypot(b.s.vx, b.s.vy)).toBeCloseTo(BASE_SPEED, 3);
  });
  it('keyboard axis moves the paddle and clamps at the walls', () => {
    const b = createBricks(mid);
    b.start();
    b.setAxis(-1);
    run(b, 3);
    expect(b.s.paddleX).toBeCloseTo(PADDLE_W / 2, 5);
    b.setAxis(1);
    run(b, 3);
    expect(b.s.paddleX).toBeCloseTo(W - PADDLE_W / 2, 5);
  });
  it('walls and ceiling reflect the ball', () => {
    const b = playing();
    b.s.bugs = [];
    b.s.x = 3; b.s.y = 200; b.s.vx = -200; b.s.vy = 0;
    b.advance(0.05);
    expect(b.s.vx).toBeGreaterThan(0);
    b.s.x = 100; b.s.y = 3; b.s.vx = 0; b.s.vy = -200;
    b.advance(0.05);
    expect(b.s.vy).toBeGreaterThan(0);
    expect(b.drain()).toContain('wall');
  });
});

describe('paddle', () => {
  it('bounces up, angled by where the ball lands', () => {
    const b = playing();
    b.s.bugs = [];
    b.setPaddle(180);
    b.s.x = 180 + 28; b.s.y = PADDLE_Y - BALL_R - 1; b.s.vx = 0; b.s.vy = 250;
    b.advance(0.02);
    expect(b.s.vy).toBeLessThan(0);
    expect(b.s.vx).toBeGreaterThan(0);
    expect(b.drain()).toContain('paddle');
    b.s.x = 180; b.s.y = PADDLE_Y - BALL_R - 1; b.s.vx = 0; b.s.vy = 250;
    b.advance(0.02);
    expect(Math.abs(b.s.vx)).toBeLessThan(1);
  });
});

describe('bugs', () => {
  it('a one-hit bug is squashed, scores 10 and speeds the ball up', () => {
    const b = playing();
    const target = b.s.bugs.find((x) => x.row === 4 && x.col === 3)!;
    b.s.x = target.x + BRICK_W / 2; b.s.y = target.y + BRICK_H + BALL_R - 1; b.s.vx = 0; b.s.vy = -BASE_SPEED;
    const before = b.s.speed;
    b.advance(0.02);
    expect(b.s.bugs).not.toContain(target);
    expect(b.s.score).toBe(10);
    expect(b.s.squashed).toBe(1);
    expect(b.s.speed).toBeGreaterThan(before);
    expect(b.s.vy).toBeGreaterThan(0); // bounced back down
    expect(b.drain()).toContain('squash');
  });
  it('a top-row bug takes two hits and scores 20', () => {
    const b = playing();
    const target = b.s.bugs.find((x) => x.row === 0 && x.col === 3)!;
    const shoot = () => { b.s.x = target.x + BRICK_W / 2; b.s.y = target.y - BALL_R + 1; b.s.vx = 0; b.s.vy = BASE_SPEED; b.advance(0.02); }; // from above
    shoot();
    expect(target.hp).toBe(1);
    expect(b.s.score).toBe(0);
    expect(b.drain()).toContain('hit');
    shoot();
    expect(b.s.bugs).not.toContain(target);
    expect(b.s.score).toBe(20);
  });
  it('clearing the board starts a faster wave with a bonus', () => {
    const b = playing();
    b.s.bugs = b.s.bugs.slice(0, 1);
    b.s.bugs[0]!.hp = 1; b.s.bugs[0]!.maxHp = 1;
    const t = b.s.bugs[0]!;
    b.s.x = t.x + BRICK_W / 2; b.s.y = t.y + BRICK_H + BALL_R - 1; b.s.vx = 0; b.s.vy = -BASE_SPEED;
    b.advance(0.02);
    expect(b.s.wave).toBe(2);
    expect(b.s.bugs).toHaveLength(ROWS * COLS);
    expect(b.s.phase).toBe('serve');
    expect(b.s.speed).toBeGreaterThan(BASE_SPEED);
    expect(b.s.score).toBe(10 + 50);
    expect(b.drain()).toContain('wave');
  });
});

describe('lives and game over', () => {
  const lose = (b: Bricks) => { b.s.bugs = makeBugs(); b.setPaddle(W - 40); b.s.x = 30; b.s.y = H; b.s.vx = 0; b.s.vy = 300; b.advance(0.1); };
  it('losing the ball costs a life and re-serves', () => {
    const b = playing();
    lose(b);
    expect(b.s.lives).toBe(LIVES - 1);
    expect(b.s.phase).toBe('serve');
    expect(b.drain()).toContain('life');
  });
  it('three lost balls end the game', () => {
    const b = playing();
    for (let i = 0; i < LIVES; i++) { if (b.s.phase === 'serve') run(b, 1); lose(b); }
    expect(b.s.phase).toBe('over');
    expect(b.drain()).toContain('over');
    run(b, 2);
    expect(b.s.phase).toBe('over');
  });
  it('start after game over resets everything', () => {
    const b = playing();
    b.s.score = 90; b.s.lives = 1;
    lose(b);
    b.start();
    expect(b.s.score).toBe(0);
    expect(b.s.lives).toBe(LIVES);
    expect(b.s.phase).toBe('serve');
  });
});

describe('pause', () => {
  it('freezes the ball and resumes', () => {
    const b = playing();
    b.pause();
    const y = b.s.y;
    run(b, 1);
    expect(b.s.y).toBe(y);
    b.resume();
    expect(b.s.phase).toBe('play');
  });
});
