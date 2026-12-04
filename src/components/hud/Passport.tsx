import '@/content/i18n/en.register';
import { useGame } from '@/game/store';
import { clearedLevels, computeXP, isRunComplete, MAX_XP, LEVEL_NUMS, type LevelNum } from '@/game/rules';
import { fmt } from '@/i18n/locales';
import { tpl, useLocale, useT } from '@/i18n/react';
import { IconClose } from '@/components/icons/Icons';
import { Stamp, formatStampDate } from '@/components/ui/Stamp';
import { ModalDialog } from './ModalDialog';
import { ResetProgress, SettingsToggles } from './Settings';

interface Props {
  open: boolean;
  onClose: () => void;
}

/** Passport dialog (plan 7.3): seven stamp slots with text status, total XP, run-complete card, settings, reset. */
export function PassportDialog({ open, onClose }: Props) {
  const t = useT();
  const k = t.passport;
  const locale = useLocale();
  const events = useGame((s) => s.events);
  const xp = useGame((s) => s.xp);
  const play = useGame((s) => s.settings.play);
  const cleared = clearedLevels(events);
  const arcadeWin = events['arcade:pong:win:1'];

  return (
    <ModalDialog open={open} onClose={onClose} labelledBy="passport-title" className="passport">
      <div className="passport__scroll">
        <div className="passport__head">
          <h2 id="passport-title" className="passport__title">{k.title}</h2>
          <button type="button" className="iconbtn" onClick={onClose} aria-label={k.close}>
            <IconClose />
          </button>
        </div>
        <p className="passport__intro">{k.intro}</p>
        <p className="passport__xp">
          {tpl(k.frames, { xp: <span className="tabular">{String(computeXP(events)).padStart(4, '0')}</span>, max: MAX_XP })}
          {!play && <span>{k.playOff}</span>}
          <span className="sr-only">{fmt(k.xpSr, { n: xp })}</span>
        </p>
        {isRunComplete(events) && (
          <div className="passport__done">
            <strong>{k.complete}</strong>{k.completeRest}
          </div>
        )}
        <ul className="passport__slots">
          {LEVEL_NUMS.map((n: LevelNum) => {
            const at = events[`level:${n}:clear`];
            const got = cleared.includes(n);
            return (
              <li key={n} className="passport__slot">
                <div className="passport__stamp" aria-hidden="true">
                  <Stamp level={n} state={got ? 'set' : 'empty'} date={at} />
                </div>
                <p>
                  {fmt(k.slot, { n, name: t.levels[n - 1]?.name ?? '', status: got && at ? fmt(k.cleared, { date: formatStampDate(at, locale) }) : k.notYet })}
                </p>
              </li>
            );
          })}
          <li className="passport__slot">
            <div className="passport__stamp" aria-hidden="true">
              <Stamp level="arcade" state={arcadeWin ? 'set' : 'empty'} date={arcadeWin} />
            </div>
            <p>{fmt(k.arcadeSlot, { status: arcadeWin ? fmt(k.won, { date: formatStampDate(arcadeWin, locale) }) : k.notYet })}</p>
          </li>
        </ul>
        <h3 className="passport__sub">{t.ui.settings}</h3>
        <SettingsToggles />
        <div className="passport__foot">
          <ResetProgress />
        </div>
      </div>
    </ModalDialog>
  );
}
