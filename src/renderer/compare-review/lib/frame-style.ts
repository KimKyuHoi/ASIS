import type { CSSProperties } from 'react';

export function frameStyle(size: { width: number; height: number; unit: number }): CSSProperties {
  const { width, height, unit } = size;
  if (width <= 0 || height <= 0 || unit <= 0) {
    throw new Error(`frameStyle: 잘못된 크기 ${width}x${height} @${unit}`);
  }
  return {
    '--review-ratio': `${width} / ${height}`,
    '--review-ratio-num': String(width / height),
    '--review-logical-w': `${width / unit}px`,
  } as CSSProperties;
}
