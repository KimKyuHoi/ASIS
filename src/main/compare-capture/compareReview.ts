import { readFile } from 'node:fs/promises';
import { UserFacingError } from '../userFacingError';
import { tMain } from '../i18n/strings';
import { imageFromBgra, readComparePair } from './compareImage';
import { changePadPx, changedBoxesFor } from './composeCompare';
import { unitFor } from './compareLayout';
import { DEFAULT_DIFF_OPTIONS } from './diffBoxes';
import { buildDiffMask, type MaskColor } from './diffMask';
import type { CompareReviewBox, CompareReviewData } from './types';

export const DIFF_HIGHLIGHT: MaskColor = { r: 0, g: 229, b: 214 };

function clipBox(
  box: CompareReviewBox,
  pad: number,
  size: { w: number; h: number },
): CompareReviewBox {
  const x0 = Math.max(0, box.x - pad);
  const y0 = Math.max(0, box.y - pad);
  const x1 = Math.min(size.w, box.x + box.w + pad);
  const y1 = Math.min(size.h, box.y + box.h + pad);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export async function buildReviewData(
  paths: { before: string; after: string },
  pointWidth: number,
): Promise<CompareReviewData> {
  const { before, after } = readComparePair(paths);
  const unit = unitFor(before.width, pointWidth);
  const mask = buildDiffMask(before, after, {
    threshold: DEFAULT_DIFF_OPTIONS.threshold,
    spread: unit,
    color: DIFF_HIGHLIGHT,
  });
  const maskPng = imageFromBgra(mask).toPNG();
  if (maskPng.length === 0) {
    throw new UserFacingError(tMain().compare.composeFailed, '비교 리뷰: 마스크 PNG 인코딩 실패');
  }
  const size = { w: before.width, h: before.height };
  const pad = changePadPx(unit);
  const boxes = changedBoxesFor(before, after, unit).map((box) => clipBox(box, pad, size));
  const [beforePng, afterPng] = await Promise.all([readFile(paths.before), readFile(paths.after)]);
  return {
    before: new Uint8Array(beforePng),
    after: new Uint8Array(afterPng),
    mask: new Uint8Array(maskPng),
    width: before.width,
    height: before.height,
    unit,
    boxes,
  };
}
