import type { GifCropRect } from '../../../main/gif-studio/types';

export type Size = { width: number; height: number };
type Point = { x: number; y: number };

export const CROP_MIN = 16;

export const RESIZE_HANDLES = {
  nw: [-1, -1],
  n: [0, -1],
  ne: [1, -1],
  e: [1, 0],
  se: [1, 1],
  s: [0, 1],
  sw: [-1, 1],
  w: [-1, 0],
} as const;

export type ResizeHandle = keyof typeof RESIZE_HANDLES;

export function isResizeHandle(value: string): value is ResizeHandle {
  return Object.hasOwn(RESIZE_HANDLES, value);
}

export function fullRegion(size: Size): GifCropRect {
  return { x: 0, y: 0, width: size.width, height: size.height };
}

export function isFullRegion(rect: GifCropRect, size: Size): boolean {
  return rect.x === 0 && rect.y === 0 && rect.width === size.width && rect.height === size.height;
}

export function isUsableRegion(rect: GifCropRect): boolean {
  return rect.width >= CROP_MIN && rect.height >= CROP_MIN;
}

export function sourceSize(media: Size, crop: GifCropRect | null): Size {
  return crop === null ? { width: media.width, height: media.height } : {
    width: crop.width,
    height: crop.height,
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function regionFromPoints(a: Point, b: Point, bounds: Size): GifCropRect {
  const x0 = clamp(Math.round(Math.min(a.x, b.x)), 0, bounds.width);
  const y0 = clamp(Math.round(Math.min(a.y, b.y)), 0, bounds.height);
  const x1 = clamp(Math.round(Math.max(a.x, b.x)), 0, bounds.width);
  const y1 = clamp(Math.round(Math.max(a.y, b.y)), 0, bounds.height);
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

export type RegionDrag = {
  origin: GifCropRect;
  handle: ResizeHandle | 'move';
  bounds: Size;
};

export function dragRegion(drag: RegionDrag, delta: Point): GifCropRect {
  const { origin: o, bounds } = drag;
  const dx = Math.round(delta.x);
  const dy = Math.round(delta.y);
  if (drag.handle === 'move') {
    return {
      ...o,
      x: clamp(o.x + dx, 0, bounds.width - o.width),
      y: clamp(o.y + dy, 0, bounds.height - o.height),
    };
  }
  const [hx, hy] = RESIZE_HANDLES[drag.handle];
  let left = o.x;
  let top = o.y;
  let right = o.x + o.width;
  let bottom = o.y + o.height;
  if (hx < 0) left = clamp(left + dx, 0, right - CROP_MIN);
  if (hx > 0) right = clamp(right + dx, left + CROP_MIN, bounds.width);
  if (hy < 0) top = clamp(top + dy, 0, bottom - CROP_MIN);
  if (hy > 0) bottom = clamp(bottom + dy, top + CROP_MIN, bounds.height);
  return { x: left, y: top, width: right - left, height: bottom - top };
}
