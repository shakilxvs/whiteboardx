import { Eraser, Pen, Redo2, Sparkles, Trash2, Undo2 } from 'lucide-react';
import type { GestureName, ToolType } from '../../types';

interface ToolbarProps {
  effectiveGesture: GestureName;
  manualTool: ToolType | null;
  onSelectTool: (tool: ToolType) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
}

export function Toolbar({ effectiveGesture, manualTool, onSelectTool, canUndo, canRedo, onUndo, onRedo, onClear }: ToolbarProps) {
  const isActive = (tool: ToolType) => manualTool === tool || (!manualTool && effectiveGesture === tool);

  return (
    <div className="toolbar" role="toolbar" aria-label="Whiteboard tools">
      <ToolButton icon={<Pen size={18} />} label="PEN" active={isActive('pen')} onClick={() => onSelectTool('pen')} />
      <ToolButton icon={<Eraser size={18} />} label="ERASER" active={isActive('eraser')} onClick={() => onSelectTool('eraser')} />
      <ToolButton
        icon={<Sparkles size={18} />}
        label="SMART TEXT"
        active={isActive('smarttext')}
        onClick={() => onSelectTool('smarttext')}
      />
      <div className="tool-sep" />
      <ToolButton icon={<Undo2 size={18} />} label="UNDO" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)" />
      <ToolButton icon={<Redo2 size={18} />} label="REDO" onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)" />
      <ToolButton icon={<Trash2 size={18} />} label="CLEAR" onClick={onClear} title="Clear board (C)" />
    </div>
  );
}

function ToolButton({
  icon,
  label,
  active,
  disabled,
  onClick,
  title,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  title?: string;
}) {
  return (
    <button className={`tool-btn ${active ? 'active' : ''}`} onClick={onClick} disabled={disabled} title={title} aria-pressed={!!active}>
      {icon}
      <span>{label}</span>
    </button>
  );
}
