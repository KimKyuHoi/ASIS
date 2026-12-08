export type MaskBitmap = { data: Uint8Array; width: number; height: number };

export type MaskColor = { r: number; g: number; b: number };

export type DiffMaskOptions = {
  threshold: number;
  spread: number;
  color: MaskColor;
};

export type DiffMask = MaskBitmap & {
  changedPixels: number;
};

const CHANNELS = 4;

function assertSameBitmaps(before: MaskBitmap, after: MaskBitmap): void {
  for (const [label, bmp] of [['before', before], ['after', after]] as const) {
    const expected = bmp.width * bmp.height * CHANNELS;
    if (bmp.width <= 0 || bmp.height <= 0 || bmp.data.length !== expected) {
      throw new Error(
        `diffMask: ${label} 비트맵 크기 불일치 (${bmp.width}x${bmp.height}, ` +
        `버퍼 ${bmp.data.length}B, 기대 ${expected}B)`,
      );
    }
  }
  if (before.width !== after.width || before.height !== after.height) {
    throw new Error(
      `diffMask: before/after 크기가 다름 ${before.width}x${before.height} vs ` +
      `${after.width}x${after.height}`,
    );
  }
}

export function changedPixelFlags(
  before: MaskBitmap,
  after: MaskBitmap,
  threshold: number,
): { flags: Uint8Array; count: number } {
  assertSameBitmaps(before, after);
  const total = before.width * before.height;
  const flags = new Uint8Array(total);
  const a = before.data;
  const b = after.data;
  let count = 0;
  for (let p = 0; p < total; p++) {
    const i = p * CHANNELS;
    const delta = Math.max(
      Math.abs(a[i] - b[i]),
      Math.abs(a[i + 1] - b[i + 1]),
      Math.abs(a[i + 2] - b[i + 2]),
      Math.abs(a[i + 3] - b[i + 3]),
    );
    if (delta > threshold) {
      flags[p] = 1;
      count++;
    }
  }
  return { flags, count };
}

type Grid = { width: number; height: number };

function dilateAxis(src: Uint8Array, grid: Grid, opts: { radius: number; axis: 'x' | 'y' }): Uint8Array {
  const { width, height } = grid;
  const { radius } = opts;
  const horizontal = opts.axis === 'x';
  const lines = horizontal ? height : width;
  const length = horizontal ? width : height;
  const step = horizontal ? 1 : width;
  const dst = new Uint8Array(src.length);
  for (let line = 0; line < lines; line++) {
    const start = horizontal ? line * width : line;
    let last = -Infinity;
    for (let k = 0; k < length; k++) {
      if (src[start + k * step] === 1) last = k;
      if (k - last <= radius) dst[start + k * step] = 1;
    }
    last = Infinity;
    for (let k = length - 1; k >= 0; k--) {
      if (src[start + k * step] === 1) last = k;
      if (last - k <= radius) dst[start + k * step] = 1;
    }
  }
  return dst;
}

export function dilateFlags(flags: Uint8Array, grid: Grid, radius: number): Uint8Array {
  if (!Number.isInteger(radius) || radius < 0) {
    throw new Error(`dilateFlags: radius 는 0 이상의 정수여야 함 (${radius})`);
  }
  if (flags.length !== grid.width * grid.height) {
    throw new Error(`dilateFlags: 플래그 길이 ${flags.length} != ${grid.width}x${grid.height}`);
  }
  if (radius === 0) return flags;
  const horizontal = dilateAxis(flags, grid, { radius, axis: 'x' });
  return dilateAxis(horizontal, grid, { radius, axis: 'y' });
}

export function buildDiffMask(
  before: MaskBitmap,
  after: MaskBitmap,
  opts: DiffMaskOptions,
): DiffMask {
  const { flags, count } = changedPixelFlags(before, after, opts.threshold);
  const { width, height } = before;
  const spread = dilateFlags(flags, { width, height }, opts.spread);
  const data = new Uint8Array(width * height * CHANNELS);
  const { r, g, b } = opts.color;
  for (let p = 0; p < spread.length; p++) {
    if (spread[p] === 0) continue;
    const i = p * CHANNELS;
    data[i] = b;
    data[i + 1] = g;
    data[i + 2] = r;
    data[i + 3] = 255;
  }
  return { data, width, height, changedPixels: count };
}
