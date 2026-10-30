type Coordinate = { latitude: number; longitude: number };

// Update the actual marker prop, including on Expo Go/Fabric map renderers.
// Return a cancellation function so a new fix starts at the displayed position.
export function animateCoordinate(
  from: Coordinate,
  to: Coordinate,
  duration: number,
  update: (coordinate: Coordinate) => void,
): () => void {
  let frame: number;
  let start: number | undefined;
  let cancelled = false;
  let lastPaint = -Infinity;
  function tick(time: number) {
    if (cancelled) return;
    start ??= time;
    const progress = Math.min(1, Math.max(0, (time - start) / duration));
    // Bound React/native marker updates to 30 fps.
    if (time - lastPaint >= 1000 / 30 || progress === 1) {
      lastPaint = time;
      update(progress === 1 ? { ...to } : {
        latitude: from.latitude + (to.latitude - from.latitude) * progress,
        longitude: from.longitude + (to.longitude - from.longitude) * progress,
      });
    }
    if (progress < 1) frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  return () => { cancelled = true; cancelAnimationFrame(frame); };
}
