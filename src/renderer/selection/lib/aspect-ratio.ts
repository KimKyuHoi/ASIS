import type { Point } from '../types/selection';

export type ViewportSize = { width: number; height: number };

export function constrainToAspect(
  start: Point,
  current: Point,
  { ratio, viewport }: { ratio: number; viewport: ViewportSize },
): Point {
  if (!Number.isFinite(ratio) || ratio <= 0) {
    throw new Error(`constrainToAspect: ratio 는 유한한 양수여야 한다 (${String(ratio)})`);
  }
  const dx = current.x - start.x;
  const dy = current.y - start.y;
  const sx = dx < 0 ? -1 : 1;
  const sy = dy < 0 ? -1 : 1;
  const availW = Math.max(0, sx > 0 ? viewport.width - start.x : start.x);
  const availH = Math.max(0, sy > 0 ? viewport.height - start.y : start.y);

  const wanted = Math.max(Math.abs(dx), Math.abs(dy) * ratio);
  const w = Math.floor(Math.min(wanted, availW, availH * ratio));
  const h = Math.min(Math.round(w / ratio), Math.floor(availH));
  return { x: start.x + sx * w, y: start.y + sy * h };
}
