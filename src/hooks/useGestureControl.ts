import { useEffect, useRef, useState } from 'react';
import type { HandTracker } from '../vision/HandTracker';
import type { StrokeEngine } from '../drawing/StrokeEngine';
import { selectPrimaryHand } from '../vision/LandmarkProcessor';
import { recognizeGesture } from '../vision/GestureRecognizer';
import { GestureStateMachine } from '../vision/GestureStateMachine';
import { PointSmoother } from '../drawing/Smoothing';
import { mapToCanvas } from '../drawing/CoordinateMapper';
import { StrokeGrouper } from '../handwriting/StrokeGrouper';
import { NotConnectedRecognizer, type HandwritingRecognizer } from '../handwriting/HandwritingRecognizer';
import type { GestureConfig, GestureName, HandGestureInfo, Handedness, Point, ToolType } from '../types';

export interface GestureStatus {
  activeGesture: GestureName;
  effectiveGesture: GestureName;
  confidence: number;
  handDetected: boolean;
  handedness: Handedness | null;
  fps: number;
  smartTextActive: boolean;
  smartTextMessage: string;
  cursor: Point | null;
  debug: HandGestureInfo | null;
}

const INITIAL_STATUS: GestureStatus = {
  activeGesture: 'unknown',
  effectiveGesture: 'unknown',
  confidence: 0,
  handDetected: false,
  handedness: null,
  fps: 0,
  smartTextActive: false,
  smartTextMessage: '',
  cursor: null,
  debug: null,
};

const SMART_TEXT_IDLE_MESSAGE =
  'Smart Text — write, then show 5 fingers for a space. Recognition model not connected yet: ink is kept as handwriting.';

interface UseGestureControlOptions {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  trackerRef: React.RefObject<HandTracker | null>;
  modelReady: boolean;
  strokeEngineRef: React.RefObject<StrokeEngine | null>;
  cursorCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  manualTool: ToolType | null;
  gestureConfig: GestureConfig;
  debugMode: boolean;
  recognizer?: HandwritingRecognizer;
}

/**
 * Runs the requestAnimationFrame detection/drawing loop. Deliberately keeps
 * *all* per-frame data (landmarks, cursor position, drawing state) outside
 * React state — only a throttled status snapshot is published for the UI,
 * so 30-60fps hand tracking never triggers 30-60 React re-renders/sec.
 */
