import { Link, useHref, useLocation } from '@/i18n/router';
import { LEVELS } from '@/content/levels';
import { useT } from '@/i18n/react';
import { PROFILE } from '@/content/profile';
import { selectUnlockedArcade, useGame } from '@/game/store';
import { IconClose } from '@/components/icons/Icons';
import { ModalDialog } from './ModalDialog';
import { LanguageSwitcher } from './LanguageSwitcher';
import { SettingsToggles } from './Settings';

interface Props {
  open: boolean;
  onClose: () => void;
  onAfterClose: () => void;
  /** Registers what to do once the dialog has closed (so focus is not stolen back by the trigger). */
  onNavigate: (action: () => void) => void;
  goLevel: (anchor: string) => void;
  navigate: (to: string) => void;
  onOpenPassport: () => void;
}

const isPlain = (e: React.MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/** Menu dialog (plan 5.7): slides down from the top bar with a clip-path. Closes on Escape, link and backdrop. */
export function MenuDialog({ open, onClose, onAfterClose, onNavigate, goLevel, navigate, onOpenPassport }: Props) {
  const { pathname } = useLocation();
  const t = useT();
  const href = useHref();
  const unlocked = useGame(selectUnlockedArcade);
  const arcadeSeen = useGame((s) => s.arcadeSeen);

  const toPage = (to: string) => (e: React.MouseEvent) => {
    if (!isPlain(e)) return;
    e.preventDefault();
    onNavigate(() => navigate(to));
    onClose();
  };

  return (
    <ModalDialog open={open} onClose={onClose} onAfterClose={onAfterClose} labelledBy="menu-title" className="menu">
      <div className="menu__inner">
        <div className="menu__head">
          <h2 id="menu-title" className="menu__title">{t.ui.menu}</h2>
          <button type="button" className="iconbtn" onClick={onClose} aria-label={t.ui.menuClose}>
            <IconClose />
          </button>
        </div>
        <nav aria-label={t.ui.menu} className="menu__nav">
          <ol className="menu__levels">
            {LEVELS.map((l, i) => (
              <li key={l.id}>
                <a
                  className="menu__link"
                  href={pathname === '/' ? `#${l.anchor}` : href(`/#${l.anchor}`)}
                  onClick={(e) => {
                    if (!isPlain(e)) return;
                    e.preventDefault();
                    onNavigate(() => goLevel(l.anchor));
                    onClose();
                  }}
                >
                  <span className="menu__num tabular">0{l.index}</span>
                  {t.levels[i]?.name}
                </a>
              </li>
            ))}
          </ol>
          <ul className="menu__pages">
            <li>
              <Link className="menu__link menu__link--small" to="/projects" onClick={toPage('/projects')}>{t.ui.allProjects}</Link>
            </li>
            <li>
              <Link className="menu__link menu__link--small" to="/arcade" onClick={toPage('/arcade')}>
                {t.ui.arcade} {unlocked && !arcadeSeen && <span className="menu__new">{t.ui.newTag}</span>}
              </Link>
            </li>
            <li>
              <button
                type="button"
                className="menu__link menu__link--small menu__linkbtn"
                aria-haspopup="dialog"
                onClick={() => {
                  onNavigate(onOpenPassport);
                  onClose();
                }}
              >
                {t.ui.passport}
              </button>
            </li>
            <li>
              <Link className="menu__link menu__link--small" to="/interview-framework" onClick={toPage('/interview-framework')}>{t.ui.interview}</Link>
            </li>
            {PROFILE.resumePdf && (
              <li>
                <a className="menu__link menu__link--small" href={PROFILE.resumePdf}>{t.ui.resume}</a>
              </li>
            )}
          </ul>
        </nav>
        <h3 className="menu__sub">{t.ui.settings}</h3>
        <SettingsToggles />
        <h3 className="menu__sub">{t.lang.label}</h3>
        <LanguageSwitcher variant="list" />
      </div>
    </ModalDialog>
  );
}
