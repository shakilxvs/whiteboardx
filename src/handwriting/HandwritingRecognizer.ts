import type { SmartStroke } from '../types';

export type RecognitionStatus = 'ok' | 'not-implemented' | 'error';

export interface RecognitionResult {
  /** Recognized text, or null when nothing was recognized (including the not-implemented case). */
  text: string | null;
  /** 0..1 confidence in the recognized text. 0 when status !== 'ok'. */
  confidence: number;
  status: RecognitionStatus;
  message?: string;
}

/**
 * The whiteboard never talks to a concrete recognition backend directly —
 * only to this interface. Swapping in a real local model, a browser ML API,
 * or a hosted recognition service later means implementing this one method;
 * nothing in drawing/ or components/ has to change.
 */
export interface HandwritingRecognizer {
  recognize(strokeGroup: SmartStroke[]): Promise<RecognitionResult>;
}

/**
 * Default implementation. Deliberately does NOT fake recognition — it
 * reports `not-implemented` so the UI can be honest with the teacher and
 * keep their handwritten ink exactly as drawn, rather than pretending to
 * convert it into clean text.
 */
export class NotConnectedRecognizer implements HandwritingRecognizer {
  async recognize(_strokeGroup: SmartStroke[]): Promise<RecognitionResult> {
    return {
      text: null,
      confidence: 0,
      status: 'not-implemented',
      message: 'Handwriting recognition is not connected yet — ink is kept as handwriting.',
    };
  }
}
