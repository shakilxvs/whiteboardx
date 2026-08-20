import type { Point } from '../types';
import { exponentialStep } from '../utils/smoothing';

/**
 * Exponential smoothing for the fingertip cursor. Balances precision against
 * responsiveness: too much smoothing and writing feels delayed, too little
 * and jittery landmark noise shows up as a shaky line.
 */
export class PointSmoother {
  private alpha: number;
  private current: Point | null = null;

  constructor(alpha = 0.5) {
    this.alpha = alpha;
  }

  setAlpha(alpha: number): void {
    this.alpha = alpha;
  }

  push(x: number, y: number): Point {
    if (!this.current) {
      this.current = { x, y };
      return this.current;
    }
    this.current = {
      x: exponentialStep(this.current.x, x, this.alpha),
      y: exponentialStep(this.current.y, y, this.alpha),
    };
    return this.current;
  }

  reset(): void {
    this.current = null;
  }
}
