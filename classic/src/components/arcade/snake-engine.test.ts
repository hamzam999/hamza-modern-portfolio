import { describe, expect, it } from 'vitest';
import { COLS, FASTEST, KINDS, ROWS, SLOWEST, START_LEN, createSnake, intervalFor, type Snake } from './snake-engine';

const first = () => 0;
const tick = (g: Snake, steps: number) => { for (let i = 0; i < steps; i++) g.advance(SLOWEST + 0.001); };
const started = () => { const g = createSnake(first); g.start(); return g; };

describe('start and movement', () => {
  it('starts at length 3 heading right from the centre', () => {
    const g = started();
    expect(g.s.body).toHaveLength(START_LEN);
    expect(g.s.dir).toBe('right');
    const head = g.s.body[0]!;
    expect(head).toEqual({ x: 7, y: 7 });
  });
  it('moves one cell per step', () => {
    const g = started();
    g.s.food = { x: 0, y: 0 };
    tick(g, 2);
    expect(g.s.body[0]).toEqual({ x: 9, y: 7 });
    expect(g.s.body).toHaveLength(START_LEN);
  });
  it('does nothing before start and while paused', () => {
    const g = createSnake(first);
    g.advance(1);
    expect(g.s.body).toHaveLength(0);
    g.start();
    g.pause();
    const head = { ...g.s.body[0]! };
    tick(g, 3);
    expect(g.s.body[0]).toEqual(head);
    g.resume();
    expect(g.s.phase).toBe('play');
  });
});

describe('turning', () => {
  it('ignores reversing and repeating', () => {
    const g = started();
    g.turn('left');
    g.turn('right');
    expect(g.s.queue).toEqual([]);
    g.turn('up');
    g.turn('up');
    expect(g.s.queue).toEqual(['up']);
  });
  it('queues two quick turns and applies one per step', () => {
    const g = started();
    g.s.food = { x: 0, y: 0 };
    g.turn('up');
    g.turn('left');
    g.turn('down');
    expect(g.s.queue).toEqual(['up', 'left']);
    tick(g, 1);
    expect(g.s.dir).toBe('up');
    tick(g, 1);
    expect(g.s.dir).toBe('left');
  });
});

describe('food and growth', () => {
  it('eating grows by one, scores 10, advances the tile kind and speeds up', () => {
    const g = started();
    g.s.food = { x: 8, y: 7 };
    tick(g, 1);
    expect(g.s.body).toHaveLength(START_LEN + 1);
    expect(g.s.score).toBe(10);
    expect(g.s.eaten).toBe(1);
    expect(g.s.kind).toBe(1 % KINDS);
    expect(g.drain()).toContain('eat');
    expect(intervalFor(1)).toBeLessThan(intervalFor(0));
  });
  it('food never lands on the snake', () => {
    const g = started();
    for (let i = 0; i < 20; i++) {
      g.s.food = { x: g.s.body[0]!.x + 1, y: g.s.body[0]!.y };
      if (g.s.body[0]!.x + 1 >= COLS) break;
      tick(g, 1);
      expect(g.s.body.some((c) => c.x === g.s.food.x && c.y === g.s.food.y)).toBe(false);
    }
  });
  it('speed has a floor', () => {
    expect(intervalFor(0)).toBe(SLOWEST);
    expect(intervalFor(1000)).toBe(FASTEST);
  });
});

describe('collisions', () => {
  it('hitting a wall ends the run', () => {
    const g = started();
    g.s.food = { x: 0, y: 0 };
    tick(g, COLS);
    expect(g.s.phase).toBe('over');
    expect(g.s.cause).toBe('wall');
    expect(g.drain()).toContain('wall');
  });
  it('hitting its own body ends the run', () => {
    const g = started();
    // Five long, then curl up, left and down into its own body.
    g.s.body = [5, 4, 3, 2, 1].map((x) => ({ x, y: 5 }));
    g.s.food = { x: 0, y: 0 };
    g.turn('up');
    g.turn('left');
    tick(g, 2);
    g.turn('down');
    tick(g, 1);
    expect(g.s.phase).toBe('over');
    expect(g.s.cause).toBe('self');
  });
  it('the cell the tail just left is safe', () => {
    const g = started();
    g.s.body = [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 6, y: 6 }, { x: 6, y: 5 }];
    g.s.dir = 'left'; g.s.food = { x: 0, y: 0 };
    g.turn('up'); // not into the body
    g.turn('right');
    tick(g, 2);
    expect(g.s.phase).toBe('play');
  });
  it('filling the board wins', () => {
    const g = started();
    const cells: { x: number; y: number }[] = [];
    for (let y = 0; y < ROWS; y++) for (let i = 0; i < COLS; i++) cells.push({ x: y % 2 === 0 ? i : COLS - 1 - i, y });
    // Snake covers all cells but the last, heading toward it.
    g.s.body = cells.slice(0, -1).reverse();
    const last = cells[cells.length - 1]!;
    g.s.food = last;
    const h = g.s.body[0]!;
    g.s.dir = h.x === last.x ? 'down' : last.x > h.x ? 'right' : 'left';
    g.s.dir = last.x < h.x ? 'left' : 'right';
    tick(g, 1);
    expect(g.s.won).toBe(true);
    expect(g.s.phase).toBe('over');
    expect(g.drain()).toContain('win');
  });
  it('start after game over restarts clean', () => {
    const g = started();
    tick(g, COLS);
    g.start();
    expect(g.s.phase).toBe('play');
    expect(g.s.score).toBe(0);
    expect(g.s.body).toHaveLength(START_LEN);
  });
});
