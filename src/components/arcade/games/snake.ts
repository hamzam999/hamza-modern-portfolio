import { Fx, COLORS, rr } from '../fx';
import { CELL, COLS, H, ROWS, W, createSnake, type SnakeDir } from '../snake-engine';
import type { CreateRunner, Dir, RunnerEvent, RunnerPhase } from '../runner';

/** The tiles to collect: a tech name in two letters on a pastel square (the icon sprite is SVG and awkward on a canvas). */
const TILES: readonly { t: string; c: string }[] = [
  { t: 'Re', c: COLORS.blue }, { t: 'TS', c: COLORS.hi }, { t: 'JS', c: COLORS.butter }, { t: 'Nx', c: COLORS.white },
  { t: '3D', c: COLORS.mint }, { t: 'Sh', c: COLORS.peach }, { t: 'Gl', c: COLORS.lilac }, { t: 'Wp', c: COLORS.cream },
];
const EYE: Record<SnakeDir, [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

/** Snake: steer, collect tech tiles, grow and speed up. Walls and your own tail end the run. */
export const createRunner: CreateRunner = ({ reduced }) => {
  const game = createSnake();
  const fx = new Fx(reduced);
  const events: RunnerEvent[] = [];
  let nextCall = 5;

  return {
    w: W,
    h: H,
    pad: 'dpad',
    pointer: 'swipe',
    hint: 'Steer with the arrow keys, WASD, swipes on the board or the buttons. Collect tiles, avoid walls and your own tail.',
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
          events.push({ sfx: 'eat' });
          fx.burst(h.x * CELL + CELL / 2, h.y * CELL + CELL / 2, TILES[(game.s.eaten + 7) % TILES.length]!.c, 8, 110);
          if (game.s.eaten >= nextCall) { events.push({ say: `${game.s.eaten} tiles collected. Length ${game.s.body.length}.` }); nextCall += 5; }
        } else if (e === 'win') events.push({ sfx: 'win', say: `You filled the board. Score ${game.s.score}.` });
        else { events.push({ sfx: 'over', say: `Game over, you hit ${e === 'wall' ? 'the wall' : 'your tail'}. Score ${game.s.score}.` }); fx.shake(5); }
      }
    },
    aim: () => {},
    dir: (d: Dir, down) => { if (down) game.turn(d); },
    drain: () => events.splice(0, events.length),
    draw: (ctx) => {
      ctx.save();
      fx.applyShake(ctx);
      // Checker board.
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if ((x + y) % 2 === 0) ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
      // Food tile.
      const f = game.s.food;
      const tile = TILES[game.s.kind % TILES.length]!;
      ctx.lineWidth = 2;
      ctx.strokeStyle = COLORS.ink;
      rr(ctx, f.x * CELL + 2, f.y * CELL + 2, CELL - 4, CELL - 4, 6);
      ctx.fillStyle = tile.c;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = COLORS.ink;
      ctx.font = '800 11px Archivo, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tile.t, f.x * CELL + CELL / 2, f.y * CELL + CELL / 2 + 0.5);
      // Snake: the head is ink with cream eyes looking ahead, the body fades toward the tail.
      const n = game.s.body.length;
      for (let i = n - 1; i >= 0; i--) {
        const c = game.s.body[i]!;
        const inset = i === 0 ? 1.5 : 3;
        rr(ctx, c.x * CELL + inset, c.y * CELL + inset, CELL - inset * 2, CELL - inset * 2, 6);
        ctx.fillStyle = i === 0 ? COLORS.ink : i % 2 === 0 ? '#2d2b38' : '#3b3947';
        ctx.fill();
      }
      const hd = game.s.body[0];
      if (hd) {
        const [ex, ey] = EYE[game.s.dir];
        const cx = hd.x * CELL + CELL / 2, cy = hd.y * CELL + CELL / 2;
        ctx.fillStyle = COLORS.cream;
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
