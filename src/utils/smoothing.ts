/** Single-step exponential smoothing: moves `prev` toward `next` by `alpha`. */
export function exponentialStep(prev: number, next: number, alpha: number): number {
  return prev + alpha * (next - prev);
}

/** Maps a 0..1 "slider" style responsiveness value to a smoothing alpha.
 *  Higher input = less smoothing = more responsive. */
export function responsivenessToAlpha(responsiveness01: number): number {
  const clamped = Math.max(0, Math.min(1, responsiveness01));
  return 0.15 + clamped * 0.75;
}
