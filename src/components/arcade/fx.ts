/** Small particle and screen-shake helper shared by the games. With `reduced` it does nothing, so the game still reads the same. */
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; color: string }

export class Fx {
  private parts: Particle[] = [];
  private shakeT = 0;
  private shakeMag = 0;
  constructor(private readonly reduced: boolean, private readonly rng: () => number = Math.random) {}

  burst(x: number, y: number, color: string, n = 8, speed = 120): void {
    if (this.reduced) return;
    for (let i = 0; i < n; i++) {
      const a = this.rng() * Math.PI * 2;
      const v = speed * (0.35 + this.rng() * 0.65);
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.45, max: 0.45, r: 1.5 + this.rng() * 2.5, color });
    }
    if (this.parts.length > 160) this.parts.splice(0, this.parts.length - 160);
  }

  shake(mag = 4, dur = 0.18): void {
    if (this.reduced) return;
    this.shakeMag = mag;
    this.shakeT = dur;
  }

  update(dt: number): void {
    for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt; }
    this.parts = this.parts.filter((p) => p.life > 0);
    if (this.shakeT > 0) this.shakeT -= dt;
  }

  /** Call right after `ctx.save()` at the start of a frame. */
  applyShake(ctx: CanvasRenderingContext2D): void {
    if (this.shakeT <= 0) return;
    const k = this.shakeMag * Math.min(1, this.shakeT / 0.18);
    ctx.translate((this.rng() * 2 - 1) * k, (this.rng() * 2 - 1) * k);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const p of this.parts) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

/** Palette for canvas drawing: the Archive Quest tokens as literals, because a canvas cannot read CSS variables. */
export const COLORS = {
  paper: '#ECE8E0', sheet: '#F3F0EA', ink: '#141414', accent: '#17603F', deep: '#0F4A31', vermilion: '#D9432B',
  moss: '#CFDDD3', tape: '#E2D9C6', rose: '#EFCBC2', sand: '#F6E7B8', slate: '#D5D8DC',
} as const;

/** Rounded rectangle path (Path2D-free, works everywhere). */
export function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}
