import { Bug, Maximize, Minimize, Settings } from 'lucide-react';
import { PenLine } from 'lucide-react';

interface TopbarProps {
  debugMode: boolean;
  onToggleDebug: () => void;
  settingsOpen: boolean;
  onToggleSettings: () => void;
  onToggleFullscreen: () => void;
  isFullscreen: boolean;
}

export function Topbar({ debugMode, onToggleDebug, settingsOpen, onToggleSettings, onToggleFullscreen, isFullscreen }: TopbarProps) {
  return (
    <div className="topbar">
      <div className="brand">
        <span className="brand-mark">
          <PenLine size={14} color="#fff" strokeWidth={2.2} />
        </span>
        Handmark
      </div>
      <div className="topbar-right">
        <button className={`chip-btn ${settingsOpen ? 'active' : ''}`} onClick={onToggleSettings} aria-expanded={settingsOpen}>
          <Settings size={14} />
          Settings
        </button>
        <button className={`chip-btn ${debugMode ? 'active' : ''}`} onClick={onToggleDebug} title="Toggle debug overlay (D)">
          <Bug size={14} />
          Debug
        </button>
        <button className="chip-btn" onClick={onToggleFullscreen} title="Fullscreen (F)">
          {isFullscreen ? <Minimize size={14} /> : <Maximize size={14} />}
          {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
        </button>
      </div>
    </div>
  );
}
