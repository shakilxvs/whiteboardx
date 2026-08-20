import { useEffect } from 'react';
import type { ToolType } from '../types';

interface UseKeyboardShortcutsOptions {
  onSetTool: (tool: ToolType) => void;
  onClearToolOverride: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleFullscreen: () => void;
  onClear: () => void;
  onToggleDebug: () => void;
  enabled: boolean;
}

/**
 * P -> Pen, E -> Eraser, T -> Smart Text, Ctrl/Cmd+Z -> Undo,
 * Ctrl/Cmd+Shift+Z -> Redo, F -> Fullscreen, C -> Clear, D -> Debug overlay,
 * Escape -> release manual tool override.
 */
export function useKeyboardShortcuts(opts: UseKeyboardShortcutsOptions): void {
  const { onSetTool, onClearToolOverride, onUndo, onRedo, onToggleFullscreen, onClear, onToggleDebug, enabled } = opts;

  useEffect(() => {
    if (!enabled) return;

    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) return;

      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === 'z' && e.shiftKey) {
        e.preventDefault();
        onRedo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault();
        onUndo();
        return;
      }
      switch (key) {
        case 'p':
          onSetTool('pen');
          break;
        case 'e':
          onSetTool('eraser');
          break;
        case 't':
          onSetTool('smarttext');
          break;
        case 'f':
          onToggleFullscreen();
          break;
        case 'c':
          onClear();
          break;
        case 'd':
          onToggleDebug();
          break;
        case 'escape':
          onClearToolOverride();
          break;
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [enabled, onSetTool, onClearToolOverride, onUndo, onRedo, onToggleFullscreen, onClear, onToggleDebug]);
}
