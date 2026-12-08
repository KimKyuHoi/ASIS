import type { GifCropRect } from './types';

export const CROP_MIN = 16;

export function cropProblem(
  crop: GifCropRect,
  media: { width: number; height: number },
): string | null {
  const values = [crop.x, crop.y, crop.width, crop.height];
  if (values.some((v) => !Number.isInteger(v))) {
    return `crop 은 정수 픽셀: ${JSON.stringify(crop)}`;
  }
  if (crop.x < 0 || crop.y < 0) return `crop 시작점이 음수: ${JSON.stringify(crop)}`;
  if (crop.width < CROP_MIN || crop.height < CROP_MIN) {
    return `crop 은 ${CROP_MIN}px 이상: ${JSON.stringify(crop)}`;
  }
  if (crop.x + crop.width > media.width || crop.y + crop.height > media.height) {
    return `crop 이 원본(${media.width}×${media.height})을 벗어남: ${JSON.stringify(crop)}`;
  }
  return null;
}

export function cropFilter(crop: GifCropRect | null): string | null {
  if (crop === null) return null;
  return `crop=${crop.width}:${crop.height}:${crop.x}:${crop.y}:exact=1`;
}
