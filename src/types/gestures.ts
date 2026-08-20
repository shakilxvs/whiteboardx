/** A single hand landmark, normalized to [0,1] against the raw (unmirrored) video frame. */
export interface NormalizedLandmark {
  x: number;
  y: number;
  z: number;
}

export type GestureName = 'pen' | 'eraser' | 'smarttext' | 'space' | 'fist' | 'unknown';

export type Handedness = 'Left' | 'Right' | 'Unknown';

/** Extension state for a single finger, with a confidence margin used to build overall gesture confidence. */
export interface FingerState {
  extended: boolean;
  /** 0..1 — how confidently the finger sits on the "extended" side of the threshold. */
  margin: number;
}

export interface FingerStates {
  thumb: boolean;
  index: boolean;
  middle: boolean;
  ring: boolean;
  pinky: boolean;
}

/** Full result of classifying a single detected hand into a gesture candidate. */
export interface HandGestureInfo {
  gesture: GestureName;
  /** 0..1 combined structural + model confidence. */
  confidence: number;
  /** wrist -> middle-MCP distance, normalized units; used to reject hands that are too small/far/uncertain. */
  handSize: number;
  fingers: FingerStates | null;
  index?: FingerState;
  middle?: FingerState;
  ring?: FingerState;
  pinky?: FingerState;
  thumb?: FingerState;
  landmarks: NormalizedLandmark[];
  handedness: Handedness;
  reason?: string;
}

export interface GestureStateResult {
  active: GestureName;
  stable: boolean;
  /** 0..1, how far through the stability window the current candidate is (for UI/debug only). */
  progress?: number;
}

export interface GestureConfig {
  confidenceThreshold: number;
  handPresenceThreshold: number;
  minHandSizePx: number;
  stabilityMs: Record<GestureName, number>;
  graceMs: number;
  smoothingAlpha: number;
  fingerStraightCos: number;
}
