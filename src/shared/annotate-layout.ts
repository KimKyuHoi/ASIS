export type Box = { x: number; y: number; w: number; h: number };

export const ANNOTATE_TOOLBAR = { w: 560, h: 80 } as const;
export const TOOLBAR_GAP = 8;

export type AnnotateLayout = {
  window: Box;
  image: Box;
  toolbar: { x: number; y: number };
};

function fits(box: Box, area: Box): boolean {
  return box.x >= area.x && box.y >= area.y &&
    box.x + box.w <= area.x + area.w && box.y + box.h <= area.y + area.h;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function roundBox(box: Box): Box {
  const x = Math.round(box.x);
  const y = Math.round(box.y);
  return {
    x,
    y,
    w: Math.max(1, Math.round(box.x + box.w) - x),
    h: Math.max(1, Math.round(box.y + box.h) - y),
  };
}

export function placeToolbar(rect: Box, workArea: Box, toolbar: { w: number; h: number }): Box {
  const maxX = workArea.x + Math.max(0, workArea.w - toolbar.w);
  const x = clamp(rect.x + rect.w - toolbar.w, workArea.x, maxX);
  const below = { x, y: rect.y + rect.h + TOOLBAR_GAP, ...toolbar };
  if (fits(below, workArea)) return below;
  const above = { x, y: rect.y - toolbar.h - TOOLBAR_GAP, ...toolbar };
  if (fits(above, workArea)) return above;
  const insideY = rect.y + rect.h - toolbar.h - TOOLBAR_GAP;
  const y = clamp(insideY, workArea.y, workArea.y + Math.max(0, workArea.h - toolbar.h));
  return { x, y, ...toolbar };
}

export function layoutAnnotate(
  rect: Box,
  workArea: Box,
  toolbar: { w: number; h: number } = ANNOTATE_TOOLBAR,
): AnnotateLayout {
  const image = roundBox(rect);
  const bar = placeToolbar(image, workArea, toolbar);
  const left = Math.min(image.x, bar.x);
  const top = Math.min(image.y, bar.y);
  const right = Math.max(image.x + image.w, bar.x + bar.w);
  const bottom = Math.max(image.y + image.h, bar.y + bar.h);
  return {
    window: { x: left, y: top, w: right - left, h: bottom - top },
    image: { ...image, x: image.x - left, y: image.y - top },
    toolbar: { x: bar.x - left, y: bar.y - top },
  };
}

export const ESC_CONFIRM_MS = 1500;

export function decideEscape(
  shapeCount: number,
  armedAt: number | null,
  now: number,
): 'close' | 'arm' {
  if (shapeCount === 0) return 'close';
  if (armedAt !== null && now - armedAt <= ESC_CONFIRM_MS) return 'close';
  return 'arm';
}
