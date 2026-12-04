import { Fx, COLORS, rr } from '../fx';
import { CELL, COLS, H, ROWS, W, createSnake, type SnakeDir } from '../snake-engine';
import type { CreateRunner, Dir, RunnerPhase } from '../runner';

/** The tiles to collect: a tech name in two letters on a paper square (an SVG sprite is awkward on a canvas). */
const TILES: readonly { t: string; c: string }[] = [
  { t: 'Re', c: COLORS.moss }, { t: 'TS', c: COLORS.sand }, { t: 'JS', c: COLORS.tape }, { t: 'Tw', c: COLORS.slate },
  { t: 'Vi', c: COLORS.rose }, { t: 'CS', c: COLORS.sheet }, { t: 'HT', c: COLORS.moss }, { t: 'Zu', c: COLORS.tape },
];
const EYE: Record<SnakeDir, [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

/** Snake: steer, collect tech tiles, grow and speed up. Walls and your own tail end the run. */
export const createRunner: CreateRunner = ({ reduced }) => {
  const game = createSnake();
  const fx = new Fx(reduced);
  const say: string[] = [];
  let nextCall = 5;

  return {
    w: W,
    h: H,
    pad: 'dpad',
    pointer: 'swipe',
    hint: 'Steer with the arrow keys or WASD, the pad, or a swipe. Collect the tiles. Walls and your own tail end the run.',
    phase: (): RunnerPhase => {
      const p = game.s.phase;
      return p === 'idle' ? 'ready' : p === 'paused' ? 'paused' : p === 'over' ? 'over' : 'running';
    },
    score: () => game.s.score,
    extra: () => `Length ${game.s.body.length}`,
    start: () => { nextCall = 5; game.start(); },
    pause: () => game.pause(),
    resume: () => game.resume(),
    advance: (dt) => {
      game.advance(dt);
      fx.update(dt);
      for (const e of game.drain()) {
        const h = game.s.body[0]!;
        if (e === 'eat') {
          fx.burst(h.x * CELL + CELL / 2, h.y * CELL + CELL / 2, COLORS.accent, 8, 110);
          if (game.s.eaten >= nextCall) { say.push(`${game.s.eaten} tiles. Length ${game.s.body.length}.`); nextCall += 5; }
        } else if (e === 'win') say.push(`Board full. Score ${game.s.score}.`);
        else { say.push(`${e === 'wall' ? 'You hit the wall.' : 'You bit your tail.'} Game over. Score ${game.s.score}.`); fx.shake(5); }
      }
    },
    aim: () => {},
    dir: (d: Dir, down) => { if (down) game.turn(d); },
    drain: () => say.splice(0, say.length),
    draw: (ctx) => {
      ctx.save();
      fx.applyShake(ctx);
      ctx.fillStyle = 'rgba(20,20,20,0.045)';
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if ((x + y) % 2 === 0) ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
      const f = game.s.food;
      const tile = TILES[game.s.kind % TILES.length]!;
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = COLORS.ink;
      rr(ctx, f.x * CELL + 2, f.y * CELL + 2, CELL - 4, CELL - 4, 3);
      ctx.fillStyle = tile.c;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = COLORS.ink;
      ctx.font = '700 11px "Inter Tight", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tile.t, f.x * CELL + CELL / 2, f.y * CELL + CELL / 2 + 0.5);
      // The head is ink with paper eyes looking ahead, the body is accent green and fades toward the tail.
      const n = game.s.body.length;
      for (let i = n - 1; i >= 0; i--) {
        const c = game.s.body[i]!;
        const inset = i === 0 ? 1.5 : 3;
        rr(ctx, c.x * CELL + inset, c.y * CELL + inset, CELL - inset * 2, CELL - inset * 2, 3);
        ctx.fillStyle = i === 0 ? COLORS.ink : i % 2 === 0 ? COLORS.accent : COLORS.deep;
        ctx.fill();
      }
      const hd = game.s.body[0];
      if (hd) {
        const [ex, ey] = EYE[game.s.dir];
        const cx = hd.x * CELL + CELL / 2, cy = hd.y * CELL + CELL / 2;
        ctx.fillStyle = COLORS.paper;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(cx + ex * 4 + -ey * s * 4.5, cy + ey * 4 + ex * s * 4.5, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      fx.draw(ctx);
      ctx.restore();
    },
  };
};
