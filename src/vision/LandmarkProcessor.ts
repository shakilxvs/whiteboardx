import type { HandLandmarkerResult } from '@mediapipe/tasks-vision';
import type { Handedness, NormalizedLandmark } from '../types';
import { HAND_LANDMARK } from '../config/gestures';
import { dist } from '../utils/geometry';

export interface PrimaryHand {
  landmarks: NormalizedLandmark[];
  handednessScore: number;
  handedness: Handedness;
}

/**
 * The app is optimized for one primary hand (spec: track the dominant hand
 * rather than letting a second hand accidentally drive the board). We pick
 * the hand with the largest wrist->middle-MCP span, which in practice is
 * whichever hand is closest to / most presented toward the camera.
 */
export function selectPrimaryHand(result: HandLandmarkerResult | null): PrimaryHand | null {
  if (!result || !result.landmarks || result.landmarks.length === 0) return null;

  let bestIdx = 0;
  let bestSize = -1;
  result.landmarks.forEach((lm, i) => {
    const size = dist(lm[HAND_LANDMARK.wrist], lm[HAND_LANDMARK.middle.mcp]);
    if (size > bestSize) {
      bestSize = size;
      bestIdx = i;
    }
  });

  const landmarks = result.landmarks[bestIdx] as unknown as NormalizedLandmark[];
  const handednessCategory = result.handedness?.[bestIdx]?.[0];
  const handednessScore = handednessCategory?.score ?? 0.8;
  const handedness = (handednessCategory?.categoryName as Handedness) ?? 'Unknown';

  return { landmarks, handednessScore, handedness };
}
