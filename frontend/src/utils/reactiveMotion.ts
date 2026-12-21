export interface ReactiveTiltState {
  rotateX: number;
  rotateY: number;
  shiftX: number;
  shiftY: number;
  glareX: number;
  glareY: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Compute smooth, clamped 3D perspective tilt, inner image inverse parallax shift,
 * and specular glare position from normalized pointer coordinates in [0, 1].
 */
export function computeTiltTransform(
  normX: number,
  normY: number,
  maxTiltDeg = 7,
  maxShiftPx = 14
): ReactiveTiltState {
  const x = clamp(normX, 0, 1);
  const y = clamp(normY, 0, 1);

  // Center at 0, range [-1, 1]
  const dx = (x - 0.5) * 2;
  const dy = (y - 0.5) * 2;

  return {
    rotateX: Number((-dy * maxTiltDeg).toFixed(2)),
    rotateY: Number((dx * maxTiltDeg).toFixed(2)),
    shiftX: Number((-dx * maxShiftPx).toFixed(2)),
    shiftY: Number((-dy * maxShiftPx).toFixed(2)),
    glareX: Number((x * 100).toFixed(1)),
    glareY: Number((y * 100).toFixed(1)),
  };
}

/**
 * Compute a clamped vertical scroll parallax translation in pixels for an image frame
 * relative to the viewport height.
 */
export function computeScrollParallaxOffset(
  rectTop: number,
  rectHeight: number,
  viewportHeight: number,
  amplitudePx = 24
): number {
  const safeVh = Math.max(1, viewportHeight);
  const totalSpan = safeVh + Math.max(0, rectHeight);
  const progress = clamp((safeVh - rectTop) / totalSpan, 0, 1);
  // Centered around 0: range [-amplitudePx, +amplitudePx]
  const centered = (progress - 0.5) * 2;
  return Number((centered * amplitudePx).toFixed(2));
}
