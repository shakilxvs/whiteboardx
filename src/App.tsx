import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PermissionScreen, LoadingScreen, ErrorScreen } from './components/PermissionScreen/PermissionScreen';
import { Topbar } from './components/Topbar';
import { GestureIndicator } from './components/GestureIndicator/GestureIndicator';
import { CameraPreview } from './components/CameraPreview/CameraPreview';
import { Whiteboard } from './components/Whiteboard/Whiteboard';
import { Toolbar } from './components/Toolbar/Toolbar';
import { SettingsPanel } from './components/SettingsPanel/SettingsPanel';
import { DebugPanel } from './components/DebugPanel/DebugPanel';
import { Onboarding } from './components/Onboarding/Onboarding';

import { useCamera } from './hooks/useCamera';
import { useHandTracking } from './hooks/useHandTracking';
import { useWhiteboard } from './hooks/useWhiteboard';
import { useGestureControl } from './hooks/useGestureControl';
import { useFullscreen } from './hooks/useFullscreen';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';

import { DEFAULT_GESTURE_CONFIG } from './config/gestures';
import { responsivenessToAlpha } from './utils/smoothing';
import { fitCanvasToContainer } from './drawing/CanvasRenderer';
import type { GestureConfig, PreviewSize, ToolType } from './types';

type AppStage = 'permission' | 'loading' | 'error' | 'ready';

const APP_SHELL_ID = 'app-shell';

