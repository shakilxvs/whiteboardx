import type { GestureConfig, GestureName, HandGestureInfo, Handedness, NormalizedLandmark } from '../types';
import { HAND_LANDMARK } from '../config/gestures';
import { dist, fingerState, thumbState } from './geometry';

/**
 * Classifies a single hand's landmarks into a gesture candidate with a
 * confidence score. This is a pure function: same landmarks in, same
 * result out — all temporal smoothing/debouncing lives in the
 * GestureStateMachine, not here.
 */
export function classifyGesture(
  landmarks: NormalizedLandmark[],
  handednessScore: number,
  handedness: Handedness,
  config: GestureConfig,
): HandGestureInfo {
  const wrist = landmarks[HAND_LANDMARK.wrist];
  const handSize = dist(wrist, landmarks[HAND_LANDMARK.middle.mcp]);

  if (handSize < config.minHandSizePx) {
    return {
      gesture: 'unknown',
      confidence: 0,
      fingers: null,
      handSize,
      landmarks,
      handedness,
      reason: 'hand-too-small',
    };
  }

  const index = fingerState(landmarks, HAND_LANDMARK.index.mcp, HAND_LANDMARK.index.pip, HAND_LANDMARK.index.tip, wrist, config.fingerStraightCos);
  const middle = fingerState(landmarks, HAND_LANDMARK.middle.mcp, HAND_LANDMARK.middle.pip, HAND_LANDMARK.middle.tip, wrist, config.fingerStraightCos);
  const ring = fingerState(landmarks, HAND_LANDMARK.ring.mcp, HAND_LANDMARK.ring.pip, HAND_LANDMARK.ring.tip, wrist, config.fingerStraightCos);
  const pinky = fingerState(landmarks, HAND_LANDMARK.pinky.mcp, HAND_LANDMARK.pinky.pip, HAND_LANDMARK.pinky.tip, wrist, config.fingerStraightCos);
  const thumb = thumbState(landmarks, landmarks[HAND_LANDMARK.pinky.mcp], handSize);

  const fingers = {
    thumb: thumb.extended,
    index: index.extended,
    middle: middle.extended,
    ring: ring.extended,
    pinky: pinky.extended,
  };

  const margins = [index.margin, middle.margin, ring.margin, pinky.margin];
  const avgMargin = margins.reduce((a, b) => a + b, 0) / margins.length;
  const extCount = [fingers.index, fingers.middle, fingers.ring, fingers.pinky].filter(Boolean).length;

  let gesture: GestureName = 'unknown';
  let structuralConfidence = 0.3;

  if (fingers.index && !fingers.middle && !fingers.ring && !fingers.pinky) {
    gesture = 'pen';
    structuralConfidence = 0.55 + 0.45 * index.margin;
  } else if (fingers.index && fingers.middle && !fingers.ring && !fingers.pinky) {
    gesture = 'eraser';
    structuralConfidence = 0.55 + 0.45 * ((index.margin + middle.margin) / 2);
  } else if (fingers.index && fingers.middle && fingers.ring && !fingers.pinky) {
    gesture = 'smarttext';
    structuralConfidence = 0.55 + 0.45 * ((index.margin + middle.margin + ring.margin) / 3);
  } else if (fingers.index && fingers.middle && fingers.ring && fingers.pinky && fingers.thumb) {
    gesture = 'space';
    structuralConfidence = 0.55 + 0.45 * avgMargin;
  } else if (extCount === 0 && !fingers.thumb) {
    gesture = 'fist';
    structuralConfidence = 0.6;
  } else {
    gesture = 'unknown';
    structuralConfidence = 0.3;
  }

  const confidence = Math.max(0, Math.min(1, structuralConfidence * (handednessScore || 0.8)));

  return { gesture, confidence, fingers, handSize, index, middle, ring, pinky, thumb, landmarks, handedness };
}
