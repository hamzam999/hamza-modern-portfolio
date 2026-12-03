import { H, PLAYER_H, PLAYER_W, PLAYER_Y, W, createDodge } from '../dodge-engine';
import { Fx, COLORS, rr } from '../fx';
import type { CreateRunner, Dir, RunnerEvent, RunnerPhase } from '../runner';

const TONES = [COLORS.peach, COLORS.blue, COLORS.mint, COLORS.butter, COLORS.aqua];

/** Dodge: slide left and right under falling blocks. One hit ends the run, and the blocks come faster the longer you last. */
export const createRunner: CreateRunner = ({ reduced }) => {
  const game = createDodge();
  const fx = new Fx(reduced);
  const held = new Set<Dir>();
  const events: RunnerEvent[] = [];
  let nextCall = 10;

  return {
    w: W,
    h: H,
    pad: 'lr',
    pointer: 'position',
    hint: 'Slide left and right with the mouse, your finger or the arrow keys. Stay clear of the blocks as long as you can.',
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
          events.push({ sfx: 'over', say: `Game over after ${game.s.time.toFixed(1)} seconds. Score ${game.s.score}.` });
          fx.burst(game.s.px, PLAYER_Y, COLORS.accent, 16, 170);
          fx.shake(7, 0.25);
        }
      }
      if (game.s.dodged >= nextCall && game.s.phase === 'play') { events.push({ sfx: 'point', say: `${game.s.dodged} blocks dodged. Score ${game.s.score}.` }); nextCall += 10; }
    },
    aim: (x) => game.setPlayer(x),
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
      // Ground line.
      ctx.strokeStyle = 'rgba(20,19,26,0.28)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, PLAYER_Y + PLAYER_H + 8);
      ctx.lineTo(W, PLAYER_Y + PLAYER_H + 8);
      ctx.stroke();
      // Blocks.
      ctx.lineWidth = 2.25;
      ctx.strokeStyle = COLORS.ink;
      for (const b of game.s.blocks) {
        rr(ctx, b.x, b.y, b.w, b.h, 6);
        ctx.fillStyle = b === game.s.hit ? COLORS.accent : TONES[b.tone % TONES.length]!;
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = COLORS.ink;
        ctx.fillRect(b.x + b.w / 2 - 1, b.y + 5, 2, Math.max(4, b.h - 10));
      }
      // Player: a small yellow runner with eyes.
      if (game.s.phase !== 'over') {
        const px = game.s.px - PLAYER_W / 2;
        rr(ctx, px, PLAYER_Y, PLAYER_W, PLAYER_H, 8);
        ctx.fillStyle = COLORS.hi;
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = COLORS.ink;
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
