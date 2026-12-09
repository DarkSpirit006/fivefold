import { BarChart3, CircleHelp, Settings } from 'lucide-react';
import { Logo } from './Logo';

interface HeaderProps {
  onStats: () => void;
  onHelp: () => void;
  onSettings: () => void;
  onHome: () => void;
}

export function Header({ onStats, onHelp, onSettings, onHome }: HeaderProps) {
  return (
    <header className="site-header">
      <button className="brand" type="button" onClick={onHome} aria-label="Fivefold — go to today's daily challenge">
        <Logo className="brand-mark" />
        <span className="brand-copy">
          <span className="brand-name">fivefold</span>
          <span className="brand-tagline">Five letters. Six guesses.</span>
        </span>
      </button>
      <nav className="header-actions" aria-label="Game menu">
        <button className="icon-button" type="button" onClick={onStats} aria-label="Statistics" title="Statistics">
          <BarChart3 aria-hidden="true" />
        </button>
        <button className="icon-button" type="button" onClick={onHelp} aria-label="How to play" title="How to play">
          <CircleHelp aria-hidden="true" />
        </button>
        <button className="icon-button" type="button" onClick={onSettings} aria-label="Settings" title="Settings">
          <Settings aria-hidden="true" />
        </button>
      </nav>
    </header>
  );
}
