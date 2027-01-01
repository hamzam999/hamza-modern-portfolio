import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import '@/content/i18n/en.register';
import { Link } from '@/i18n/router';
import { fmt } from '@/i18n/locales';
import { useLocale, useT } from '@/i18n/react';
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
  const t = useT().arcade;
  const locale = useLocale();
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
  const info = t.games[game.id];
  const leave = useCallback(() => {
    refocus.current = 'reel-pong';
    setPicked('reel-pong');
  }, []);

  return (
    <PageShell eyebrow={t.eyebrow} heading={t.title} urdu={URDU.arcade}>
      <p className="level__body">{t.body}</p>
      {!unlocked && (
        <p className="arcade__banner" data-testid="arcade-early">
          {t.early}
        </p>
      )}
      <div className="arcade__grid">
        <nav className="arcade__picker" aria-labelledby="arcade-picker-t">
          <h2 id="arcade-picker-t" className="arcade__picker-title">{t.pick}</h2>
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
                  <span className="arcade__card-t">{t.games[g.id].title}</span>
                  <span className="arcade__card-b">{t.games[g.id].blurb}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="arcade__main">
          {game.load ? (
            <Suspense fallback={<p className="arcade__loading" role="status">{fmt(t.loading, { name: info.title })}</p>}>
              <ArcadeGameFrame key={`${game.id}-${locale}`} id={game.id} name={info.title} tagline={info.blurb} load={game.load} onExit={leave} />
            </Suspense>
          ) : (
            <ReelPong />
          )}
        </div>
      </div>
      <p className="arcade__links">
        <Link to="/projects">{t.backArchive}</Link>
        <Link to="/">{t.home}</Link>
      </p>
    </PageShell>
  );
}
