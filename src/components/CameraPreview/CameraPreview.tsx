import { useRef, useState } from 'react';
import { EyeOff, Maximize2 } from 'lucide-react';
import type { PreviewSize } from '../../types';

interface CameraPreviewProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  size: PreviewSize;
  hidden: boolean;
  handLabel: string;
  onHide: () => void;
  onCycleSize: () => void;
}

const SIZE_PX: Record<PreviewSize, { width: number; height: number }> = {
  small: { width: 150, height: 112 },
  default: { width: 220, height: 165 },
  large: { width: 340, height: 255 },
};

export function CameraPreview({ videoRef, size, hidden, handLabel, onHide, onCycleSize }: CameraPreviewProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const dragOffset = useRef<{ x: number; y: number } | null>(null);
  const dims = SIZE_PX[size];

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragOffset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragOffset.current) return;
    setPos({ left: e.clientX - dragOffset.current.x, top: e.clientY - dragOffset.current.y });
  };
  const onPointerUp = () => {
    dragOffset.current = null;
  };

  return (
    <div
      ref={wrapRef}
      className={`camera-preview ${hidden ? 'hidden-mode' : ''}`}
      style={{
        width: dims.width,
        height: dims.height,
        ...(pos ? { left: pos.left, top: pos.top, right: 'auto', bottom: 'auto' } : {}),
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      <video ref={videoRef} className="camera-video" autoPlay muted playsInline aria-label="Live camera preview (mirrored)" />
      <span className="cam-label">{handLabel}</span>
      <div className="cam-controls">
        <button className="cam-mini-btn" title="Resize preview" onClick={onCycleSize} aria-label="Resize camera preview">
          <Maximize2 size={13} color="#fff" />
        </button>
        <button className="cam-mini-btn" title="Hide camera preview (tracking stays on)" onClick={onHide} aria-label="Hide camera preview">
          <EyeOff size={13} color="#fff" />
        </button>
      </div>
    </div>
  );
}
