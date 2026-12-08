/**
 * Applies a soft-edged circular brush stroke directly onto an 8-bit alpha mask.
 */
export function applyMaskBrushStroke(
  mask: Uint8ClampedArray,
  width: number,
  height: number,
  cx: number,
  cy: number,
  radius: number,
  mode: 'restore' | 'erase',
  hardness = 0.75
): void {
  const r = Math.max(1, Math.round(radius));
  const minX = Math.max(0, Math.floor(cx - r));
  const maxX = Math.min(width - 1, Math.ceil(cx + r));
  const minY = Math.max(0, Math.floor(cy - r));
  const maxY = Math.min(height - 1, Math.ceil(cy + r));
  const rSq = r * r;
  const targetAlpha = mode === 'restore' ? 255 : 0;

  for (let y = minY; y <= maxY; y++) {
    const dy = y - cy;
    for (let x = minX; x <= maxX; x++) {
      const dx = x - cx;
      const distSq = dx * dx + dy * dy;
      if (distSq > rSq) continue;

      const dist = Math.sqrt(distSq) / r;
      let strength = 1;
      if (dist > hardness) {
        strength = 1 - (dist - hardness) / Math.max(0.001, 1 - hardness);
      }
      strength = Math.max(0, Math.min(1, strength));

      const idx = y * width + x;
      const current = mask[idx] ?? 0;
      mask[idx] = Math.round(current + (targetAlpha - current) * strength);
    }
  }
}

/**
 * Draws a continuous line of brush strokes between two points so fast pointer
 * movements never leave gaps.
 */
export function applyMaskBrushLine(
  mask: Uint8ClampedArray,
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  radius: number,
  mode: 'restore' | 'erase',
  hardness = 0.75
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const distance = Math.hypot(dx, dy);
  const step = Math.max(1, radius * 0.25);
  const steps = Math.max(1, Math.ceil(distance / step));

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    applyMaskBrushStroke(
      mask,
      width,
      height,
      x0 + dx * t,
      y0 + dy * t,
      radius,
      mode,
      hardness
    );
  }
}
