import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { URDU } from '@/content/urdu';
import { PageShell } from '@/components/ui/LevelShell';
import ReelPong from '@/components/arcade/ReelPong';
import { GAMES, type ArcadeGame } from '@/components/arcade/games';
import { selectUnlockedArcade, useGame } from '@/game/store';

/** The shared frame of the three extra games: a separate chunk that loads when one of them is picked. */
const ArcadeGameFrame = /* @__PURE__ */ lazy(() => import('@/components/arcade/ArcadeGame'));

type GameId = ArcadeGame['id'];

/** Arcade page: intro, a picker for the four games, the picked game (Reel Pong by default), links back. Text is prerendered; canvases mount on the client. */
export default function Arcade() {
  const unlocked = useGame(selectUnlockedArcade);
  const markSeen = useGame((s) => s.markArcadeSeen);
  const [picked, setPicked] = useState<GameId>('reel-pong');
  const pickers = useRef<Partial<Record<GameId, HTMLButtonElement | null>>>({});
  const refocus = useRef<GameId | null>(null);
  useEffect(() => {
    markSeen();
  }, [markSeen]);
  useEffect(() => {
    if (refocus.current) {
      pickers.current[refocus.current]?.focus({ preventScroll: false });
      refocus.current = null;
    }
  }, [picked]);

  const game = GAMES.find((g) => g.id === picked) ?? GAMES[0]!;
  const leave = useCallback(() => {
    refocus.current = 'reel-pong';
    setPicked('reel-pong');
  }, []);

  return (
    <PageShell eyebrow="ARCADE" heading="Arcade" urdu={URDU.arcade}>
      <p className="level__body">Small games built for this site. Win Reel Pong to earn the arcade stamp.</p>
      {!unlocked && (
        <p className="arcade__banner" data-testid="arcade-early">
          You found the arcade early. Play anyway.
        </p>
      )}
      <div className="arcade__grid">
        <nav className="arcade__picker" aria-labelledby="arcade-picker-t">
          <h2 id="arcade-picker-t" className="arcade__picker-title">Pick a game</h2>
          <ul className="arcade__list">
            {GAMES.map((g) => (
              <li key={g.id}>
                <button
                  type="button"
                  ref={(el) => { pickers.current[g.id] = el; }}
                  className="arcade__card"
                  aria-pressed={picked === g.id}
                  data-game={g.id}
                  onClick={() => setPicked(g.id)}
                  onPointerEnter={() => { void g.load?.(); }}
                  onFocus={() => { void g.load?.(); }}
                >
                  <span className="arcade__card-t">{g.title}</span>
                  <span className="arcade__card-b">{g.blurb}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="arcade__main">
          {game.load ? (
            <Suspense fallback={<p className="arcade__loading" role="status">Loading {game.title}.</p>}>
              <ArcadeGameFrame key={game.id} id={game.id} name={game.title} tagline={game.blurb} load={game.load} onExit={leave} />
            </Suspense>
          ) : (
            <ReelPong />
          )}
        </div>
      </div>
      <p className="arcade__links">
        <Link to="/projects">Back to the archive</Link>
        <Link to="/">Home</Link>
      </p>
    </PageShell>
  );
}
