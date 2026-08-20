import type { GestureConfig, GestureName, GestureStateResult } from '../types';

/**
 * State machine:
 *
 *   UNKNOWN -> HAND DETECTED -> CANDIDATE -> STABILITY CHECK -> ACTIVE
 *   ACTIVE -[low confidence]-> GRACE PERIOD -> UNKNOWN
 *
 * A newly detected gesture only becomes `active` after holding steady for
 * its configured `stabilityMs`. An already-active gesture survives brief
 * low-confidence frames for `graceMs` before dropping out, which is what
 * stops PEN -> ERASER -> PEN -> UNKNOWN flicker during ordinary hand motion.
 */
export class GestureStateMachine {
  private active: GestureName = 'unknown';
  private candidate: GestureName = 'unknown';
  private candidateSince = 0;
  private lowConfidenceSince: number | null = null;

  update(detected: GestureName, confidence: number, now: number, config: GestureConfig): GestureStateResult {
    const meetsThreshold = confidence >= config.confidenceThreshold;

    if (!meetsThreshold || detected === 'unknown') {
      if (this.lowConfidenceSince == null) this.lowConfidenceSince = now;
      const inGrace = now - this.lowConfidenceSince < config.graceMs;
      if (!inGrace) {
        this.active = 'unknown';
        this.candidate = 'unknown';
      }
      return { active: this.active, stable: false };
    }

    this.lowConfidenceSince = null;

    if (detected !== this.candidate) {
      this.candidate = detected;
      this.candidateSince = now;
    }

    if (detected === this.active) {
      return { active: this.active, stable: true };
    }

    const requiredMs = config.stabilityMs[detected] ?? 200;
    const heldFor = now - this.candidateSince;

    if (heldFor >= requiredMs) {
      this.active = detected;
      return { active: this.active, stable: true };
    }

    return { active: this.active, stable: false, progress: Math.min(1, heldFor / Math.max(requiredMs, 1)) };
  }

  reset(): void {
    this.active = 'unknown';
    this.candidate = 'unknown';
    this.candidateSince = 0;
    this.lowConfidenceSince = null;
  }
}
