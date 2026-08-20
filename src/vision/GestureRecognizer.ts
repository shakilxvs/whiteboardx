import type { GestureConfig, HandGestureInfo, Handedness, NormalizedLandmark } from '../types';
import { classifyGesture } from '../utils/confidence';

/**
 * Public entry point for turning raw landmarks into a gesture candidate.
 * Kept as a thin named export (rather than exposing utils/confidence
 * directly) so the vision layer has one clear seam if classification ever
 * needs to become stateful (e.g. per-hand calibration) later.
 */
export function recognizeGesture(
  landmarks: NormalizedLandmark[],
  handednessScore: number,
  handedness: Handedness,
  config: GestureConfig,
): HandGestureInfo {
  return classifyGesture(landmarks, handednessScore, handedness, config);
}
