import { useEffect, useRef, useState, type CSSProperties } from 'react';
import '@/content/i18n/en.register';
import { GameFrame } from '@/components/arcade/GameFrame';
import { readBest } from '@/components/arcade/best';
import { GAMES, type GameInfo } from '@/components/arcade/games';
import { GameIcon } from '@/components/arcade/icons';
import type { CreateRunner } from '@/components/arcade/runner';
import { fmt } from '@/i18n/locales';
import { useT } from '@/i18n/react';

/** Decorative frame budget per card: a 16.7 ms ruler with ticks and a filled share. No claim is made about the game; `aria-hidden`. */
const FB_USED: Record<string, number> = { pong: 0.28, bricks: 0.46, snake: 0.34, dodge: 0.58 };
function FrameBudget({ used }: { used: number }) {
  return (
    <span className="arc-card__fb" aria-hidden="true" style={{ '--fb': used } as CSSProperties}>
      <i className="arc-card__fbbar" />
      <b className="num">16.7 ms</b>
    </span>
  );
}

interface Open { info: GameInfo; create: CreateRunner }

/** /arcade: a picker of four small games, then one shared frame. Prerendered; every game loads only when picked. */
export default function Arcade() {
  const A = useT().arcade;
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
      () => { setLoading(null); setError(fmt(A.loadError, { name: info.name })); },
    );
  };

  return (
    <main id="main" tabIndex={-1} className="arcade">
      <div className="arcade__band">
        <header className="arcade__head grid grid--cap">
          <h1 className="t-xl arcade__h1">{A.title}</h1>
          <p className="t-m arcade__lead">{A.lead}</p>
        </header>
      </div>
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
                <FrameBudget used={FB_USED[g.id] ?? 0.5} />
                <h2 className="arc-card__name t-l">{g.name}</h2>
                <p className="arc-card__line">{A.games[g.id]}</p>
                <p className="arc-card__best num">{(bests[g.id] ?? 0) > 0 ? fmt(A.best, { n: bests[g.id]! }) : A.noScore}</p>
                <button id={`arc-play-${g.id}`} type="button" className="arc-btn arc-btn--primary arc-card__play" disabled={loading !== null} onClick={() => pick(g)}>
                  {loading === g.id ? A.loading : fmt(A.play, { name: g.name })}
                </button>
                <p className="arc-card__nojs">{A.noJs}</p>
              </li>
            ))}
          </ul>
          <p className="arc-picker__status" role="status" aria-live="polite">{error}</p>
        </div>
      )}
    </main>
  );
}
