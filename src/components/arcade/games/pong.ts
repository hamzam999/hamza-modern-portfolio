import { Fx, COLORS, rr } from '../fx';
import {
  BALL_R, CPU_FACE, FIELD_ACROSS, PADDLE_INSET, PADDLE_T, PLAYER_FACE, WIN_SCORE,
  alongFromScreen, createPong, fieldSize, paddleLength, project, type Orientation,
} from '../pong-engine';
import type { CreateRunner, Dir, RunnerEvent, RunnerPhase } from '../runner';

/** Pong against a simple computer player, first to 7. Upright on phones, sideways everywhere else. */
export const createRunner: CreateRunner = ({ reduced, portrait }) => {
  const o: Orientation = portrait ? 'portrait' : 'landscape';
  const game = createPong({ difficulty: 'normal' });
  const fx = new Fx(reduced);
  const held = new Set<Dir>();
  const size = fieldSize(o);
  const events: RunnerEvent[] = [];

  /** Field-space rectangle from engine ranges. */
  const box = (a0: number, a1: number, l0: number, l1: number) => {
    const p = project(o, l0, a0);
    const q = project(o, l1, a1);
    return { x: Math.min(p.x, q.x), y: Math.min(p.y, q.y), w: Math.abs(q.x - p.x), h: Math.abs(q.y - p.y) };
  };
  const axis = () => {
    let a = 0;
    for (const d of held) a += d === 'up' || d === 'left' ? -1 : 1;
    game.setAxis(a < 0 ? -1 : a > 0 ? 1 : 0);
  };

  return {
    w: size.w,
    h: size.h,
    pad: portrait ? 'lr' : 'ud',
    pointer: 'position',
    hint: `First to ${WIN_SCORE} wins. ${portrait ? 'Drag or use the arrows to slide your paddle at the bottom.' : 'Move the mouse or use the arrow keys, W and S to slide your paddle on the left.'}`,
    phase: (): RunnerPhase => {
      const p = game.s.phase;
      return p === 'idle' ? 'ready' : p === 'paused' ? 'paused' : p === 'over' ? 'over' : 'running';
    },
    score: () => game.s.playerScore,
    extra: () => `CPU ${game.s.cpuScore}`,
    start: () => game.start(),
    pause: () => game.pause(),
    resume: () => game.resume(),
    advance: (dt) => {
      game.advance(dt);
      fx.update(dt);
      for (const e of game.drain()) {
        const b = project(o, game.s.along, game.s.across);
        if (e === 'hit') { events.push({ sfx: 'hit' }); fx.burst(b.x, b.y, COLORS.ink, 4, 80); }
        else if (e === 'point') {
          const mine = game.s.lastScorer === 'player';
          events.push({ sfx: mine ? 'point' : 'life', say: `${mine ? 'Point to you' : 'Point to the computer'}. You ${game.s.playerScore}, computer ${game.s.cpuScore}.` });
          fx.shake(3);
        } else if (e === 'win') {
          const won = game.s.winner === 'player';
          events.push({ sfx: won ? 'win' : 'over', say: won ? `You win ${game.s.playerScore} to ${game.s.cpuScore}.` : `The computer wins ${game.s.cpuScore} to ${game.s.playerScore}.` });
        }
      }
    },
    aim: (x, y) => game.setPlayerAlong(alongFromScreen(o, x, y)),
    dir: (d, down) => { if (down) held.add(d); else held.delete(d); axis(); },
    drain: () => events.splice(0, events.length),
    draw: (ctx) => {
      ctx.save();
      fx.applyShake(ctx);
      // Centre line.
      ctx.strokeStyle = 'rgba(20,19,26,0.28)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      if (portrait) { ctx.moveTo(0, size.h / 2); ctx.lineTo(size.w, size.h / 2); } else { ctx.moveTo(size.w / 2, 0); ctx.lineTo(size.w / 2, size.h); }
      ctx.stroke();
      ctx.setLineDash([]);
      // Paddles: yours is peach, the computer's is white.
      const len = paddleLength(game.cfg);
      const paddles = [
        { r: box(PADDLE_INSET, PLAYER_FACE, game.s.playerAlong - len / 2, game.s.playerAlong + len / 2), c: COLORS.peach },
        { r: box(CPU_FACE, FIELD_ACROSS - PADDLE_INSET, game.s.cpuAlong - len / 2, game.s.cpuAlong + len / 2), c: COLORS.white },
      ];
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = COLORS.ink;
      for (const p of paddles) { rr(ctx, p.r.x, p.r.y, p.r.w, p.r.h, PADDLE_T / 2); ctx.fillStyle = p.c; ctx.fill(); ctx.stroke(); }
      // Ball.
      const b = project(o, game.s.along, game.s.across);
      ctx.beginPath();
      ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.accent;
      ctx.fill();
      ctx.stroke();
      fx.draw(ctx);
      ctx.restore();
    },
  };
};
