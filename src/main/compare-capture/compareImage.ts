import { nativeImage, type NativeImage } from 'electron';
import { writeFile } from 'node:fs/promises';
import { UserFacingError } from '../userFacingError';
import { tMain } from '../i18n/strings';
import { composeCompare } from './composeCompare';
import { unitFor } from './compareLayout';
import type { Bitmap } from './diffBoxes';

const CHANNELS = 4;

function readBitmap(path: string): Bitmap {
  const img = nativeImage.createFromPath(path);
  if (img.isEmpty()) {
    throw new UserFacingError(tMain().compare.composeFailed, `비교 캡처: 빈 이미지 ${path}`);
  }
  const { width, height } = img.getSize();
  const buf = img.toBitmap();
  if (buf.length !== width * height * CHANNELS) {
    throw new UserFacingError(
      tMain().compare.composeFailed,
      `비교 캡처: bitmap 크기 불일치 (${buf.length} != ${width * height * CHANNELS})`,
    );
  }
  return { data: buf, width, height };
}

export type ComparePair = { before: Bitmap; after: Bitmap };

export function readComparePair(paths: { before: string; after: string }): ComparePair {
  const before = readBitmap(paths.before);
  const after = readBitmap(paths.after);
  if (before.width !== after.width || before.height !== after.height) {
    throw new UserFacingError(
      tMain().compare.sizeMismatch,
      `before ${before.width}x${before.height} / after ${after.width}x${after.height}`,
    );
  }
  return { before, after };
}

export function imageFromBgra(bitmap: Bitmap): NativeImage {
  const buf = Buffer.from(bitmap.data.buffer, bitmap.data.byteOffset, bitmap.data.byteLength);
  const image = nativeImage.createFromBitmap(buf, { width: bitmap.width, height: bitmap.height });
  if (image.isEmpty()) {
    throw new UserFacingError(tMain().compare.composeFailed, '비교 캡처: 비트맵 → 이미지 변환 결과가 비어 있음');
  }
  return image;
}

export type CompareComposeOptions = {
  pointWidth: number;
  highlight: boolean;
};

export type CompareImageResult = { image: NativeImage; changes: number };

export function composeCompareImage(
  paths: { before: string; after: string },
  opts: CompareComposeOptions,
): CompareImageResult {
  const { before, after } = readComparePair(paths);
  const unit = unitFor(before.width, opts.pointWidth);
  const { canvas, boxes } = composeCompare(before, after, { unit, highlight: opts.highlight });
  return { image: imageFromBgra(canvas), changes: boxes.length };
}

export async function composeCompareFiles(
  paths: { before: string; after: string; out: string },
  opts: CompareComposeOptions,
): Promise<{ changes: number }> {
  const { image, changes } = composeCompareImage(paths, opts);
  const png = image.toPNG();
  if (png.length === 0) {
    throw new UserFacingError(tMain().compare.composeFailed, '비교 캡처: PNG 인코딩 결과가 비어 있음');
  }
  await writeFile(paths.out, png);
  return { changes };
}
