import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { fmt } from '@/i18n/locales';
import { useT } from '@/i18n/react';
import { readBest, saveBest } from './best';
import type { CreateRunner, Dir, Runner, RunnerPhase } from './runner';
import { beep, enableSound } from './sound';

interface Props {
  id: string;
  name: string;
  tone: string;
  create: CreateRunner;
  onExit: () => void;
}

const KEYS: Record<string, Dir> = {
  ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
  ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down',
};
type PadKey = 'moveLeft' | 'moveRight' | 'moveUp' | 'moveDown' | 'up' | 'down' | 'left' | 'right';
const PAD: Record<Runner['pad'], { d: Dir; label: PadKey; glyph: string }[]> = {
  lr: [{ d: 'left', label: 'moveLeft', glyph: '←' }, { d: 'right', label: 'moveRight', glyph: '→' }],
  ud: [{ d: 'up', label: 'moveUp', glyph: '↑' }, { d: 'down', label: 'moveDown', glyph: '↓' }],
  dpad: [{ d: 'up', label: 'up', glyph: '↑' }, { d: 'left', label: 'left', glyph: '←' }, { d: 'down', label: 'down', glyph: '↓' }, { d: 'right', label: 'right', glyph: '→' }],
};
const SWIPE_PX = 22;

/** Motion off, by the system setting or the footer toggle: the head script leaves `html.motion` unset. */
const reducedMotion = (): boolean => !document.documentElement.classList.contains('motion');
const isControl = (t: EventTarget | null): boolean => t instanceof Element && t.closest('button, a, input, select, textarea') !== null;

/**
 * The shared game frame: canvas, score, Start/Pause/Restart/Back, sound toggle, touch pad and a polite status line.
 * The loop is a requestAnimationFrame owned by this component. It runs only while a game is running, pauses when the
 * tab is hidden or the board scrolls out of view, and is cancelled on unmount. Nothing listens to scroll.
 */
