import { Hand, Eraser, Pen, Sparkles } from 'lucide-react';

export function Onboarding({ onDismiss }: { onDismiss: () => void }) {
  const items = [
    { icon: <Pen size={20} />, title: '1 Finger', sub: 'Pen' },
    { icon: <Eraser size={20} />, title: '2 Fingers', sub: 'Eraser' },
    { icon: <Sparkles size={20} />, title: '3 Fingers', sub: 'Smart text' },
    { icon: <Hand size={20} />, title: '5 Fingers', sub: 'Space' },
  ];

  return (
    <div className="onboarding-overlay">
      <div className="onboard-card">
        <h2>Four gestures, nothing else to learn</h2>
        <p className="sub">Hold a gesture steady for a moment and Handmark will confirm it.</p>
        <div className="gesture-grid">
          {items.map((it) => (
            <div className="gesture-card" key={it.title}>
              <span className="gicon">{it.icon}</span>
              <b>{it.title}</b>
              <span>{it.sub}</span>
            </div>
          ))}
        </div>
        <button className="primary-btn" onClick={onDismiss}>
          Start writing
        </button>
      </div>
    </div>
  );
}
