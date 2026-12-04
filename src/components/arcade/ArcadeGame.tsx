import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import '@/content/i18n/en.register';
import { Button } from '@/components/ui/Button';
import { fmt } from '@/i18n/locales';
import { useT } from '@/i18n/react';
import { prefersReducedMotion } from '@/lib/motion';
import { readBest, saveBest } from './best';
import { COLORS } from './fx';
import type { Dir, GameModule, Runner, RunnerPhase } from './runner';

interface Props {
  id: string;
  name: string;
  tagline: string;
  load: () => Promise<GameModule>;
  /** Escape and the Back button. */
  onExit: () => void;
}

const KEYS: Record<string, Dir> = {
  ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
  ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down',
};
const PAD: Record<Runner['pad'], { d: Dir; glyph: string }[]> = {
  lr: [{ d: 'left', glyph: '←' }, { d: 'right', glyph: '→' }],
  dpad: [{ d: 'up', glyph: '↑' }, { d: 'left', glyph: '←' }, { d: 'down', glyph: '↓' }, { d: 'right', glyph: '→' }],
};
const SWIPE_PX = 22;
const isControl = (t: EventTarget | null): boolean => t instanceof Element && t.closest('button, a, input, select, textarea') !== null;

/**
 * Shared frame for Brick Breaker, Snake and Dodge (lazy chunk): canvas, scoreboard, Start/Pause/Restart, touch pad and a
 * polite status line. The rAF loop runs only while a game is running, pauses on a hidden tab, window blur, a scrolled-away
 * board or an open dialog, and is cancelled on unmount. Escape leaves the game. Sound stays off.
 */
