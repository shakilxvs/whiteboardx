import type { GestureConfig, GestureName } from '../types';

/**
 * Central, tunable configuration for the gesture engine.
 * Nothing in vision/ or drawing/ should hardcode a magic number that
 * belongs here — change behavior by changing these constants (or the
 * matching Settings panel controls, which write into a runtime copy).
 */
export const DEFAULT_GESTURE_CONFIG: GestureConfig = {
  // A candidate gesture must reach this confidence to be considered at all.
  confidenceThreshold: 0.65,

  // MediaPipe hand-detection score floor (kept separate from structural confidence).
  handPresenceThreshold: 0.5,

  // wrist -> middle-MCP distance (normalized). Hands smaller than this are
  // treated as too small / too far / not reliably resolvable.
  minHandSizePx: 0.06,

  // How long (ms) a *new* candidate gesture must hold before it becomes active.
  // Reliability > features: pen is fast to feel responsive, smart text is
  // slower because a false trigger is more disruptive mid-lesson.
  stabilityMs: {
    pen: 130,
    eraser: 200,
    smarttext: 350,
    space: 380,
    fist: 150,
    unknown: 0,
  } satisfies Record<GestureName, number>,

  // How long an already-active gesture survives a low-confidence/uncertain
  // frame before dropping to "unknown". Prevents flicker during normal
  // hand movement (e.g. a brief motion blur frame).
  graceMs: 260,

  // Exponential-smoothing alpha for the cursor position. Lower = smoother/laggier.
  smoothingAlpha: 0.5,

  // A finger is "straight" when the cosine of the angle at its PIP joint
  // exceeds this value (1 = perfectly straight, 0 = 90 degrees bent).
  fingerStraightCos: 0.55,
};

/** Landmark indices for the MediaPipe Hand Landmarker's 21-point hand model. */
export const HAND_LANDMARK = {
  wrist: 0,
  thumb: { cmc: 1, mcp: 2, ip: 3, tip: 4 },
  index: { mcp: 5, pip: 6, dip: 7, tip: 8 },
  middle: { mcp: 9, pip: 10, dip: 11, tip: 12 },
  ring: { mcp: 13, pip: 14, dip: 15, tip: 16 },
  pinky: { mcp: 17, pip: 18, dip: 19, tip: 20 },
} as const;

export interface GestureMeta {
  label: string;
  color: string;
}

export const GESTURE_META: Record<GestureName, GestureMeta> = {
  pen: { label: 'PEN', color: '#3c6e71' },
  eraser: { label: 'ERASER', color: '#b8822f' },
  smarttext: { label: 'SMART TEXT', color: '#7a5620' },
  space: { label: 'SPACE', color: '#5a7d8c' },
  fist: { label: 'PAUSED', color: '#6b7076' },
  unknown: { label: 'Show your hand', color: '#6b7076' },
};

export const DEFAULT_PEN_WIDTH = 4;
export const DEFAULT_ERASER_WIDTH = 42;
export const SMART_TEXT_GROUP_GAP_MS = 900;

export const HAND_LANDMARKER_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
export const MEDIAPIPE_WASM_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
