import {
  BALL_R, BRICK_H, BRICK_W, H, LIVES, PADDLE_H, PADDLE_W, PADDLE_Y, W, createBricks, type Bug,
} from '../brick-engine';
import { Fx, COLORS, rr } from '../fx';
import type { CreateRunner, Dir, RunnerEvent, RunnerPhase } from '../runner';

const TONES = [COLORS.white, COLORS.peach, COLORS.blue, COLORS.mint, COLORS.lilac];

/** A bug: rounded shell, two eyes, antennae and legs. The top row has a tough shell that cracks on the first hit. */
function drawBug(ctx: CanvasRenderingContext2D, b: Bug, t: number): void {
  const { x, y } = b;
  const w = BRICK_W, h = BRICK_H;
  const tough = b.maxHp === 2;
  const wob = Math.sin(t * 6 + b.col * 1.7 + b.row) * 1.2;
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  // Legs and antennae first, so the shell sits on top.
  for (const k of [0.25, 0.5, 0.75]) {
    ctx.moveTo(x + w * k, y + h - 3); ctx.lineTo(x + w * k + (k - 0.5) * 6, y + h + 1.5 + (k === 0.5 ? 0 : wob * 0.4));
    ctx.moveTo(x + w * k, y + 3); ctx.lineTo(x + w * k + (k - 0.5) * 6, y - 0.5);
  }
  ctx.moveTo(x + w * 0.4, y + 2); ctx.lineTo(x + w * 0.34, y - 2.5 + wob * 0.3);
  ctx.moveTo(x + w * 0.6, y + 2); ctx.lineTo(x + w * 0.66, y - 2.5 - wob * 0.3);
  ctx.stroke();
  rr(ctx, x + 1, y + 2, w - 2, h - 5, 6);
  ctx.fillStyle = tough && b.hp === 2 ? '#f6a08f' : tough ? COLORS.peach : TONES[b.row % TONES.length]!;
  ctx.fill();
  ctx.lineWidth = tough ? 2.25 : 1.75;
  ctx.stroke();
  // Eyes.
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath();
  ctx.arc(x + w * 0.38, y + h * 0.47, 1.8, 0, Math.PI * 2);
  ctx.arc(x + w * 0.62, y + h * 0.47, 1.8, 0, Math.PI * 2);
  ctx.fill();
  if (tough) {
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    if (b.hp === 2) { ctx.moveTo(x + 5, y + 5); ctx.lineTo(x + w - 5, y + 5); } else { ctx.moveTo(x + 8, y + 3); ctx.lineTo(x + 14, y + 8); ctx.lineTo(x + 11, y + 13); ctx.moveTo(x + 28, y + 3); ctx.lineTo(x + 24, y + 9); }
    ctx.stroke();
  }
}

/** Brick Breaker: bounce the ball off your paddle to squash a wall of bugs. Three lives, and the ball speeds up. */
export const createRunner: CreateRunner = ({ reduced }) => {
  const game = createBricks();
  const fx = new Fx(reduced);
  const held = new Set<Dir>();
  const events: RunnerEvent[] = [];
  let clock = 0;
  let nextCall = 100;

  return {
    w: W,
    h: H,
    pad: 'lr',
    pointer: 'position',
    hint: 'Slide the paddle with the mouse, your finger or the arrow keys. Squash every bug. Tough ones take two hits.',
    phase: (): RunnerPhase => {
      const p = game.s.phase;
      return p === 'idle' ? 'ready' : p === 'paused' ? 'paused' : p === 'over' ? 'over' : 'running';
    },
    score: () => game.s.score,
    extra: () => `Lives ${Math.max(0, game.s.lives)} of ${LIVES}, wave ${game.s.wave}`,
    start: () => { nextCall = 100; game.start(); },
    pause: () => game.pause(),
    resume: () => game.resume(),
    advance: (dt) => {
      clock += dt;
      game.advance(dt);
      fx.update(dt);
      for (const e of game.drain()) {
        if (e === 'paddle' || e === 'wall') events.push({ sfx: 'hit' });
        else if (e === 'hit') { events.push({ sfx: 'hit' }); fx.burst(game.s.x, game.s.y, COLORS.ink, 4, 70); }
        else if (e === 'squash') { events.push({ sfx: 'point' }); fx.burst(game.s.x, game.s.y, '#7bbf8e', 9, 130); }
        else if (e === 'life') { events.push({ sfx: 'life', say: `Ball lost. ${game.s.lives} ${game.s.lives === 1 ? 'life' : 'lives'} left.` }); fx.shake(5); }
        else if (e === 'wave') events.push({ sfx: 'win', say: `Wave cleared. Wave ${game.s.wave} starts faster.` });
        else if (e === 'over') events.push({ sfx: 'over', say: `Game over. Score ${game.s.score}.` });
      }
      if (game.s.score >= nextCall && game.s.phase !== 'over') { events.push({ say: `Score ${game.s.score}.` }); nextCall = (Math.floor(game.s.score / 100) + 1) * 100; }
    },
    aim: (x) => game.setPaddle(x),
    dir: (d, down) => {
      if (d !== 'left' && d !== 'right') return;
      if (down) held.add(d); else held.delete(d);
      const a = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
      game.setAxis(a < 0 ? -1 : a > 0 ? 1 : 0);
    },
    drain: () => events.splice(0, events.length),
    draw: (ctx) => {
      ctx.save();
      fx.applyShake(ctx);
      for (const b of game.s.bugs) drawBug(ctx, b, reduced ? 0 : clock);
      // Paddle.
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = COLORS.ink;
      rr(ctx, game.s.paddleX - PADDLE_W / 2, PADDLE_Y, PADDLE_W, PADDLE_H, 5);
      ctx.fillStyle = COLORS.ink;
      ctx.fill();
      // Ball.
      ctx.beginPath();
      ctx.arc(game.s.x, game.s.y, BALL_R, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.accent;
      ctx.fill();
      ctx.stroke();
      fx.draw(ctx);
      ctx.restore();
    },
  };
};
