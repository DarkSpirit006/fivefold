import { Modal } from '../components/Modal';
import { ChallengeContent } from '../features/challenges/ChallengeContent';
import { ResultContent } from '../features/game/ResultContent';
import { HelpContent } from '../features/help/HelpContent';
import { SettingsContent } from '../features/settings/SettingsContent';
import { StatsContent } from '../features/statistics/StatsContent';
import type { UnlockedAchievements } from '../features/statistics/engine';
import type { Game } from '../features/game/engine/types';
import type { HistoryEntry, PersistedData, Settings } from './types';
import type { PlayerStats } from '../features/statistics/engine';

export type ModalKind =
  | 'help'
  | 'stats'
  | 'settings'
  | 'result'
  | 'challenge'
  | 'confirm-practice'
  | 'confirm-reset'
  | 'confirm-import'
  | null;

interface AppDialogProps {
  modal: ModalKind;
  closing: boolean;
  game: Game;
  settings: Settings;
  stats: PlayerStats;
  achievements: UnlockedAchievements;
  history: HistoryEntry[];
  dailyGames: PersistedData['dailyGames'];
  countdown: string;
  challengeSeed: string;
  challengeDraftKey: number;
  storageWarning: string | null;
  onClose: () => void;
  onSettingsChange: (settings: Partial<Settings>) => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onRequestReset: () => void;
  onReset: () => void;
  onReviewDaily: (date: string) => void;
  onShare: () => void;
  onNewPractice: () => void;
  onNewChallenge: () => void;
  onCreateChallenge: (seed: string, hardMode: boolean) => void;
  onRandomSeed: () => string;
  onConfirmImport: () => void;
}

function getModalCopy(game: Game): Record<Exclude<ModalKind, null>, { title: string; subtitle: string }> {
  const resultSubtitle =
    game.mode === 'daily'
      ? `Daily Challenge #${game.puzzleNumber}`
      : game.mode === 'practice'
        ? 'Practice puzzle'
        : 'Friend challenge';
  return {
    help: { title: 'How to play', subtitle: 'Guess the five-letter word in six tries.' },
    stats: { title: 'Your stats', subtitle: 'Daily and Practice results.' },
    settings: { title: 'Settings', subtitle: 'Game settings and saved progress.' },
    result: { title: game.status === 'won' ? 'Puzzle complete' : 'The word is revealed', subtitle: resultSubtitle },
    challenge: { title: 'Challenge a friend', subtitle: 'Send a friend the same five-letter puzzle.' },
    'confirm-practice': { title: 'Start a new word?', subtitle: 'Your current practice board will be replaced.' },
    'confirm-reset': { title: 'Reset everything?', subtitle: 'This cannot be undone.' },
    'confirm-import': { title: 'Replace your saved data?', subtitle: 'Importing a backup replaces current progress.' },
  };
}