export function useGestureControl(opts: UseGestureControlOptions): GestureStatus {
  const { videoRef, trackerRef, modelReady, strokeEngineRef, cursorCanvasRef, manualTool, gestureConfig, debugMode } = opts;

  const [status, setStatus] = useState<GestureStatus>(INITIAL_STATUS);

  const stateMachineRef = useRef(new GestureStateMachine());
  const smootherRef = useRef(new PointSmoother(gestureConfig.smoothingAlpha));
  const recognizerRef = useRef<HandwritingRecognizer>(opts.recognizer ?? new NotConnectedRecognizer());
  const grouperRef = useRef(new StrokeGrouper());

  const rafRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef(-1);
  const fpsRef = useRef({ frames: 0, last: performance.now(), fps: 0 });
  const lastStatusPushRef = useRef(0);
  const lastPushedRef = useRef<{ effectiveGesture: GestureName; handDetected: boolean }>({
    effectiveGesture: 'unknown',
    handDetected: false,
  });

  const penDrawingRef = useRef(false);
  const smartDrawingRef = useRef(false);
  const smartTextActiveRef = useRef(false);
  const spaceLatchRef = useRef(false);

  // Keep the smoother's alpha in sync with live settings without recreating it.
  useEffect(() => {
    smootherRef.current.setAlpha(gestureConfig.smoothingAlpha);
  }, [gestureConfig.smoothingAlpha]);

  useEffect(() => {
    if (!modelReady) return;

    const enterSmartText = () => {
      smartTextActiveRef.current = true;
      grouperRef.current.reset();
    };

    const exitSmartText = async () => {
      smartTextActiveRef.current = false;
      const engine = strokeEngineRef.current;
      if (engine && engine.smartInk.length > 0) {
        await recognizerRef.current.recognize(engine.smartInk);
        // Recognizer is honest about not being connected yet; keep the ink
        // as handwriting rather than fabricating recognized text.
        engine.commitSmartInkToBoard();
      }
    };

    const tick = () => {
      rafRef.current = requestAnimationFrame(tick);

      const now = performance.now();
      fpsRef.current.frames += 1;
      if (now - fpsRef.current.last > 500) {
        fpsRef.current.fps = Math.round((fpsRef.current.frames * 1000) / (now - fpsRef.current.last));
        fpsRef.current.frames = 0;
        fpsRef.current.last = now;
      }

      const video = videoRef.current;
      const tracker = trackerRef.current;
      const engine = strokeEngineRef.current;
      if (!video || !tracker || !engine || video.readyState < 2) return;
      if (video.currentTime === lastVideoTimeRef.current) return;
      lastVideoTimeRef.current = video.currentTime;

      const result = tracker.detect(video, now);
      const primary = selectPrimaryHand(result);

      let info: HandGestureInfo | null = null;
      if (primary) {
        info = recognizeGesture(primary.landmarks, primary.handednessScore, primary.handedness, gestureConfig);
      }

      const sm = stateMachineRef.current.update(info?.gesture ?? 'unknown', info?.confidence ?? 0, now, gestureConfig);
      const effectiveGesture: GestureName = manualTool ?? sm.active;
      const handDetected = !!info;

      const { width, height } = engine.displaySize;
      let cursor: Point | null = null;
      if (info) {
        const tip = info.landmarks[8]; // index fingertip
        const vw = video.videoWidth || 1280;
        const vh = video.videoHeight || 720;
        const raw = mapToCanvas(tip.x, tip.y, vw, vh, width, height);
        cursor = smootherRef.current.push(raw.x, raw.y);
      } else {
        smootherRef.current.reset();
      }

      const isPenDrawing = handDetected && effectiveGesture === 'pen';
      const isEraserActive = handDetected && effectiveGesture === 'eraser';
      const isSmartActive = handDetected && effectiveGesture === 'smarttext';
      const isSpace = handDetected && effectiveGesture === 'space';

      // Pen
      if (isPenDrawing && cursor) {
        if (!penDrawingRef.current) engine.beginPenStroke(cursor.x, cursor.y);
        else engine.extendPenStroke(cursor.x, cursor.y);
        penDrawingRef.current = true;
      } else if (penDrawingRef.current) {
        engine.endPenStroke();
        penDrawingRef.current = false;
      }

      // Eraser
      if (isEraserActive && cursor) engine.eraseAt(cursor.x, cursor.y);

      // Smart text
      let smartTextMessage = SMART_TEXT_IDLE_MESSAGE;
      if (isSmartActive) {
        if (!smartTextActiveRef.current) enterSmartText();
        if (cursor) {
          if (!smartDrawingRef.current) engine.beginSmartStroke(cursor.x, cursor.y);
          else engine.extendSmartStroke(cursor.x, cursor.y);
          smartDrawingRef.current = true;
        }
      } else {
        if (smartDrawingRef.current) {
          const completed = engine.endSmartStroke();
          if (completed) grouperRef.current.addStroke(completed);
          smartDrawingRef.current = false;
        }
        if (smartTextActiveRef.current && !isSpace) {
          void exitSmartText();
        }
      }

      if (isSpace && smartTextActiveRef.current) {
        if (!spaceLatchRef.current) {
          smartTextMessage = 'Space marked. Keep writing, or lower your hand to finish.';
          spaceLatchRef.current = true;
        } else {
          smartTextMessage = 'Space marked. Keep writing, or lower your hand to finish.';
        }
      } else {
        spaceLatchRef.current = false;
      }

      drawCursor(cursorCanvasRef.current, engine.displaySize, effectiveGesture, cursor, handDetected, engine.penWidth, engine.eraserWidth);

      // Throttle React state updates: on gesture change, or ~10x/sec otherwise.
      // (Compared against a ref, not the `status` state value, so this check
      // stays accurate across frames without re-subscribing the effect.)
      const gestureChanged =
        lastPushedRef.current.effectiveGesture !== effectiveGesture || lastPushedRef.current.handDetected !== handDetected;
      const dueForThrottledUpdate = now - lastStatusPushRef.current > 100;
      if (gestureChanged || dueForThrottledUpdate || debugMode) {
        lastStatusPushRef.current = now;
        lastPushedRef.current = { effectiveGesture, handDetected };
        setStatus({
          activeGesture: sm.active,
          effectiveGesture,
          confidence: info?.confidence ?? 0,
          handDetected,
          handedness: info?.handedness ?? null,
          fps: fpsRef.current.fps,
          smartTextActive: smartTextActiveRef.current,
          smartTextMessage,
          cursor,
          debug: debugMode ? info : null,
        });
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelReady, manualTool, gestureConfig, debugMode]);

  return status;
}

function drawCursor(
  canvas: HTMLCanvasElement | null,
  size: { width: number; height: number },
  gesture: GestureName,
  pos: Point | null,
  active: boolean,
  penWidth: number,
  eraserWidth: number,
): void {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, size.width, size.height);
  if (!pos || !active) return;

  if (gesture === 'pen') {
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, Math.max(4, penWidth), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(60,110,113,0.18)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#3c6e71';
    ctx.fill();
  } else if (gesture === 'eraser') {
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, eraserWidth / 2, 0, Math.PI * 2);
    ctx.strokeStyle = '#b8822f';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (gesture === 'smarttext') {
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 6, 0, Math.PI * 2);
    ctx.strokeStyle = '#7a5620';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}
