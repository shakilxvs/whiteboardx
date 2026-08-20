import { useEffect, useRef, useState } from 'react';
import { HandTracker } from '../vision/HandTracker';

export type ModelLoadState = 'idle' | 'loading' | 'ready' | 'error';

interface UseHandTrackingResult {
  trackerRef: React.RefObject<HandTracker | null>;
  modelState: ModelLoadState;
}

/**
 * Loads the HandLandmarker model once and exposes the tracker instance via a
 * ref (not state) so the per-frame detection loop in useGestureControl can
 * call it directly without depending on this hook's render cycle.
 */
export function useHandTracking(enabled: boolean): UseHandTrackingResult {
  const trackerRef = useRef<HandTracker | null>(null);
  const [modelState, setModelState] = useState<ModelLoadState>('idle');

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const tracker = new HandTracker();
    setModelState('loading');

    tracker
      .init()
      .then(() => {
        if (cancelled) return;
        trackerRef.current = tracker;
        setModelState('ready');
      })
      .catch(() => {
        if (cancelled) return;
        setModelState('error');
      });

    return () => {
      cancelled = true;
      tracker.dispose();
      trackerRef.current = null;
    };
  }, [enabled]);

  return { trackerRef, modelState };
}
