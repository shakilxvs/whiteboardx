import { GESTURE_META } from '../../config/gestures';
import type { GestureName } from '../../types';

interface GestureIndicatorProps {
  gesture: GestureName;
  confidence: number;
  handDetected: boolean;
}

const CIRCUMFERENCE = 2 * Math.PI * 12;

export function GestureIndicator({ gesture, confidence, handDetected }: GestureIndicatorProps) {
  const meta = GESTURE_META[gesture] ?? GESTURE_META.unknown;
  const label = handDetected ? meta.label : 'Show your hand';
  const sub = handDetected ? `${Math.round(confidence * 100)}% confidence` : 'No hand detected';
  const offset = handDetected ? CIRCUMFERENCE * (1 - confidence) : CIRCUMFERENCE;

  return (
    <div className="status-pill" role="status" aria-live="polite">
      <div className="status-ring-wrap">
        <svg width="30" height="30" viewBox="0 0 30 30" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="15" cy="15" r="12" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="3" />
          <circle
            cx="15"
            cy="15"
            r="12"
            fill="none"
            stroke={meta.color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 120ms linear, stroke 200ms' }}
          />
        </svg>
        <div className="status-dot">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4">
            <circle cx="12" cy="12" r="3" />
          </svg>
        </div>
      </div>
      <div className="status-text">
        <span className="status-label">{label}</span>
        <span className="status-sub">{sub}</span>
      </div>
    </div>
  );
}
