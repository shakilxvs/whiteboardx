import type { CanvasSize, Point, SmartStroke, Stroke, TimedPoint } from '../types';
import { clearCanvas, drawLineSegment, drawSmartInk, drawStroke, fitCanvasToContainer } from './CanvasRenderer';
import { dist } from '../utils/geometry';

const INK_COLOR = '#20242b';
const SMART_INK_COLOR = '#b8822f';

/**
 * Owns the whiteboard's stroke history and drives both the persistent board
 * canvas and the ephemeral smart-text ink canvas. Undo/redo/clear operate on
 * vector stroke data (not raw pixels) so the "intelligent eraser" can remove
 * just the segment under the cursor and leave the rest of a stroke intact.
 */
export class StrokeEngine {
  private board: HTMLCanvasElement;
  private ink: HTMLCanvasElement;
  private boardCtx: CanvasRenderingContext2D;
  private inkCtx: CanvasRenderingContext2D;
  private size: CanvasSize = { width: 0, height: 0 };

  strokes: Stroke[] = [];
  private redoStack: Stroke[] = [];
  private currentStroke: Stroke | null = null;

  smartInk: SmartStroke[] = [];
  private currentSmartStroke: SmartStroke | null = null;

  penWidth: number;
  eraserWidth: number;

  private onHistoryChange: (() => void) | null = null;

  constructor(board: HTMLCanvasElement, ink: HTMLCanvasElement, penWidth: number, eraserWidth: number) {
    this.board = board;
    this.ink = ink;
    this.boardCtx = board.getContext('2d')!;
    this.inkCtx = ink.getContext('2d')!;
    this.penWidth = penWidth;
    this.eraserWidth = eraserWidth;
  }

  setHistoryListener(cb: (() => void) | null): void {
    this.onHistoryChange = cb;
  }
  private notify(): void {
    this.onHistoryChange?.();
  }

  resize(): void {
    this.size = fitCanvasToContainer(this.board);
    fitCanvasToContainer(this.ink);
    this.redrawBoard();
    this.redrawInk();
  }

  get displaySize(): CanvasSize {
    return this.size;
  }

  get canUndo(): boolean {
    return this.strokes.length > 0;
  }
  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  // ---------------------------------------------------------------- pen ---
  beginPenStroke(x: number, y: number): void {
    this.currentStroke = { tool: 'pen', width: this.penWidth, color: INK_COLOR, points: [{ x, y }] };
    this.redoStack = [];
  }

  extendPenStroke(x: number, y: number): void {
    if (!this.currentStroke) return;
    const pts = this.currentStroke.points;
    const prev = pts[pts.length - 1];
    pts.push({ x, y });
    drawLineSegment(this.boardCtx, prev, { x, y }, this.currentStroke.color, this.currentStroke.width);
  }

  endPenStroke(): void {
    if (!this.currentStroke) return;
    if (this.currentStroke.points.length === 1) {
      drawStroke(this.boardCtx, this.currentStroke);
    }
    this.strokes.push(this.currentStroke);
    this.currentStroke = null;
    this.notify();
  }

  // ------------------------------------------------------------ eraser ---
  /**
   * "Intelligent" erase: removes only the points of committed strokes that
   * fall within the eraser radius, splitting a stroke into surviving
   * sub-segments rather than wiping a raw rectangle of pixels.
   */
  eraseAt(x: number, y: number): boolean {
    const r = this.eraserWidth / 2;
    const cursor: Point = { x, y };
    let changed = false;
    const next: Stroke[] = [];

    for (const stroke of this.strokes) {
      const segments: Point[][] = [[]];
      for (const p of stroke.points) {
        if (dist(p, cursor) <= r) {
          changed = true;
          if (segments[segments.length - 1].length) segments.push([]);
        } else {
          segments[segments.length - 1].push(p);
        }
      }
      for (const seg of segments) {
        if (seg.length >= 1) next.push({ ...stroke, points: seg });
      }
    }

    if (changed) {
      this.strokes = next;
      this.redoStack = [];
      this.redrawBoard();
      this.notify();
    }
    return changed;
  }

  // --------------------------------------------------------- history -----
  undo(): void {
    if (!this.strokes.length) return;
    this.redoStack.push(this.strokes.pop()!);
    this.redrawBoard();
    this.notify();
  }

  redo(): void {
    if (!this.redoStack.length) return;
    this.strokes.push(this.redoStack.pop()!);
    this.redrawBoard();
    this.notify();
  }

  clear(): void {
    this.strokes = [];
    this.redoStack = [];
    this.redrawBoard();
    this.notify();
  }

  private redrawBoard(): void {
    clearCanvas(this.boardCtx, this.size);
    for (const stroke of this.strokes) drawStroke(this.boardCtx, stroke);
  }

  // ------------------------------------------------------- smart text ----
  beginSmartStroke(x: number, y: number): void {
    this.currentSmartStroke = { points: [{ x, y, t: performance.now() }] };
  }

  extendSmartStroke(x: number, y: number): void {
    if (!this.currentSmartStroke) return;
    this.currentSmartStroke.points.push({ x, y, t: performance.now() });
    this.redrawInk();
  }

  /** Returns the completed stroke (for grouping/recognition) or null if it was too short. */
  endSmartStroke(): SmartStroke | null {
    const s = this.currentSmartStroke;
    this.currentSmartStroke = null;
    if (s && s.points.length > 1) {
      this.smartInk.push(s);
      this.redrawInk();
      return s;
    }
    this.redrawInk();
    return null;
  }

  private redrawInk(): void {
    clearCanvas(this.inkCtx, this.size);
    const all = this.currentSmartStroke ? [...this.smartInk, this.currentSmartStroke] : this.smartInk;
    drawSmartInk(this.inkCtx, all, SMART_INK_COLOR, 3);
  }

  clearSmartInk(): void {
    this.smartInk = [];
    this.currentSmartStroke = null;
    this.redrawInk();
  }

  /** Bakes the raw (unrecognized) ink permanently onto the board. Used while
   *  handwriting recognition is not yet connected, so nothing the user wrote is lost. */
  commitSmartInkToBoard(): void {
    for (const s of this.smartInk) {
      const points: Point[] = s.points.map((p: TimedPoint) => ({ x: p.x, y: p.y }));
      this.strokes.push({ tool: 'pen', width: 3, color: SMART_INK_COLOR, points });
    }
    this.redrawBoard();
    this.clearSmartInk();
    this.notify();
  }
}
