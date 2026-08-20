import type { FingerState, NormalizedLandmark } from '../types';
import { DEFAULT_GESTURE_CONFIG } from '../config/gestures';

export function dist(a: NormalizedLandmark | { x: number; y: number }, b: NormalizedLandmark | { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function sub(a: { x: number; y: number }, b: { x: number; y: number }): { x: number; y: number } {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function cosAngle(v1: { x: number; y: number }, v2: { x: number; y: number }): number {
  const d = v1.x * v2.x + v1.y * v2.y;
  const m = (Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y)) || 1e-6;
  return d / m;
}

/**
 * Orientation-independent extension test for a non-thumb finger.
 * Uses the joint angle at the PIP (straightness) combined with a
 * "tip reaches past the pip, relative to the wrist" distance check,
 * so it works regardless of how the hand is rotated toward the camera.
 */
export function fingerState(
  landmarks: NormalizedLandmark[],
  mcpIdx: number,
  pipIdx: number,
  tipIdx: number,
  wrist: NormalizedLandmark,
  straightCos = DEFAULT_GESTURE_CONFIG.fingerStraightCos,
): FingerState {
  const mcp = landmarks[mcpIdx];
  const pip = landmarks[pipIdx];
  const tip = landmarks[tipIdx];

  const v1 = sub(pip, mcp);
  const v2 = sub(tip, pip);
  const cos = cosAngle(v1, v2);

  const straight = cos > straightCos;
  const reaches = dist(tip, wrist) > dist(pip, wrist) * 0.98;
  const extended = straight && reaches;

  const margin = Math.max(0, Math.min(1, (cos - straightCos) / (1 - straightCos)));
  return { extended, margin };
}

/**
 * The thumb bends less linearly than the other fingers, so it gets a looser
 * straightness threshold plus a "spread away from the pinky" distance check
 * (a folded thumb tucks in close to the palm; an extended one splays out).
 */
export function thumbState(
  landmarks: NormalizedLandmark[],
  pinkyMcp: NormalizedLandmark,
  handSize: number,
): FingerState {
  const mcp = landmarks[2];
  const ip = landmarks[3];
  const tip = landmarks[4];

  const v1 = sub(ip, mcp);
  const v2 = sub(tip, ip);
  const cos = cosAngle(v1, v2);
  const straight = cos > 0.3;

  const spread = dist(tip, pinkyMcp) / (handSize || 1e-6);
  const extended = straight && spread > 1.05;

  return { extended, margin: Math.max(0, Math.min(1, spread - 1)) };
}
