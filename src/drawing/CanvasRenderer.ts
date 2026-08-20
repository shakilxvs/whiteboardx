import type { CanvasSize, Point, SmartStroke, Stroke } from '../types';

/**
 * Pure rendering helpers. Nothing here owns state — StrokeEngine decides
 * *what* to draw and when; this module only knows *how* to put pixels on a
 * given 2D context. Kept separate so the drawing algorithm (smoothing,
 * undo/redo, intelligent erase) can be tested/reasoned about independently
 * of canvas APIs.
 */

/** Resizes a canvas element to match its container at the current devicePixelRatio,
 *  and returns the CSS-pixel size the context is now scaled to draw in. */
export function fitCanvasToContainer(canvas: HTMLCanvasElement): CanvasSize {
  const rect = canvas.parentElement?.getBoundingClientRect();
  const width = rect?.width ?? canvas.clientWidth;
  const height = rect?.height ?? canvas.clientHeight;
  const dpr = window.devicePixelRatio || 1;

  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  const ctx = canvas.getContext('2d');
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);

  return { width, height };
}

export function clearCanvas(ctx: CanvasRenderingContext2D, size: CanvasSize): void {
  ctx.clearRect(0, 0, size.width, size.height);
}

export function drawStroke(ctx: CanvasRenderingContext2D, stroke: Stroke): void {
  if (stroke.points.length === 0) return;

  if (stroke.points.length === 1) {
    const p = stroke.points[0];
    ctx.beginPath();
    ctx.arc(p.x, p.y, stroke.width / 2, 0, Math.PI * 2);
    ctx.fillStyle = stroke.color;
    ctx.fill();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
  for (let i = 1; i < stroke.points.length; i++) {
    ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
  }
  ctx.strokeStyle = stroke.color;
  ctx.lineWidth = stroke.width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

export function drawLineSegment(ctx: CanvasRenderingContext2D, from: Point, to: Point, color: string, width: number): void {
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

export function drawSmartInk(ctx: CanvasRenderingContext2D, strokes: SmartStroke[], color = '#b8822f', width = 3): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const s of strokes) {
    if (s.points.length < 2) continue;
    ctx.beginPath();
    ctx.moveTo(s.points[0].x, s.points[0].y);
    for (let i = 1; i < s.points.length; i++) ctx.lineTo(s.points[i].x, s.points[i].y);
    ctx.stroke();
  }
}
