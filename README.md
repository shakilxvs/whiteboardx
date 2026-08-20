# Handmark — Gesture-Controlled Whiteboard for Teachers

Handmark turns a laptop or desktop webcam into a gesture-controlled digital
whiteboard. Show one finger to write, two to erase, three to capture
handwriting, five to mark a space — no mouse, no stylus, no keyboard needed
for the core interaction.

Built for teachers, tutors, and presenters who want to write and erase on a
digital screen using only their hand in front of a camera.

## Features

- **Real hand tracking** — MediaPipe's `HandLandmarker` runs entirely in the
  browser (WASM/WebGL), not a color- or motion-based hack. A pencil, stick,
  or bottle held up to the camera does not trigger a gesture, because there's
  no hand skeleton for the model to find.
- **Four reliable gestures** — Pen (1 finger), Eraser (2 fingers), Smart Text
  (3 fingers), Space (5 fingers), plus a fist to pause. Reliability over
  gesture count was the explicit design goal.
- **Temporal gesture stabilization** — a state machine requires each gesture
  to hold steady for a configurable window before activating, and gives an
  already-active gesture a short grace period before dropping out, so normal
  hand movement doesn't flicker between tools.
- **Smooth, low-latency drawing** — exponential smoothing on the cursor,
  correct coordinate mapping between the (possibly differently-shaped) camera
  frame and canvas, devicePixelRatio-aware rendering for crisp strokes on
  Retina displays.
- **"Intelligent" eraser** — removes only the stroke segments under the
  cursor rather than wiping raw pixels, so partially-erased strokes stay
  clean; full undo/redo/clear on top of the same stroke history.
- **Mirrored camera, correct whiteboard** — the camera preview behaves like a
  mirror; the board itself never reverses text, because the mirroring is
  handled purely as a coordinate transform, not by flipping what's drawn.
- **Camera preview controls** — draggable, resizable (small/default/large),
  hideable without stopping tracking, plus device selection.
- **Fullscreen mode**, a settings panel (confidence threshold, smoothing,
  pen/eraser size, camera device), a dev-only debug overlay (`D`), and
  keyboard shortcuts for every core action.
- **Privacy by construction** — camera frames are processed locally in the
  browser. Nothing is uploaded, logged, or stored.

## What's intentionally *not* faked

Smart Text captures and groups your strokes, but converting that ink into
clean typed text needs a real handwriting-recognition model or API, which is
out of scope for a from-scratch build. Rather than pretending this works,
`src/handwriting/HandwritingRecognizer.ts` defines the interface the rest of
the app calls, and the shipped implementation (`NotConnectedRecognizer`)
honestly reports `not-implemented` — your handwriting is kept exactly as
drawn instead of being replaced with fabricated text. Swapping in a real
recognizer later means implementing that one interface; nothing else in the
app needs to change.

## Architecture

The computer-vision layer is kept fully separate from React/UI code:

```
Camera (useCamera)
   ↓
Vision Engine (vision/HandTracker — MediaPipe wrapper)
   ↓
Hand Landmarks (vision/LandmarkProcessor — picks the primary hand)
   ↓
Gesture Engine (vision/GestureRecognizer + utils/confidence — pure classification)
   ↓
Gesture State Machine (vision/GestureStateMachine — temporal stabilization)
   ↓
Whiteboard Controller (hooks/useGestureControl — orchestrates the per-frame loop)
   ↓
Canvas Renderer (drawing/StrokeEngine + drawing/CanvasRenderer)
```

```
src/
  components/        UI only — CameraPreview, Whiteboard, Toolbar,
                      GestureIndicator, PermissionScreen, SettingsPanel,
                      DebugPanel, Onboarding, Topbar
  vision/             HandTracker, LandmarkProcessor, GestureRecognizer,
                      GestureStateMachine
  drawing/            StrokeEngine, CanvasRenderer, CoordinateMapper, Smoothing
  handwriting/        HandwritingRecognizer (interface + stub), StrokeGrouper
  hooks/              useCamera, useHandTracking, useGestureControl,
                      useWhiteboard, useFullscreen, useKeyboardShortcuts
  types/              gestures.ts, drawing.ts, camera.ts
  utils/              geometry.ts, confidence.ts, smoothing.ts
  config/             gestures.ts (all tunable constants live here)
```

**Performance note:** hand tracking runs at up to 60fps, but the UI does not
re-render 60 times a second. `useGestureControl` keeps per-frame landmark and
cursor data in refs and drives the canvases imperatively; only a throttled
status snapshot (gesture label, confidence, fps) is pushed into React state,
and only when it actually changes or on a ~10Hz tick for the live confidence
readout.

## Gesture reference

| Gesture | Fingers | Action |
|---|---|---|
| Pen | Index only | Draw |
| Eraser | Index + middle | Erase (intelligently, not full wipe) |
| Smart Text | Index + middle + ring | Capture handwriting ink |
| Space | All five | Insert a space while in Smart Text |
| Fist | None | Pause / safe state |

Stability windows and the confidence threshold are tunable in `src/config/gestures.ts`
or live from the in-app Settings panel.

## Local setup

Requires Node.js 18+.

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # type-checks with tsc, then builds to dist/
npm run preview   # serves the production build locally
```

No environment variables are required for core functionality — see
`.env.example` for the optional (currently unused) handwriting-recognition
provider placeholders.

### Camera requirements

- A webcam and browser permission to use it.
- **HTTPS is required in production** (or `localhost` in development) — this
  is a browser platform requirement for `getUserMedia`, not something this
  app can work around.
- Tested against current Chrome, Edge, and Firefox. Safari support depends on
  its WebGL/WASM feature set for MediaPipe's GPU delegate; the app
  automatically falls back to a CPU delegate if GPU initialization fails.

## Deployment (Vercel)

```bash
npm i -g vercel   # if you don't have it
vercel
```

Or connect the GitHub repo to Vercel directly — `vercel.json` pins the
framework to Vite and sets a `Permissions-Policy` header allowing camera
access. No server or backend is required.

## Privacy

Camera video is processed **locally in the browser**. Landmarks are computed
on-device by MediaPipe's WASM/WebGL runtime; no video frame, image, or
landmark data is ever sent to a server. There is no analytics and no
background network activity beyond loading the (cacheable, versioned)
MediaPipe model and WASM assets from Google's CDN on first load.

## Known limitations

- Smart Text captures ink but does not yet convert it to typed text (see
  above) — the abstraction is in place, the model/API is not.
- Optimized for a single primary hand; a second hand in frame is ignored
  rather than causing conflicting input.
- No multi-page boards, saved sessions, export, or shape/highlighter tools
  yet — the architecture (separate `drawing/` and `handwriting/` layers,
  a central `config/`) was set up to make adding them straightforward.
- No automated test suite yet.

## Roadmap

Multiple pen colors, highlighter, shapes/lines/arrows, text boxes, save/export
(PNG/PDF), presentation mode, multi-page boards, board backgrounds/grid/dark
mode, a real handwriting-recognition backend, and multi-hand support.

## License

MIT — see `LICENSE`.
