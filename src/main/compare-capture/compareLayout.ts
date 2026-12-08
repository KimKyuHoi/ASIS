export type Orientation = 'horizontal' | 'vertical';

export const WIDE_RATIO = 1.6;

const MARGIN_PT = 12;
const GAP_PT = 12;
const LABEL_H_PT = 22;

export type Rect = { x: number; y: number; w: number; h: number };

export type Panel = {
  label: Rect;
  image: Rect;
};

export type CompareLayout = {
  orientation: Orientation;
  width: number;
  height: number;
  before: Panel;
  after: Panel;
  unit: number;
};

export function chooseOrientation(width: number, height: number): Orientation {
  return width <= height * WIDE_RATIO ? 'horizontal' : 'vertical';
}

function panelAt(x: number, y: number, size: { w: number; h: number; labelH: number }): Panel {
  return {
    label: { x, y, w: size.w, h: size.labelH },
    image: { x, y: y + size.labelH, w: size.w, h: size.h },
  };
}

export function computeLayout(
  image: { width: number; height: number },
  unit: number,
): CompareLayout {
  if (!Number.isInteger(unit) || unit < 1) {
    throw new Error(`computeLayout: unit 은 1 이상의 정수여야 함 (${unit})`);
  }
  if (image.width <= 0 || image.height <= 0) {
    throw new Error(`computeLayout: 이미지 크기가 0 (${image.width}x${image.height})`);
  }
  const margin = MARGIN_PT * unit;
  const gap = GAP_PT * unit;
  const labelH = LABEL_H_PT * unit;
  const size = { w: image.width, h: image.height, labelH };
  const orientation = chooseOrientation(image.width, image.height);
  const before = panelAt(margin, margin, size);
  if (orientation === 'horizontal') {
    return {
      orientation,
      width: margin * 2 + image.width * 2 + gap,
      height: margin * 2 + labelH + image.height,
      before,
      after: panelAt(margin + image.width + gap, margin, size),
      unit,
    };
  }
  return {
    orientation,
    width: margin * 2 + image.width,
    height: margin * 2 + (labelH + image.height) * 2 + gap,
    before,
    after: panelAt(margin, margin + labelH + image.height + gap, size),
    unit,
  };
}

export function unitFor(pixelWidth: number, pointWidth: number): number {
  if (pointWidth <= 0) throw new Error(`unitFor: 영역 폭이 0 이하 (${pointWidth})`);
  return Math.max(1, Math.round(pixelWidth / pointWidth));
}