export function GameFrame({ id, name, tone, create, onExit }: Props) {
  const A = useT().arcade;
  const make = useCallback(() => create({ a: A, reduced: reducedMotion(), portrait: matchMedia('(max-width: 640px)').matches }), [create, A]);
  const runner = useRef<Runner | null>(null);
  if (!runner.current) runner.current = make();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const phaseRef = useRef<RunnerPhase>('ready');
  const soundRef = useRef(false);
  const bestRef = useRef(0);
  const [version, setVersion] = useState(0);
  const [phase, setPhaseState] = useState<RunnerPhase>('ready');
  const [score, setScore] = useState(0);
  const [extra, setExtra] = useState(() => runner.current!.extra());
  const [best, setBest] = useState(0);
  const [status, setStatus] = useState('');
  const [sound, setSound] = useState(false);
  const held = useRef(new Set<Dir>());
  const origin = useRef<{ x: number; y: number } | null>(null);

  const setPhase = (p: RunnerPhase) => { phaseRef.current = p; setPhaseState(p); };

  const draw = useCallback(() => {
    const c = canvasRef.current;
    const r = runner.current;
    const ctx = c?.getContext('2d');
    if (!c || !r || !ctx || c.width === 0) return;
    ctx.setTransform(c.width / r.w, 0, 0, c.height / r.h, 0, 0);
    ctx.clearRect(0, 0, r.w, r.h);
    r.draw(ctx);
  }, []);

  /** Pulls events and numbers out of the runner after a step or an input. */
  const flush = useCallback(() => {
    const r = runner.current!;
    for (const e of r.drain()) {
      if (e.say) setStatus(e.say);
      if (e.sfx && soundRef.current) beep(e.sfx);
    }
    setScore(r.score());
    setExtra(r.extra());
    const p = r.phase();
    if (p !== phaseRef.current) {
      setPhase(p);
      if (p === 'over') {
        const before = bestRef.current;
        bestRef.current = saveBest(id, r.score());
        setBest(bestRef.current);
        if (r.score() > before && r.score() > 0) setStatus((s) => `${s}${A.newBest}`);
      }
    }
  }, [id]);

  // Best score and the first look at the board.
  useEffect(() => {
    bestRef.current = readBest(id);
    setBest(bestRef.current);
    headRef.current?.focus();
  }, [id]);

  // Canvas size follows its box; the backing store follows devicePixelRatio (capped at 2).
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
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
  }, [draw, version]);

  // The loop: only while running.
  useEffect(() => {
    if (phase !== 'running') { draw(); return; }
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const r = runner.current!;
      r.advance(dt);
      flush();
      draw();
      if (r.phase() === 'running') raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase, version, draw, flush]);

  // Pause when the tab is hidden or the board leaves the screen.
  useEffect(() => {
    const pauseIfRunning = (why: string) => {
      const r = runner.current!;
      if (phaseRef.current !== 'running') return;
      r.pause();
      setPhase(r.phase());
      setStatus(fmt(A.statusPausedWhy, { why }));
    };
    const onVis = () => { if (document.hidden) pauseIfRunning(A.whyHidden); };
    document.addEventListener('visibilitychange', onVis);
    const c = canvasRef.current;
    const io = c && 'IntersectionObserver' in window ? new IntersectionObserver(([en]) => { if (en && !en.isIntersecting) pauseIfRunning(A.whyOffscreen); }) : null;
    if (c) io?.observe(c);
    return () => { document.removeEventListener('visibilitychange', onVis); io?.disconnect(); };
  }, []);

  // Release any held direction when the frame goes away.
  useEffect(() => () => { runner.current?.pause(); }, []);

  const focusBoard = () => canvasRef.current?.focus({ preventScroll: true });
  const fresh = () => {
    runner.current = make();
    setVersion((v) => v + 1);
    setScore(0);
    setExtra(runner.current.extra());
  };
  const begin = () => {
    if (phaseRef.current === 'over') fresh();
    const r = runner.current!;
    r.start();
    setPhase(r.phase());
    setStatus(fmt(A.started, { name }));
    focusBoard();
  };
  const restart = () => {
    fresh();
    runner.current!.start();
    setPhase(runner.current!.phase());
    setStatus(fmt(A.restarted, { name }));
    focusBoard();
  };
  const togglePause = () => {
    const r = runner.current!;
    const p = phaseRef.current;
    if (p === 'running') { r.pause(); setPhase(r.phase()); setStatus(A.statusPaused); }
    else if (p === 'paused') { r.resume(); setPhase(r.phase()); setStatus(A.statusResumed); focusBoard(); }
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
    if (!d || phaseRef.current !== 'running') return;
    e.preventDefault();
    if (e.repeat) return;
    held.current.add(d);
    runner.current!.dir(d, true);
  };
  const onKeyUp = (e: ReactKeyboardEvent<HTMLElement>) => {
    const d = KEYS[e.key];
    if (!d) return;
    held.current.delete(d);
    runner.current?.dir(d, false);
  };

  const field = (e: ReactPointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = runner.current!;
    const b = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - b.left) / b.width) * r.w, ((e.clientY - b.top) / b.height) * r.h];
  };
  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (phaseRef.current !== 'running') return;
    if (e.pointerType !== 'mouse') e.currentTarget.setPointerCapture(e.pointerId);
    origin.current = { x: e.clientX, y: e.clientY };
    if (runner.current!.pointer === 'position') runner.current!.aim(...field(e));
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const r = runner.current!;
    if (phaseRef.current !== 'running') return;
    if (r.pointer === 'position') { r.aim(...field(e)); return; }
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
    runner.current!.dir(d, true);
  };
  const padUp = (d: Dir) => () => { held.current.delete(d); runner.current?.dir(d, false); };
  const padKey = (d: Dir) => (e: React.MouseEvent) => {
    if (e.detail !== 0 || phaseRef.current !== 'running') return; // pointer clicks are handled on pointerdown
    runner.current!.dir(d, true);
    window.setTimeout(() => runner.current?.dir(d, false), 160);
  };

  const toggleSound = () => {
    const next = !soundRef.current;
    if (next && !enableSound()) { setStatus(A.soundMissing); return; }
    soundRef.current = next;
    setSound(next);
  };

  const r = runner.current!;
  const label = phase === 'ready' ? A.start : phase === 'running' ? A.pause : phase === 'paused' ? A.resume : A.playAgain;
  return (
    <section className="arc-game" data-tone={tone} aria-labelledby={`arc-h-${id}`} onKeyDown={onKeyDown} onKeyUp={onKeyUp} onBlur={releaseAll}>
      <div className="arc-game__top">
        <h2 id={`arc-h-${id}`} ref={headRef} tabIndex={-1} className="arc-game__name">{name}</h2>
        <button type="button" className="arc-btn arc-btn--ghost" onClick={onExit}>
          <span aria-hidden="true" className="arrow">←</span> {A.back}
        </button>
      </div>
      <div className="arc-game__body">
        <div className="arc-stage" data-phase={phase} data-playing={phase === 'running' ? '' : undefined} style={{ '--ar': r.w / r.h } as React.CSSProperties}>
          <canvas
            ref={canvasRef}
            className="arc-canvas"
            role="img"
            aria-label={fmt(A.boardLabel, { name, hint: r.hint })}
            tabIndex={-1}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
          />
          {phase !== 'running' && (
            <div className="arc-over" aria-hidden="true">
              <p className="arc-over__t">{phase === 'ready' ? A.pressStart : phase === 'paused' ? A.paused : A.gameOver}</p>
              {phase === 'over' && <p className="arc-over__s">{fmt(A.scoreN, { n: score })}</p>}
              {phase === 'paused' && <p className="arc-over__s">{A.resumeKeys}</p>}
            </div>
          )}
        </div>
        <div className="arc-side">
          <p className="arc-hud">
            <span className="arc-hud__i"><span className="arc-hud__k">{A.score}</span><b className="arc-hud__v">{score}</b></span>
            <span className="arc-hud__i"><span className="arc-hud__k">{A.bestLabel}</span><b className="arc-hud__v">{Math.max(best, score)}</b></span>
            <span className="arc-hud__x">{extra}</span>
          </p>
          <p className="arc-status" role="status" aria-live="polite">{status}</p>
          <div className="arc-pad" data-pad={r.pad} role="group" aria-label={A.controls}>
            {PAD[r.pad].map((p) => (
              <button
                key={p.d}
                type="button"
                className={`arc-pad__b arc-pad__b--${p.d}`}
                aria-label={A[p.label]}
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
          <div className="arc-bar">
            <button type="button" className="arc-btn arc-btn--primary" onClick={primary}>{label}</button>
            <button type="button" className="arc-btn" onClick={restart}>{A.restart}</button>
            <button type="button" className="arc-btn" aria-pressed={sound} onClick={toggleSound}>{sound ? A.soundOn : A.soundOff}</button>
          </div>
          <p className="arc-hint">{r.hint} {A.hintTail}</p>
        </div>
      </div>
    </section>
  );
}
