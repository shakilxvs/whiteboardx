import { useCallback, useEffect, useRef, useState } from 'react';
import { StrokeEngine } from '../drawing/StrokeEngine';
import { DEFAULT_ERASER_WIDTH, DEFAULT_PEN_WIDTH } from '../config/gestures';

interface UseWhiteboardResult {
  strokeEngineRef: React.RefObject<StrokeEngine | null>;
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  clear: () => void;
  penWidth: number;
  setPenWidth: (w: number) => void;
  eraserWidth: number;
  setEraserWidth: (w: number) => void;
}

/**
 * Bridges the imperative StrokeEngine (which draws every frame via refs, not
 * React state — see performance notes in useGestureControl) to the small
 * slice of state the toolbar UI actually needs to re-render for: whether
 * undo/redo are currently available, and the pen/eraser size settings.
 */
export function useWhiteboard(
  boardCanvasRef: React.RefObject<HTMLCanvasElement | null>,
  inkCanvasRef: React.RefObject<HTMLCanvasElement | null>,
): UseWhiteboardResult {
  const strokeEngineRef = useRef<StrokeEngine | null>(null);
  const [historyVersion, setHistoryVersion] = useState(0);
  const [penWidth, setPenWidthState] = useState(DEFAULT_PEN_WIDTH);
  const [eraserWidth, setEraserWidthState] = useState(DEFAULT_ERASER_WIDTH);

  useEffect(() => {
    if (!boardCanvasRef.current || !inkCanvasRef.current) return;
    const engine = new StrokeEngine(boardCanvasRef.current, inkCanvasRef.current, penWidth, eraserWidth);
    engine.setHistoryListener(() => setHistoryVersion((v) => v + 1));
    strokeEngineRef.current = engine;
    engine.resize();

    const onResize = () => engine.resize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      engine.setHistoryListener(null);
      strokeEngineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardCanvasRef, inkCanvasRef]);

  const setPenWidth = useCallback((w: number) => {
    setPenWidthState(w);
    if (strokeEngineRef.current) strokeEngineRef.current.penWidth = w;
  }, []);

  const setEraserWidth = useCallback((w: number) => {
    setEraserWidthState(w);
    if (strokeEngineRef.current) strokeEngineRef.current.eraserWidth = w;
  }, []);

  const undo = useCallback(() => strokeEngineRef.current?.undo(), []);
  const redo = useCallback(() => strokeEngineRef.current?.redo(), []);
  const clear = useCallback(() => strokeEngineRef.current?.clear(), []);

  return {
    strokeEngineRef,
    canUndo: !!strokeEngineRef.current?.canUndo && historyVersion >= 0,
    canRedo: !!strokeEngineRef.current?.canRedo && historyVersion >= 0,
    undo,
    redo,
    clear,
    penWidth,
    setPenWidth,
    eraserWidth,
    setEraserWidth,
  };
}
