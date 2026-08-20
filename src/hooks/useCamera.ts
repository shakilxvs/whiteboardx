import { useCallback, useEffect, useRef, useState } from 'react';
import type { CameraDevice, CameraError, CameraStatus } from '../types';

interface UseCameraResult {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  status: CameraStatus;
  error: CameraError | null;
  devices: CameraDevice[];
  activeDeviceId: string | null;
  start: () => Promise<void>;
  switchDevice: (deviceId: string) => Promise<void>;
  stop: () => void;
}

function toCameraError(err: unknown): CameraError {
  const e = err as { name?: string };
  if (e?.name === 'NotAllowedError' || e?.name === 'PermissionDeniedError') {
    return { kind: 'permission-denied', message: 'Please allow camera access in your browser settings and try again.' };
  }
  if (e?.name === 'NotFoundError' || e?.name === 'OverconstrainedError') {
    return { kind: 'not-found', message: 'We could not find a camera on this device. Connect a webcam and try again.' };
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    return { kind: 'unsupported-browser', message: 'This browser does not support camera access.' };
  }
  return { kind: 'unknown', message: 'Something went wrong starting the camera. Please try again.' };
}

/** Acquires and manages the webcam stream. Deliberately knows nothing about
 *  hand tracking — useHandTracking consumes the video element this exposes. */
export function useCamera(): UseCameraResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<CameraStatus>('idle');
  const [error, setError] = useState<CameraError | null>(null);
  const [devices, setDevices] = useState<CameraDevice[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null);

  const refreshDeviceList = useCallback(async () => {
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const cams = list
        .filter((d) => d.kind === 'videoinput')
        .map((d, i) => ({ deviceId: d.deviceId, label: d.label || `Camera ${i + 1}` }));
      setDevices(cams);
    } catch {
      // enumerateDevices can fail before permission is granted; non-fatal.
    }
  }, []);

  const attachStream = useCallback(async (stream: MediaStream) => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = stream;
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      await new Promise<void>((resolve) => {
        if (!videoRef.current) return resolve();
        videoRef.current.onloadedmetadata = () => resolve();
      });
      await videoRef.current.play();
    }
    const track = stream.getVideoTracks()[0];
    setActiveDeviceId(track?.getSettings().deviceId ?? null);
  }, []);

  const start = useCallback(
    async (deviceId?: string) => {
      setStatus('requesting');
      setError(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            deviceId: deviceId ? { exact: deviceId } : undefined,
            facingMode: deviceId ? undefined : 'user',
          },
          audio: false,
        });
        await attachStream(stream);
        await refreshDeviceList();
        setStatus('ready');
      } catch (err) {
        setStatus('error');
        setError(toCameraError(err));
      }
    },
    [attachStream, refreshDeviceList],
  );

  const switchDevice = useCallback(async (deviceId: string) => start(deviceId), [start]);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setStatus('idle');
  }, []);

  useEffect(() => stop, [stop]);

  return { videoRef, status, error, devices, activeDeviceId, start: () => start(), switchDevice, stop };
}
