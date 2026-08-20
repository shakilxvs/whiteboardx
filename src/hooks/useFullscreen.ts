import { useCallback, useEffect, useState } from 'react';

export function useFullscreen(targetId: string): { isFullscreen: boolean; toggle: () => void } {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggle = useCallback(() => {
    const el = document.getElementById(targetId);
    if (!document.fullscreenElement) {
      el?.requestFullscreen?.().catch(() => {
        /* fullscreen can be denied by the browser; fail silently, UI stays usable */
      });
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, [targetId]);

  return { isFullscreen, toggle };
}
