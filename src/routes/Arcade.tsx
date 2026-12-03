import { useEffect, useRef, useState } from 'react';
import { GameFrame } from '@/components/arcade/GameFrame';
import { readBest } from '@/components/arcade/best';
import { GAMES, type GameInfo } from '@/components/arcade/games';
import { GameIcon } from '@/components/arcade/icons';
import type { CreateRunner } from '@/components/arcade/runner';

interface Open { info: GameInfo; create: CreateRunner }

/** /arcade: a picker of four small games, then one shared frame. Prerendered; every game loads only when picked. */
export default function Arcade() {
  const [open, setOpen] = useState<Open | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [bests, setBests] = useState<Record<string, number>>({});
  const returnTo = useRef<string | null>(null);

  // Best scores come from localStorage, so they are read after hydration and again when the picker comes back.
  useEffect(() => {
    if (open) return;
    setBests(Object.fromEntries(GAMES.map((g) => [g.id, readBest(g.id)])));
    if (returnTo.current) {
      document.getElementById(`arc-play-${returnTo.current}`)?.focus();
      returnTo.current = null;
    }
  }, [open]);

  const pick = (info: GameInfo) => {
    setError('');
    setLoading(info.id);
    info.load().then(
      (m) => { setLoading(null); returnTo.current = info.id; setOpen({ info, create: m.createRunner }); },
      () => { setLoading(null); setError(`Could not load ${info.name}. Check your connection and try again.`); },
    );
  };

  return (
    <main id="main" tabIndex={-1} className="arcade">
      <header className="arcade__head grid grid--cap">
        <h1 className="t-xl arcade__h1">Arcade</h1>
        <p className="t-m arcade__lead">Four small games for a short break. Scores stay in your browser.</p>
      </header>
      {open ? (
        <div className="arcade__game grid grid--cap">
          <GameFrame key={open.info.id} id={open.info.id} name={open.info.name} tone={open.info.tone} create={open.create} onExit={() => setOpen(null)} />
        </div>
      ) : (
        <div className="arcade__picker grid grid--cap">
          <ul className="arc-cards">
            {GAMES.map((g) => (
              <li key={g.id} className="arc-card" data-tone={g.tone}>
                <GameIcon id={g.id} />
                <h2 className="arc-card__name t-l">{g.name}</h2>
                <p className="arc-card__line">{g.line}</p>
                <p className="arc-card__best num">{(bests[g.id] ?? 0) > 0 ? `Best ${bests[g.id]}` : 'No score yet'}</p>
                <button id={`arc-play-${g.id}`} type="button" className="arc-btn arc-btn--primary arc-card__play" disabled={loading !== null} onClick={() => pick(g)}>
                  {loading === g.id ? 'Loading' : `Play ${g.name}`}
                </button>
                <p className="arc-card__nojs">Needs JavaScript to play.</p>
              </li>
            ))}
          </ul>
          <p className="arc-picker__status" role="status" aria-live="polite">{error}</p>
        </div>
      )}
    </main>
  );
}
