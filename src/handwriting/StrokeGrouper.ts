import type { SmartStroke } from '../types';
import { SMART_TEXT_GROUP_GAP_MS } from '../config/gestures';

export interface StrokeGroup {
  strokes: SmartStroke[];
  lastT: number;
}

/**
 * Groups consecutive smart-text strokes into a single "word" whenever they
 * land within `gapMs` of each other, so a recognizer (once connected) sees
 * complete characters/words rather than one stroke at a time.
 */
export class StrokeGrouper {
  private gapMs: number;
  groups: StrokeGroup[] = [];

  constructor(gapMs: number = SMART_TEXT_GROUP_GAP_MS) {
    this.gapMs = gapMs;
  }

  addStroke(stroke: SmartStroke): void {
    if (stroke.points.length === 0) return;
    const firstT = stroke.points[0].t;
    const lastT = stroke.points[stroke.points.length - 1].t;
    const last = this.groups[this.groups.length - 1];

    if (last && firstT - last.lastT < this.gapMs) {
      last.strokes.push(stroke);
      last.lastT = lastT;
    } else {
      this.groups.push({ strokes: [stroke], lastT });
    }
  }

  reset(): void {
    this.groups = [];
  }
}