export default function ArcadeGame({ id, name, tagline, load, onExit }: Props) {
  const uid = useId();
  const ta = useT().arcade;
  const k = ta.frame;
  const kRef = useRef(k);
  kRef.current = k;
  const taRef = useRef(ta);
  taRef.current = ta;
  const [mod, setMod] = useState<GameModule | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    load().then((m) => { if (live) setMod(m); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [load]);

  const runner = useRef<Runner | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const phaseRef = useRef<RunnerPhase>('ready');
  const bestRef = useRef(0);
  const held = useRef(new Set<Dir>());
  const origin = useRef<{ x: number; y: number } | null>(null);
  const [version, setVersion] = useState(0);
  const [phase, setPhaseState] = useState<RunnerPhase>('ready');
  const [score, setScore] = useState(0);
  const [extra, setExtra] = useState('');
  const [best, setBest] = useState(0);
  const [status, setStatus] = useState('');
  const [fresh, setFresh] = useState(false);
  const setPhase = (p: RunnerPhase) => { phaseRef.current = p; setPhaseState(p); };

  const make = useCallback(() => {
    if (!mod) return null;
    const r = mod.createRunner({ reduced: prefersReducedMotion(), t: taRef.current });
    runner.current = r;
    return r;
  }, [mod]);

  useEffect(() => {
    if (!mod) return;
    const r = make();
    if (!r) return;
    bestRef.current = readBest(id);
    setBest(bestRef.current);
    setExtra(r.extra());
    setVersion((v) => v + 1);
  }, [mod, make, id]);

  const draw = useCallback(() => {
    const c = canvasRef.current;
    const r = runner.current;
    const ctx = c?.getContext('2d');
    if (!c || !r || !ctx || c.width === 0) return;
    ctx.setTransform(c.width / r.w, 0, 0, c.height / r.h, 0, 0);
    ctx.fillStyle = COLORS.paper;
    ctx.fillRect(0, 0, r.w, r.h);
    r.draw(ctx);
    ctx.setTransform(c.width / r.w, 0, 0, c.height / r.h, 0, 0);
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, r.w - 1, r.h - 1);
    const p = phaseRef.current;
    if (p !== 'running') {
      const over = p === 'over';
      const kk = kRef.current;
      const lines = p === 'ready' ? [name, kk.bannerReady] : p === 'paused' ? kk.bannerPaused : [kk.bannerOver[0] ?? '', fmt(kk.bannerOver[1] ?? '', { n: r.score() })];
      const cw = Math.min(r.w - 32, 260), ch = 80;
      ctx.fillStyle = COLORS.paper;
      ctx.fillRect((r.w - cw) / 2, (r.h - ch) / 2, cw, ch);
      ctx.strokeStyle = over ? COLORS.vermilion : COLORS.ink;
      ctx.lineWidth = 1.5;
      ctx.strokeRect((r.w - cw) / 2 + 0.5, (r.h - ch) / 2 + 0.5, cw - 1, ch - 1);
      ctx.fillStyle = COLORS.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.font = '600 24px "Inter Tight", system-ui, sans-serif';
      ctx.fillText(lines[0] ?? '', r.w / 2, r.h / 2 - 4);
      ctx.font = '500 12px "Inter Tight", system-ui, sans-serif';
      ctx.fillText(lines[1] ?? '', r.w / 2, r.h / 2 + 18);
    }
  }, [name]);

  const flush = useCallback(() => {
    const r = runner.current;
    if (!r) return;
    const said = r.drain();
    if (said.length) setStatus(said[said.length - 1] ?? '');
    setScore(r.score());
    setExtra(r.extra());
    const p = r.phase();
    if (p !== phaseRef.current) {
      setPhase(p);
      if (p === 'over') {
        const before = bestRef.current;
        bestRef.current = saveBest(id, r.score());
        setBest(bestRef.current);
        if (r.score() > before && r.score() > 0) { setFresh(true); setStatus((s) => `${s}${kRef.current.newBestSay}`); }
      }
    }
  }, [id]);

  // Canvas size follows its box; the backing store follows devicePixelRatio (capped at 2).
  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !mod) return;
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = c.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      draw();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(c);
    return () => ro.disconnect();
  }, [draw, mod, version]);

  // The loop: only while running.
  useEffect(() => {
    draw();
    if (phase !== 'running') return;
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const r = runner.current;
      if (!r) return;
      r.advance(dt);
      flush();
      draw();
      if (r.phase() === 'running') raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase, version, draw, flush]);

  // Pause rules: hidden tab, window blur, board scrolled away, any dialog open.
  useEffect(() => {
    const pauseIfRunning = (why: string) => {
      const r = runner.current;
      if (!r || phaseRef.current !== 'running') return;
      r.pause();
      setPhase(r.phase());
      setStatus(fmt(kRef.current.pausedWhy, { why }));
    };
    const onVis = () => { if (document.hidden) pauseIfRunning(kRef.current.whyHidden); };
    const onBlur = () => pauseIfRunning(kRef.current.whyBlur);
    const c = canvasRef.current;
    const io = c ? new IntersectionObserver(() => {
      const b = c.getBoundingClientRect();
      const ratio = b.height > 0 ? Math.max(0, Math.min(b.bottom, window.innerHeight) - Math.max(b.top, 0)) / b.height : 1;
      if (ratio < 0.5) pauseIfRunning(kRef.current.whyAway);
    }, { threshold: [0, 0.5, 1] }) : null;
    if (c) io?.observe(c);
    const mo = new MutationObserver(() => { if (document.querySelector('dialog[open]')) pauseIfRunning(kRef.current.whyDialog); });
    mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', onBlur);
      io?.disconnect();
      mo.disconnect();
    };
  }, [mod]);

  useEffect(() => () => { runner.current?.pause(); }, []);

  const focusBoard = () => canvasRef.current?.focus({ preventScroll: true });
  const reset = () => {
    held.current.clear();
    make();
    setVersion((v) => v + 1);
    setScore(0);
    setFresh(false);
    setExtra(runner.current?.extra() ?? '');
  };
  const begin = () => {
    const c = canvasRef.current;
    if (c) {
      const b = c.getBoundingClientRect();
      const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topbar-h')) || 56;
      if (b.top < top || b.bottom > window.innerHeight) c.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
    }
    if (phaseRef.current === 'over') reset();
    const r = runner.current;
    if (!r) return;
    r.start();
    setPhase(r.phase());
    setStatus(fmt(k.started, { name }));
    focusBoard();
  };
  const restart = () => {
    reset();
    const r = runner.current;
    if (!r) return;
    r.start();
    setPhase(r.phase());
    setStatus(fmt(k.restarted, { name }));
    focusBoard();
  };
  const togglePause = () => {
    const r = runner.current;
    if (!r) return;
    const p = phaseRef.current;
    if (p === 'running') { r.pause(); setPhase(r.phase()); setStatus(k.paused); }
    else if (p === 'paused') { r.resume(); setPhase(r.phase()); setStatus(k.resumed); focusBoard(); }
    else begin();
  };
  const primary = () => (phaseRef.current === 'ready' || phaseRef.current === 'over' ? begin() : togglePause());

  const releaseAll = () => { for (const d of held.current) runner.current?.dir(d, false); held.current.clear(); };
  const onKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { e.preventDefault(); onExit(); return; }
    if (e.key === 'p' || e.key === 'P') { e.preventDefault(); if (!e.repeat) togglePause(); return; }
    if (e.key === ' ' || e.key === 'Enter') {
      if (isControl(e.target)) return; // a focused button keeps its own Space and Enter
      e.preventDefault();
      if (!e.repeat) primary();
      return;
    }
    const d = KEYS[e.key];
    if (!d || phaseRef.current !== 'running' || isControl(e.target)) return;
    e.preventDefault();
    if (e.repeat) return;
    held.current.add(d);
    runner.current?.dir(d, true);
  };
  const onKeyUp = (e: ReactKeyboardEvent<HTMLElement>) => {
    const d = KEYS[e.key];
    if (!d) return;
    held.current.delete(d);
    runner.current?.dir(d, false);
  };

  const field = (e: ReactPointerEvent<HTMLCanvasElement>, r: Runner): [number, number] => {
    const b = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - b.left) / b.width) * r.w, ((e.clientY - b.top) / b.height) * r.h];
  };
  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const r = runner.current;
    if (!r) return;
    if (phaseRef.current !== 'running') { primary(); return; }
    if (e.pointerType !== 'mouse') e.currentTarget.setPointerCapture(e.pointerId);
    origin.current = { x: e.clientX, y: e.clientY };
    if (r.pointer === 'position') r.aim(...field(e, r));
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const r = runner.current;
    if (!r || phaseRef.current !== 'running') return;
    if (r.pointer === 'position') { r.aim(...field(e, r)); return; }
    const o = origin.current;
    if (!o || e.buttons === 0) return;
    const dx = e.clientX - o.x, dy = e.clientY - o.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return;
    r.dir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up', true);
    origin.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerEnd = () => { origin.current = null; };

  const padDown = (d: Dir) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (phaseRef.current !== 'running') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    held.current.add(d);
    runner.current?.dir(d, true);
  };
  const padUp = (d: Dir) => () => { held.current.delete(d); runner.current?.dir(d, false); };
  const padKey = (d: Dir) => (e: React.MouseEvent) => {
    if (e.detail !== 0 || phaseRef.current !== 'running') return; // pointer clicks are handled on pointerdown
    runner.current?.dir(d, true);
    window.setTimeout(() => runner.current?.dir(d, false), 160);
  };

  const r = runner.current;
  const label = phase === 'ready' ? k.start : phase === 'running' ? k.pause : phase === 'paused' ? k.resume : k.again;
  const padLabel: Record<Dir, string> = { left: r?.pad === 'lr' ? k.moveLeft : k.left, right: r?.pad === 'lr' ? k.moveRight : k.right, up: k.up, down: k.down };
  const howId = `${uid}-how`;
  return (
    <section className="pong arc" aria-labelledby={`${uid}-title`} data-game={id} onKeyDown={onKeyDown} onKeyUp={onKeyUp} onBlur={releaseAll}>
      <header className="pong__head">
        <h2 id={`${uid}-title`} className="pong__title">{name}</h2>
        <p className="pong__sub">{tagline}</p>
      </header>

      <p className="pong__score arc__hud" data-testid="arc-score">
        <span>{k.score} <b>{score}</b></span>
        <span aria-hidden="true"> · </span>
        <span>{k.best} <b>{Math.max(best, score)}</b></span>
        {extra && <><span aria-hidden="true"> · </span><span>{extra}</span></>}
      </p>
      <p className="sr-only" role="status" aria-live="polite" data-testid="arc-live">{status}</p>

      <div className="pong__stage arc__stage" style={r ? ({ '--ar': r.w / r.h } as React.CSSProperties) : undefined}>
        {failed ? (
          <p className="arc__fail" role="alert">{k.fail}</p>
        ) : (
          <canvas
            ref={canvasRef}
            className="pong__canvas arc__canvas"
            role="img"
            aria-label={r ? fmt(k.field, { name, hint: r.hint }) : fmt(k.fieldLoading, { name })}
            aria-describedby={howId}
            tabIndex={0}
            data-phase={phase}
            data-game={id}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
          />
        )}
      </div>

      <p className="pong__result" aria-hidden={fresh ? undefined : true}>{fresh ? k.newBest : ''}</p>

      {r && (
        <div className="arc__pad" data-pad={r.pad} role="group" aria-label={k.touch}>
          {PAD[r.pad].map((p) => (
            <button
              key={p.d}
              type="button"
              className={`arc__padb arc__padb--${p.d}`}
              aria-label={padLabel[p.d]}
              onPointerDown={padDown(p.d)}
              onPointerUp={padUp(p.d)}
              onPointerCancel={padUp(p.d)}
              onLostPointerCapture={padUp(p.d)}
              onClick={padKey(p.d)}
            >
              <span aria-hidden="true">{p.glyph}</span>
            </button>
          ))}
        </div>
      )}

      <div className="pong__controls">
        <Button className="pong__main" onClick={primary} disabled={!r} data-testid="arc-main">{label}</Button>
        <Button variant="secondary" onClick={restart} disabled={!r} data-testid="arc-restart">{k.restart}</Button>
        <Button variant="ghost" onClick={onExit} data-testid="arc-back">{k.back}</Button>
      </div>

      <p id={howId} className="pong__how">
        <strong>{k.howTitle}</strong> {r?.hint ?? k.loadingHint}{k.howTail}
      </p>
    </section>
  );
}
