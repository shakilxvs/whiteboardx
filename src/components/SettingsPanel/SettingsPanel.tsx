import type { CameraDevice, PreviewSize } from '../../types';

interface SettingsPanelProps {
  open: boolean;
  confidenceThreshold: number;
  onConfidenceChange: (v: number) => void;
  smoothingResponsiveness: number;
  onSmoothingChange: (v: number) => void;
  penWidth: number;
  onPenWidthChange: (v: number) => void;
  eraserWidth: number;
  onEraserWidthChange: (v: number) => void;
  devices: CameraDevice[];
  activeDeviceId: string | null;
  onDeviceChange: (deviceId: string) => void;
  previewSize: PreviewSize;
  onPreviewSizeChange: (size: PreviewSize) => void;
}

export function SettingsPanel(props: SettingsPanelProps) {
  const {
    open,
    confidenceThreshold,
    onConfidenceChange,
    smoothingResponsiveness,
    onSmoothingChange,
    penWidth,
    onPenWidthChange,
    eraserWidth,
    onEraserWidthChange,
    devices,
    activeDeviceId,
    onDeviceChange,
    previewSize,
    onPreviewSizeChange,
  } = props;

  if (!open) return null;

  const smoothLabel = smoothingResponsiveness <= 3 ? 'Heavy' : smoothingResponsiveness <= 6 ? 'Medium' : 'Light';

  return (
    <div className="settings-panel open">
      <h3>Gesture</h3>
      <Row label="Confidence threshold" value={`${Math.round(confidenceThreshold * 100)}%`}>
        <input
          type="range"
          min={30}
          max={90}
          value={Math.round(confidenceThreshold * 100)}
          onChange={(e) => onConfidenceChange(Number(e.target.value) / 100)}
        />
      </Row>
      <Row label="Smoothing" value={smoothLabel}>
        <input type="range" min={1} max={9} value={smoothingResponsiveness} onChange={(e) => onSmoothingChange(Number(e.target.value))} />
      </Row>

      <div className="settings-divider" />
      <h3>Pen &amp; Eraser</h3>
      <Row label="Pen stroke width" value={`${penWidth}px`}>
        <input type="range" min={1} max={14} value={penWidth} onChange={(e) => onPenWidthChange(Number(e.target.value))} />
      </Row>
      <Row label="Eraser size" value={`${eraserWidth}px`}>
        <input type="range" min={16} max={120} value={eraserWidth} onChange={(e) => onEraserWidthChange(Number(e.target.value))} />
      </Row>

      <div className="settings-divider" />
      <h3>Camera</h3>
      <div className="setting-row">
        <label>Camera device</label>
        <select value={activeDeviceId ?? ''} onChange={(e) => onDeviceChange(e.target.value)}>
          {devices.map((d) => (
            <option key={d.deviceId} value={d.deviceId}>
              {d.label}
            </option>
          ))}
        </select>
      </div>
      <div className="setting-row">
        <label>Preview size</label>
        <select value={previewSize} onChange={(e) => onPreviewSizeChange(e.target.value as PreviewSize)}>
          <option value="small">Small</option>
          <option value="default">Default</option>
          <option value="large">Large</option>
        </select>
      </div>
    </div>
  );
}

function Row({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <div className="setting-row">
      <label>
        <span>{label}</span>
        <span>{value}</span>
      </label>
      {children}
    </div>
  );
}
