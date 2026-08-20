import { AlertTriangle, Camera, Shield } from 'lucide-react';

export function PermissionScreen({ onEnable }: { onEnable: () => void }) {
  return (
    <ScreenShell icon={<Camera size={30} color="#fff" strokeWidth={1.8} />}>
      <h1 className="text-[22px] font-semibold mb-2.5">Handmark Whiteboard</h1>
      <p className="text-[14.5px] leading-relaxed text-[#c8c5bc] mb-6 max-w-[380px] mx-auto">
        Write, erase, and teach using only your hand — no mouse, no stylus. Show your hand to the camera and start
        writing in the air.
      </p>
      <button className="primary-btn" onClick={onEnable}>
        Enable Camera
      </button>
      <div className="flex items-center justify-center gap-1.5 text-xs text-[#8f8c83] mt-4">
        <Shield size={13} />
        Camera video is processed locally in your browser and never uploaded.
      </div>
    </ScreenShell>
  );
}

export function LoadingScreen({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <ScreenShell>
      <div className="spinner" />
      <h1 className="text-[22px] font-semibold mb-2.5">{title}</h1>
      <p className="text-[14.5px] leading-relaxed text-[#c8c5bc] max-w-[380px] mx-auto">{subtitle}</p>
    </ScreenShell>
  );
}

export function ErrorScreen({ title, body, onRetry }: { title: string; body: string; onRetry: () => void }) {
  return (
    <ScreenShell icon={<AlertTriangle size={28} color="#fff" strokeWidth={2} />} danger>
      <h1 className="text-[22px] font-semibold mb-2.5">{title}</h1>
      <p className="text-[14.5px] leading-relaxed text-[#c8c5bc] mb-6 max-w-[380px] mx-auto">{body}</p>
      <button className="primary-btn" onClick={onRetry}>
        Try Again
      </button>
    </ScreenShell>
  );
}

function ScreenShell({ icon, danger, children }: { icon?: React.ReactNode; danger?: boolean; children: React.ReactNode }) {
  return (
    <div className="screen">
      <div className="screen-card">
        {icon && (
          <div
            className="screen-icon"
            style={danger ? { background: '#a5432f', boxShadow: '0 10px 30px rgba(165,67,47,0.4)' } : undefined}
          >
            {icon}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
