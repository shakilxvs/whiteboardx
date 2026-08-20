import { FilesetResolver, HandLandmarker, type HandLandmarkerResult } from '@mediapipe/tasks-vision';
import { HAND_LANDMARKER_MODEL_URL, MEDIAPIPE_WASM_URL } from '../config/gestures';

/**
 * Thin wrapper around MediaPipe's HandLandmarker. Keeps all vendor-specific
 * setup (WASM fileset, model URL, GPU/CPU delegate fallback) in one place so
 * the rest of the app only depends on this module's small surface, not on
 * `@mediapipe/tasks-vision` directly.
 */
export class HandTracker {
  private landmarker: HandLandmarker | null = null;
  private delegate: 'GPU' | 'CPU' = 'GPU';

  async init(): Promise<void> {
    let vision: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>;
    try {
      vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
    } catch {
      throw new Error('unsupported-browser');
    }

    const baseOptions = { modelAssetPath: HAND_LANDMARKER_MODEL_URL };

    try {
      this.landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: { ...baseOptions, delegate: 'GPU' },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      this.delegate = 'GPU';
    } catch {
      // Some browsers/devices don't expose a WebGL-capable GPU delegate.
      // Fall back to CPU rather than failing the whole app.
      this.landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: { ...baseOptions, delegate: 'CPU' },
        runningMode: 'VIDEO',
        numHands: 2,
      });
      this.delegate = 'CPU';
    }
  }

  get isReady(): boolean {
    return this.landmarker !== null;
  }

  get activeDelegate(): 'GPU' | 'CPU' {
    return this.delegate;
  }

  /** Never throws — a single bad frame should never crash the render loop. */
  detect(video: HTMLVideoElement, timestampMs: number): HandLandmarkerResult | null {
    if (!this.landmarker) return null;
    try {
      return this.landmarker.detectForVideo(video, timestampMs);
    } catch {
      return null;
    }
  }

  dispose(): void {
    this.landmarker?.close();
    this.landmarker = null;
  }
}
