import { BgraCanvas, GLYPH_H, textWidth, type Rgb } from './bgraCanvas';
import { computeLayout, type CompareLayout, type Panel } from './compareLayout';
import { DEFAULT_DIFF_OPTIONS, findChangedBoxes, type Bitmap, type Box } from './diffBoxes';

const BACKGROUND: Rgb = { r: 236, g: 236, b: 238 };
const BEFORE_LABEL_BG: Rgb = { r: 99, g: 99, b: 102 };
const AFTER_LABEL_BG: Rgb = { r: 229, g: 57, b: 53 };
const LABEL_TEXT: Rgb = { r: 255, g: 255, b: 255 };
const CHANGE_COLOR: Rgb = { r: 229, g: 57, b: 53 };
const CHANGE_FILL_ALPHA = 0.16;
const CHANGE_STROKE_PT = 2;
const CHANGE_PAD_PT = 3;
const DIFF_CELL_PT = 8;

export type CompareComposition = {
  canvas: BgraCanvas;
  boxes: Box[];
  layout: CompareLayout;
};

function drawLabel(canvas: BgraCanvas, panel: Panel, spec: { text: string; bg: Rgb }): void {
  canvas.fillRect(panel.label, spec.bg);
  const scale = Math.max(1, Math.floor(panel.label.h / (GLYPH_H * 2)));
  const padX = Math.round(panel.label.h * 0.4);
  const y = panel.label.y + Math.round((panel.label.h - GLYPH_H * scale) / 2);
  if (textWidth(spec.text, scale) + padX * 2 > panel.label.w) return;
  canvas.drawText(spec.text, { x: panel.label.x + padX, y, scale }, LABEL_TEXT);
}

function drawChanges(
  canvas: BgraCanvas,
  image: Panel['image'],
  ctx: { boxes: Box[]; unit: number },
): void {
  const pad = CHANGE_PAD_PT * ctx.unit;
  const stroke = CHANGE_STROKE_PT * ctx.unit;
  for (const box of ctx.boxes) {
    const x0 = Math.max(image.x, image.x + box.x - pad);
    const y0 = Math.max(image.y, image.y + box.y - pad);
    const x1 = Math.min(image.x + image.w, image.x + box.x + box.w + pad);
    const y1 = Math.min(image.y + image.h, image.y + box.y + box.h + pad);
    const area = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    canvas.blendRect(area, CHANGE_COLOR, CHANGE_FILL_ALPHA);
    canvas.strokeRect(area, stroke, CHANGE_COLOR);
  }
}

export function changedBoxesFor(before: Bitmap, after: Bitmap, unit: number): Box[] {
  const cellSize = DIFF_CELL_PT * unit;
  return findChangedBoxes(before, after, { ...DEFAULT_DIFF_OPTIONS, cellSize, mergeGap: cellSize });
}

export function changePadPx(unit: number): number {
  return CHANGE_PAD_PT * unit;
}

export type ComposeOptions = {
  unit: number;
  highlight: boolean;
};

export function composeCompare(
  before: Bitmap,
  after: Bitmap,
  opts: ComposeOptions,
): CompareComposition {
  if (before.width !== after.width || before.height !== after.height) {
    throw new Error(
      `전후 캡처 크기가 다릅니다 — Before ${before.width}x${before.height}, ` +
      `After ${after.width}x${after.height} (캡처 사이 디스플레이 배율·배치가 바뀌었을 수 있음)`,
    );
  }
  const { unit } = opts;
  const boxes = changedBoxesFor(before, after, unit);
  const layout = computeLayout(before, unit);
  const canvas = new BgraCanvas(layout.width, layout.height);
  canvas.fillRect({ x: 0, y: 0, w: layout.width, h: layout.height }, BACKGROUND);
  canvas.blit(before, layout.before.image);
  canvas.blit(after, layout.after.image);
  drawLabel(canvas, layout.before, { text: 'BEFORE', bg: BEFORE_LABEL_BG });
  drawLabel(canvas, layout.after, { text: 'AFTER', bg: AFTER_LABEL_BG });
  if (opts.highlight) drawChanges(canvas, layout.after.image, { boxes, unit });
  return { canvas, boxes, layout };
}
