import type { HandGestureInfo } from '../../types';

interface DebugPanelProps {
  open: boolean;
  fps: number;
  modelReady: boolean;
  info: HandGestureInfo | null;
  activeGesture: string;
  stable: boolean;
}

export function DebugPanel({ open, fps, modelReady, info, activeGesture, stable }: DebugPanelProps) {
  if (!open) return null;

  return (
    <div className="debug-panel open" aria-hidden="true">
      <div className="section-title">VISION</div>
      <DLine label="FPS" value={String(fps)} />
      <DLine label="Model" value={modelReady ? 'loaded' : '—'} />
      <div className="section-title">HAND</div>
      {info ? (
        <>
          <DLine label="Hand" value={(info.handedness || '—').toString().toUpperCase()} />
          <DLine label="Gesture" value={info.gesture.toUpperCase()} />
          <DLine label="Confidence" value={info.confidence.toFixed(2)} />
          <DLine label="Index" value={info.index?.extended ? 'EXTENDED' : 'FOLDED'} />
          <DLine label="Middle" value={info.middle?.extended ? 'EXTENDED' : 'FOLDED'} />
          <DLine label="Ring" value={info.ring?.extended ? 'EXTENDED' : 'FOLDED'} />
          <DLine label="Pinky" value={info.pinky?.extended ? 'EXTENDED' : 'FOLDED'} />
          <DLine label="Thumb" value={info.thumb?.extended ? 'EXTENDED' : 'FOLDED'} />
        </>
      ) : (
        <DLine label="Hand" value="none" />
      )}
      <div className="section-title">STATE MACHINE</div>
      <DLine label="Active" value={activeGesture.toUpperCase()} />
      <DLine label="Stable" value={String(stable)} />
    </div>
  );
}

function DLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="dline">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}
