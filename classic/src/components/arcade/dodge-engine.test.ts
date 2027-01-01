import { describe, expect, it } from 'vitest';
import {
  H, MAX_FALL, PLAYER_H, PLAYER_W, PLAYER_Y, W, createDodge, fallSpeed, hits, scoreOf, spawnEvery, type Block, type Dodge,
} from './dodge-engine';

const mid = () => 0.5;
const run = (d: Dodge, seconds: number) => { for (let i = 0; i < seconds * 10; i++) d.advance(0.1); };
const block = (over: Partial<Block> = {}): Block => ({ x: 0, y: 0, w: 30, h: 30, v: 0, tone: 0, passed: false, ...over });

describe('difficulty ramp', () => {
  it('spawns faster and falls faster over time, with limits', () => {
    expect(spawnEvery(30)).toBeLessThan(spawnEvery(0));
    expect(spawnEvery(1000)).toBe(0.26);
    expect(fallSpeed(30)).toBeGreaterThan(fallSpeed(0));
    expect(fallSpeed(1000)).toBe(MAX_FALL);
  });
  it('scores survival time and dodged blocks', () => {
    expect(scoreOf(12.34, 3)).toBe(123 + 15);
  });
});

describe('collision', () => {
  it('detects overlap and forgives the outer 3 px', () => {
    const px = W / 2;
    expect(hits(px, block({ x: px - 15, y: PLAYER_Y - 10 }))).toBe(true);
    expect(hits(px, block({ x: px - 15, y: PLAYER_Y - 60 }))).toBe(false);
    expect(hits(px, block({ x: px + PLAYER_W / 2 + 1, y: PLAYER_Y }))).toBe(false);
    // Overlapping by 2 px at the side is inside the slack, so it is a miss.
    expect(hits(px, block({ x: px + PLAYER_W / 2 - 2, y: PLAYER_Y }))).toBe(false);
    expect(hits(px, block({ x: px + PLAYER_W / 2 - 8, y: PLAYER_Y }))).toBe(true);
  });
});

describe('play', () => {
  it('does nothing until started', () => {
    const d = createDodge(mid);
    run(d, 2);
    expect(d.s.blocks).toHaveLength(0);
    expect(d.s.time).toBe(0);
  });
  it('spawns blocks that fall and get removed below the field', () => {
    const d = createDodge(mid);
    d.start();
    d.setPlayer(20);
    run(d, 1.2);
    expect(d.s.blocks.length).toBeGreaterThan(0);
    d.s.blocks = [block({ x: 300, y: H - 1, v: 100 })];
    d.advance(0.1);
    expect(d.s.blocks.filter((b) => b.x === 300)).toHaveLength(0);
  });
  it('a block that clears the player counts as dodged exactly once', () => {
    const d = createDodge(mid);
    d.start();
    d.setPlayer(W - 30);
    d.s.spawnIn = 100;
    d.s.blocks = [block({ x: 10, y: PLAYER_Y + PLAYER_H - 4, v: 200 })];
    d.advance(0.1);
    d.advance(0.1);
    expect(d.s.dodged).toBe(1);
    expect(d.drain().filter((e) => e === 'dodge')).toHaveLength(1);
    expect(d.s.score).toBe(scoreOf(d.s.time, 1));
  });
  it('ends the run when a block lands on the player', () => {
    const d = createDodge(mid);
    d.start();
    d.s.spawnIn = 100;
    d.s.blocks = [block({ x: d.s.px - 15, y: PLAYER_Y - 30, v: 300 })];
    run(d, 0.5);
    expect(d.s.phase).toBe('over');
    expect(d.s.hit).not.toBeNull();
    expect(d.drain()).toContain('over');
    const t = d.s.time;
    run(d, 1);
    expect(d.s.time).toBe(t);
  });
});

describe('movement, pause, restart', () => {
  it('keys move the player at 320 px/s and clamp to the field', () => {
    const d = createDodge(mid);
    d.start();
    d.s.spawnIn = 100;
    d.setAxis(1);
    d.advance(0.1);
    expect(d.s.px).toBeCloseTo(W / 2 + 32, 0);
    run(d, 3);
    expect(d.s.px).toBeCloseTo(W - PLAYER_W / 2, 5);
    d.setAxis(-1);
    run(d, 3);
    expect(d.s.px).toBeCloseTo(PLAYER_W / 2, 5);
  });
  it('pause freezes time and resume continues', () => {
    const d = createDodge(mid);
    d.start();
    d.s.spawnIn = 100;
    run(d, 0.5);
    d.pause();
    const t = d.s.time;
    run(d, 1);
    expect(d.s.time).toBe(t);
    d.resume();
    run(d, 0.5);
    expect(d.s.time).toBeGreaterThan(t);
  });
  it('start after game over resets state', () => {
    const d = createDodge(mid);
    d.start();
    d.s.phase = 'over'; d.s.score = 99; d.s.blocks = [block()];
    d.start();
    expect(d.s.phase).toBe('play');
    expect(d.s.score).toBe(0);
    expect(d.s.blocks).toHaveLength(0);
  });
});