function ConfirmDialogContent({
  kind,
  guessesUsed,
  onClose,
  onConfirm,
}: {
  kind: 'confirm-practice' | 'confirm-reset' | 'confirm-import';
  guessesUsed: number;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (kind === 'confirm-practice') {
    return (
      <>
        <p className="confirm-copy">
          You’ve used {guessesUsed} of 6 guesses on this Practice word. Starting over will replace this board, but your
          stats will stay.
        </p>
        <div className="dialog-footer confirm-actions">
          <button className="button" type="button" onClick={onClose}>
            Keep playing
          </button>
          <button className="button button-primary" type="button" onClick={onConfirm}>
            Start over
          </button>
        </div>
      </>
    );
  }

  if (kind === 'confirm-reset') {
    return (
      <>
        <p className="confirm-copy">
          This clears all games, stats, achievements, and settings from this browser. Export a backup first if you might
          want them later.
        </p>
        <div className="dialog-footer confirm-actions">
          <button className="button" type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="button button-danger" type="button" onClick={onConfirm}>
            Reset everything
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <p className="confirm-copy">
        This backup will replace your current progress and settings. Export your current data first if you want to keep
        it.
      </p>
      <div className="dialog-footer confirm-actions">
        <button className="button" type="button" onClick={onClose}>
          Cancel
        </button>
        <button className="button button-primary" type="button" onClick={onConfirm}>
          Import backup
        </button>
      </div>
    </>
  );
}

function DialogContent({
  modal,
  game,
  settings,
  stats,
  achievements,
  history,
  dailyGames,
  countdown,
  challengeSeed,
  challengeDraftKey,
  storageWarning,
  onSettingsChange,
  onExport,
  onImport,
  onRequestReset,
  onReviewDaily,
  onShare,
  onNewPractice,
  onNewChallenge,
  onCreateChallenge,
  onRandomSeed,
}: Omit<AppDialogProps, 'closing' | 'onClose' | 'onReset' | 'onConfirmImport'>) {
  switch (modal) {
    case 'help':
      return <HelpContent />;
    case 'settings':
      return (
        <SettingsContent
          settings={settings}
          onChange={onSettingsChange}
          onExport={onExport}
          onImport={onImport}
          onReset={onRequestReset}
          storageWarning={storageWarning}
        />
      );
    case 'stats':
      return (
        <StatsContent
          stats={stats}
          achievements={achievements}
          history={history}
          dailyGames={dailyGames}
          onReviewDaily={onReviewDaily}
        />
      );
    case 'result':
      return (
        <ResultContent
          game={game}
          stats={stats}
          countdown={countdown}
          onShare={onShare}
          onNewPractice={onNewPractice}
          onNewChallenge={onNewChallenge}
        />
      );
    case 'challenge':
      return (
        <ChallengeContent
          key={challengeDraftKey}
          initialSeed={challengeSeed}
          hardMode={settings.hardMode}
          onCreate={onCreateChallenge}
          onRandom={onRandomSeed}
        />
      );
    default:
      return null;
  }
}

export function AppDialog({
  modal,
  closing,
  game,
  settings,
  stats,
  achievements,
  history,
  dailyGames,
  countdown,
  challengeSeed,
  challengeDraftKey,
  storageWarning,
  onClose,
  onSettingsChange,
  onExport,
  onImport,
  onRequestReset,
  onReset,
  onReviewDaily,
  onShare,
  onNewPractice,
  onNewChallenge,
  onCreateChallenge,
  onRandomSeed,
  onConfirmImport,
}: AppDialogProps) {
  const copy = modal ? getModalCopy(game)[modal] : { title: 'Fivefold', subtitle: '' };
  const confirmKind =
    modal === 'confirm-practice' || modal === 'confirm-reset' || modal === 'confirm-import' ? modal : null;
  const confirmAction =
    modal === 'confirm-practice' ? onNewPractice : modal === 'confirm-reset' ? onReset : onConfirmImport;

  return (
    <Modal
      open={modal !== null}
      onClose={onClose}
      title={copy.title}
      subtitle={copy.subtitle || undefined}
      wide={modal === 'stats'}
      closing={closing}
      footer={
        modal === 'help' ? (
          <>
            <button className="button button-quiet" type="button" onClick={onClose}>
              Skip tutorial
            </button>
            <button className="button button-primary" type="button" onClick={onClose} autoFocus>
              Start playing
            </button>
          </>
        ) : undefined
      }
    >
      {confirmKind ? (
        <ConfirmDialogContent
          kind={confirmKind}
          guessesUsed={game.guesses.length}
          onClose={onClose}
          onConfirm={confirmAction}
        />
      ) : (
        <DialogContent
          modal={modal}
          game={game}
          settings={settings}
          stats={stats}
          achievements={achievements}
          history={history}
          dailyGames={dailyGames}
          countdown={countdown}
          challengeSeed={challengeSeed}
          challengeDraftKey={challengeDraftKey}
          storageWarning={storageWarning}
          onSettingsChange={onSettingsChange}
          onExport={onExport}
          onImport={onImport}
          onRequestReset={onRequestReset}
          onReviewDaily={onReviewDaily}
          onShare={onShare}
          onNewPractice={onNewPractice}
          onNewChallenge={onNewChallenge}
          onCreateChallenge={onCreateChallenge}
          onRandomSeed={onRandomSeed}
        />
      )}
    </Modal>
  );
}
