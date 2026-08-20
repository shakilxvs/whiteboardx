import type { Point } from '../types';

/**
 * Maps a normalized landmark coordinate (from the raw, unmirrored video
 * buffer MediaPipe sees) into canvas pixel space.
 *
 * Two corrections happen here:
 *  1. Mirroring — the camera preview is flipped horizontally via CSS so it
 *     behaves like a mirror. Landmarks come from the *unflipped* buffer, so
 *     we flip x ourselves (`1 - nx`) to keep the drawn cursor consistent
 *     with what the user sees themselves doing in the preview.
 *  2. Aspect-ratio cropping — the video's native aspect ratio rarely matches
 *     the canvas's, so we replicate `object-fit: cover` semantics: crop the
 *     longer axis rather than stretching, so a circle traced in the air stays
 *     a circle on the board.
 */
export function mapToCanvas(
  nx: number,
  ny: number,
  videoWidth: number,
  videoHeight: number,
  canvasWidth: number,
  canvasHeight: number,
): Point {
  const mirroredX = 1 - nx;
  const videoAspect = videoWidth / videoHeight;
  const canvasAspect = canvasWidth / canvasHeight;

  let sx: number, sy: number, sw: number, sh: number;
  if (videoAspect > canvasAspect) {
    sh = videoHeight;
    sw = videoHeight * canvasAspect;
    sx = (videoWidth - sw) / 2;
    sy = 0;
  } else {
    sw = videoWidth;
    sh = videoWidth / canvasAspect;
    sx = 0;
    sy = (videoHeight - sh) / 2;
  }

  const px = mirroredX * videoWidth;
  const py = ny * videoHeight;

  return {
    x: ((px - sx) / sw) * canvasWidth,
    y: ((py - sy) / sh) * canvasHeight,
  };
}
