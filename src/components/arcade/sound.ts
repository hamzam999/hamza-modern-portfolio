import type { Sfx } from './runner';

/** WebAudio beeps, created only after the visitor turns sound on. No audio files. */
const TONES: Record<Sfx, [number, number, OscillatorType]> = {
  hit: [440, 0.05, 'square'],
  point: [660, 0.09, 'triangle'],
  eat: [520, 0.07, 'triangle'],
  life: [220, 0.18, 'sawtooth'],
  over: [150, 0.35, 'sawtooth'],
  win: [880, 0.25, 'triangle'],
};

let ctx: AudioContext | null = null;

/** Call from the toggle's click handler so the browser allows audio. Returns false when WebAudio is missing. */
export function enableSound(): boolean {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return false;
    ctx ??= new AC();
    void ctx.resume();
    return true;
  } catch {
    return false;
  }
}

export function beep(kind: Sfx): void {
  if (!ctx) return;
  const [freq, len, type] = TONES[kind];
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.06, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + len);
  o.connect(g).connect(ctx.destination);
  o.start();
  o.stop(ctx.currentTime + len + 0.02);
}
