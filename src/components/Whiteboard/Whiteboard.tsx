import { forwardRef } from 'react';

interface WhiteboardProps {
  boardCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  inkCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  cursorCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  showEmptyHint: boolean;
}

/** The three stacked canvases: persistent board strokes, ephemeral smart-text
 *  ink, and the top gesture cursor overlay — each owned imperatively by
 *  StrokeEngine/useGestureControl rather than re-rendered by React. */
export const Whiteboard = forwardRef<HTMLDivElement, WhiteboardProps>(function Whiteboard(
  { boardCanvasRef, inkCanvasRef, cursorCanvasRef, showEmptyHint },
  areaRef,
) {
  return (
    <div className="board-area" ref={areaRef}>
      <canvas ref={boardCanvasRef} className="board-canvas" aria-label="Whiteboard drawing surface" />
      <canvas ref={inkCanvasRef} className="ink-canvas" />
      <canvas ref={cursorCanvasRef} className="cursor-canvas" />
      <div className="empty-hint" style={{ opacity: showEmptyHint ? 1 : 0 }}>
        Show your hand to begin
      </div>
    </div>
  );
});
