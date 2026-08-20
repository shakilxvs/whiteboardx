export interface CameraDevice {
  deviceId: string;
  label: string;
}

export type CameraStatus =
  | 'idle'
  | 'requesting'
  | 'ready'
  | 'denied'
  | 'no-device'
  | 'error';

export type CameraErrorKind =
  | 'permission-denied'
  | 'not-found'
  | 'unavailable'
  | 'unsupported-browser'
  | 'unknown';

export interface CameraError {
  kind: CameraErrorKind;
  message: string;
}

export type PreviewSize = 'small' | 'default' | 'large';
export type PreviewVisibility = 'visible' | 'hidden';
