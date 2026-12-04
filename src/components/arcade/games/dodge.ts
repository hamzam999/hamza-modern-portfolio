import { H, PLAYER_H, PLAYER_W, PLAYER_Y, W, createDodge } from '../dodge-engine';
import { Fx, COLORS, rr } from '../fx';
import type { CreateRunner, Dir, RunnerPhase } from '../runner';

const TONES = [COLORS.rose, COLORS.slate, COLORS.moss, COLORS.sand, COLORS.tape];

/** Dodge: slide left and right under falling blocks. One hit ends the run, and the blocks come faster the longer you last. */
export const createRunner: CreateRunner = ({ reduced }) => {
  const game = createDodge();
  const fx = new Fx(reduced);
  const held = new Set<Dir>();
  const say: string[] = [];
  let nextCall = 10;

  return {
    w: W,
    h: H,
    pad: 'lr',
    pointer: 'position',
    hint: 'Slide with the mouse, a finger, or the arrow keys or A and D. One hit ends the run, and the blocks fall faster over time.',
    phase: (): RunnerPhase => {
      const p = game.s.phase;
      return p === 'idle' ? 'ready' : p === 'paused' ? 'paused' : p === 'over' ? 'over' : 'running';
    },
    score: () => game.s.score,
    extra: () => `Time ${game.s.time.toFixed(1)} s`,
    start: () => { nextCall = 10; game.start(); },
    pause: () => game.pause(),
    resume: () => game.resume(),
    advance: (dt) => {
      game.advance(dt);
      fx.update(dt);
      for (const e of game.drain()) {
        if (e === 'over') {
          say.push(`Hit. Game over after ${game.s.time.toFixed(1)} seconds. Score ${game.s.score}.`);
          fx.burst(game.s.px, PLAYER_Y, COLORS.vermilion, 16, 170);
          fx.shake(7, 0.25);
        }
      }
      if (game.s.dodged >= nextCall && game.s.phase === 'play') { say.push(`${game.s.dodged} dodged. Score ${game.s.score}.`); nextCall += 10; }
    },
    aim: (x) => game.setPlayer(x),
    dir: (d, down) => {
      if (d !== 'left' && d !== 'right') return;
      if (down) held.add(d); else held.delete(d);
      const a = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
      game.setAxis(a < 0 ? -1 : a > 0 ? 1 : 0);
    },
    drain: () => say.splice(0, say.length),
    draw: (ctx) => {
      ctx.save();
      fx.applyShake(ctx);
      ctx.strokeStyle = 'rgba(20,20,20,0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, PLAYER_Y + PLAYER_H + 8);
      ctx.lineTo(W, PLAYER_Y + PLAYER_H + 8);
      ctx.stroke();
      ctx.lineWidth = 1.75;
      ctx.strokeStyle = COLORS.ink;
      for (const b of game.s.blocks) {
        rr(ctx, b.x, b.y, b.w, b.h, 3);
        ctx.fillStyle = b === game.s.hit ? COLORS.vermilion : TONES[b.tone % TONES.length]!;
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = COLORS.ink;
        ctx.fillRect(b.x + b.w / 2 - 1, b.y + 5, 2, Math.max(4, b.h - 10));
      }
      if (game.s.phase !== 'over') {
        const px = game.s.px - PLAYER_W / 2;
        rr(ctx, px, PLAYER_Y, PLAYER_W, PLAYER_H, 4);
        ctx.fillStyle = COLORS.accent;
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = COLORS.paper;
        ctx.beginPath();
        ctx.arc(game.s.px - 8, PLAYER_Y + PLAYER_H / 2, 2.2, 0, Math.PI * 2);
        ctx.arc(game.s.px + 8, PLAYER_Y + PLAYER_H / 2, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      fx.draw(ctx);
      ctx.restore();
    },
  };
};