export default function App() {
  const camera = useCamera();
  const [cameraStarted, setCameraStarted] = useState(false);

  const { trackerRef, modelState } = useHandTracking(cameraStarted && camera.status === 'ready');

  const boardCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const inkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cursorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const boardAreaRef = useRef<HTMLDivElement | null>(null);

  const whiteboard = useWhiteboard(boardCanvasRef, inkCanvasRef);
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen(APP_SHELL_ID);

  const [manualTool, setManualTool] = useState<ToolType | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [debugMode, setDebugMode] = useState(false);
  const [previewHidden, setPreviewHidden] = useState(false);
  const [previewSize, setPreviewSize] = useState<PreviewSize>('default');

  const [confidenceThreshold, setConfidenceThreshold] = useState(DEFAULT_GESTURE_CONFIG.confidenceThreshold);
  const [smoothingResponsiveness, setSmoothingResponsiveness] = useState(5);

  const gestureConfig: GestureConfig = useMemo(
    () => ({
      ...DEFAULT_GESTURE_CONFIG,
      confidenceThreshold,
      smoothingAlpha: responsivenessToAlpha(smoothingResponsiveness / 9),
    }),
    [confidenceThreshold, smoothingResponsiveness],
  );

  const modelReady = modelState === 'ready';

  const status = useGestureControl({
    videoRef: camera.videoRef,
    trackerRef,
    modelReady,
    strokeEngineRef: whiteboard.strokeEngineRef,
    cursorCanvasRef,
    manualTool,
    gestureConfig,
    debugMode,
  });

  const handleSetTool = useCallback((tool: ToolType) => {
    setManualTool((prev) => (prev === tool ? null : tool));
  }, []);

  const handleClearOverride = useCallback(() => setManualTool(null), []);

  useKeyboardShortcuts({
    onSetTool: handleSetTool,
    onClearToolOverride: handleClearOverride,
    onUndo: whiteboard.undo,
    onRedo: whiteboard.redo,
    onToggleFullscreen: toggleFullscreen,
    onClear: () => {
      if (whiteboard.strokeEngineRef.current && whiteboard.strokeEngineRef.current.strokes.length > 3) {
        if (!window.confirm('Clear the whole whiteboard?')) return;
      }
      whiteboard.clear();
    },
    onToggleDebug: () => setDebugMode((v) => !v),
    enabled: true,
  });

  const enableCamera = useCallback(async () => {
    setCameraStarted(true);
    await camera.start();
  }, [camera]);

  const retry = useCallback(async () => {
    await enableCamera();
  }, [enableCamera]);

  const stage: AppStage = !cameraStarted
    ? 'permission'
    : camera.status === 'error'
      ? 'error'
      : camera.status !== 'ready' || modelState === 'loading' || modelState === 'idle'
        ? 'loading'
        : modelState === 'error'
          ? 'error'
          : 'ready';

  // The board/ink canvases are mounted (but display:none) even before the
  // whiteboard becomes visible, so their initial resize() sees a 0x0
  // container. Re-fit them the moment the shell actually becomes visible,
  // and again on any later resize/fullscreen change.
  useEffect(() => {
    if (stage !== 'ready') return;
    const resizeAll = () => {
      whiteboard.strokeEngineRef.current?.resize();
      if (cursorCanvasRef.current) fitCanvasToContainer(cursorCanvasRef.current);
    };
    resizeAll();
    window.addEventListener('resize', resizeAll);
    const onFsChange = () => setTimeout(resizeAll, 60);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('resize', resizeAll);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, [stage, whiteboard.strokeEngineRef]);

  return (
    <>
      {stage === 'permission' && <PermissionScreen onEnable={enableCamera} />}

      {stage === 'loading' && (
        <LoadingScreen
          title={camera.status !== 'ready' ? 'Requesting camera access…' : 'Preparing your interactive whiteboard…'}
          subtitle={
            camera.status !== 'ready'
              ? 'Your browser will ask you to allow the camera.'
              : 'Loading the hand-tracking model. This only happens once.'
          }
        />
      )}

      {stage === 'error' && (
        <ErrorScreen
          title={camera.error ? cameraErrorTitle(camera.error.kind) : 'Browser Not Supported'}
          body={
            camera.error?.message ??
            'This browser does not support the vision features Handmark needs. Please try the latest Chrome, Edge, or Firefox.'
          }
          onRetry={retry}
        />
      )}

      <div id={APP_SHELL_ID} style={{ display: stage === 'ready' ? 'flex' : 'none', flexDirection: 'column', height: '100%' }}>
        <Topbar
          debugMode={debugMode}
          onToggleDebug={() => setDebugMode((v) => !v)}
          settingsOpen={settingsOpen}
          onToggleSettings={() => setSettingsOpen((v) => !v)}
          onToggleFullscreen={toggleFullscreen}
          isFullscreen={isFullscreen}
        />

        <Whiteboard
          ref={boardAreaRef}
          boardCanvasRef={boardCanvasRef}
          inkCanvasRef={inkCanvasRef}
          cursorCanvasRef={cursorCanvasRef}
          showEmptyHint={!status.handDetected}
        />

        <GestureIndicator gesture={status.activeGesture} confidence={status.confidence} handDetected={status.handDetected} />

        {status.smartTextActive && <div className="smart-text-banner">{status.smartTextMessage}</div>}

        <DebugPanel
          open={debugMode}
          fps={status.fps}
          modelReady={modelReady}
          info={status.debug}
          activeGesture={status.activeGesture}
          stable={status.effectiveGesture === status.activeGesture}
        />

        <SettingsPanel
          open={settingsOpen}
          confidenceThreshold={confidenceThreshold}
          onConfidenceChange={setConfidenceThreshold}
          smoothingResponsiveness={smoothingResponsiveness}
          onSmoothingChange={setSmoothingResponsiveness}
          penWidth={whiteboard.penWidth}
          onPenWidthChange={whiteboard.setPenWidth}
          eraserWidth={whiteboard.eraserWidth}
          onEraserWidthChange={whiteboard.setEraserWidth}
          devices={camera.devices}
          activeDeviceId={camera.activeDeviceId}
          onDeviceChange={camera.switchDevice}
          previewSize={previewSize}
          onPreviewSizeChange={setPreviewSize}
        />

        <CameraPreview
          videoRef={camera.videoRef}
          size={previewSize}
          hidden={previewHidden}
          handLabel={status.handedness ?? '—'}
          onHide={() => setPreviewHidden(true)}
          onCycleSize={() => setPreviewSize((s) => (s === 'small' ? 'default' : s === 'default' ? 'large' : 'small'))}
        />
        {previewHidden && (
          <button className="chip-btn" style={{ position: 'absolute', right: 22, bottom: 22, zIndex: 30 }} onClick={() => setPreviewHidden(false)}>
            Show camera
          </button>
        )}

        <Toolbar
          effectiveGesture={status.effectiveGesture}
          manualTool={manualTool}
          onSelectTool={handleSetTool}
          canUndo={whiteboard.canUndo}
          canRedo={whiteboard.canRedo}
          onUndo={whiteboard.undo}
          onRedo={whiteboard.redo}
          onClear={() => {
            if (whiteboard.strokeEngineRef.current && whiteboard.strokeEngineRef.current.strokes.length > 3) {
              if (!window.confirm('Clear the whole whiteboard?')) return;
            }
            whiteboard.clear();
          }}
        />

        {showOnboarding && <Onboarding onDismiss={() => setShowOnboarding(false)} />}
      </div>
    </>
  );
}

function cameraErrorTitle(kind: string): string {
  switch (kind) {
    case 'permission-denied':
      return 'Camera Access Required';
    case 'not-found':
      return 'No Camera Detected';
    case 'unsupported-browser':
      return 'Browser Not Supported';
    default:
      return 'Camera Unavailable';
  }
}
