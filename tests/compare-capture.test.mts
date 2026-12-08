import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DEFAULT_DIFF_OPTIONS,
  findChangedBoxes,
  mergeNearBoxes,
  type Bitmap,
} from '../src/main/compare-capture/diffBoxes.ts';
import {
  chooseOrientation,
  computeLayout,
  unitFor,
} from '../src/main/compare-capture/compareLayout.ts';
import { BgraCanvas, textWidth } from '../src/main/compare-capture/bgraCanvas.ts';

function solid(width: number, height: number, gray = 255): Bitmap {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = gray;
    data[i + 1] = gray;
    data[i + 2] = gray;
    data[i + 3] = 255;
  }
  return { data, width, height };
}

type Area = { x: number; y: number; w: number; h: number };

function paint(src: Bitmap, area: Area, bgr: number[]): Bitmap {
  const data = new Uint8Array(src.data);
  for (let y = area.y; y < area.y + area.h; y++) {
    for (let x = area.x; x < area.x + area.w; x++) {
      const i = (y * src.width + x) * 4;
      data[i] = bgr[0];
      data[i + 1] = bgr[1];
      data[i + 2] = bgr[2];
    }
  }
  return { data, width: src.width, height: src.height };
}

const OPTS = { ...DEFAULT_DIFF_OPTIONS, cellSize: 16, mergeGap: 16 };

test('같은 이미지 → 바뀐 곳 없음', () => {
  const a = solid(100, 80);
  assert.deepEqual(findChangedBoxes(a, solid(100, 80), OPTS), []);
});

test('안티앨리어싱 수준의 작은 색 차이는 무시', () => {
  const a = solid(64, 64, 200);
  const b = paint(a, { x: 0, y: 0, w: 64, h: 64 }, [210, 190, 205]);
  assert.deepEqual(findChangedBoxes(a, b, OPTS), []);
});

test('흩어진 점 몇 개(셀당 기준 미만)는 노이즈로 무시', () => {
  const a = solid(64, 64);
  const b = paint(a, { x: 5, y: 5, w: 1, h: 1 }, [0, 0, 0]);
  const c = paint(b, { x: 40, y: 40, w: 2, h: 1 }, [0, 0, 0]);
  assert.deepEqual(findChangedBoxes(a, c, OPTS), []);
});

test('바뀐 사각형 하나 → 셀 경계로 맞춘 box 하나', () => {
  const a = solid(128, 96);
  const b = paint(a, { x: 20, y: 18, w: 30, h: 10 }, [0, 0, 255]);
  assert.deepEqual(findChangedBoxes(a, b, OPTS), [{ x: 16, y: 16, w: 48, h: 16 }]);
});

test('멀리 떨어진 두 변경 → box 두 개 (위→아래 순)', () => {
  const a = solid(200, 200);
  const one = paint(a, { x: 150, y: 150, w: 20, h: 20 }, [0, 0, 0]);
  const b = paint(one, { x: 10, y: 10, w: 10, h: 10 }, [0, 0, 0]);
  const boxes = findChangedBoxes(a, b, OPTS);
  assert.equal(boxes.length, 2);
  assert.ok(boxes[0].y < boxes[1].y);
});

test('가까운 변경(한 단어의 글자들)은 하나로 합친다', () => {
  const a = solid(200, 64);
  let b = a;
  for (const x of [10, 40, 70]) b = paint(b, { x, y: 20, w: 8, h: 8 }, [0, 0, 0]);
  assert.equal(findChangedBoxes(a, b, OPTS).length, 1);
});

test('이미지 끝의 잘린 셀은 이미지 경계 안으로 자른다', () => {
  const a = solid(50, 30);
  const b = paint(a, { x: 48, y: 25, w: 2, h: 5 }, [0, 0, 0]);
  assert.deepEqual(findChangedBoxes(a, b, OPTS), [{ x: 48, y: 16, w: 2, h: 14 }]);
});

test('크기가 다르면 throw', () => {
  assert.throws(() => findChangedBoxes(solid(10, 10), solid(10, 11), OPTS), /크기가 다름/);
});

test('버퍼 길이가 크기와 어긋나면 throw', () => {
  const bad = { data: new Uint8Array(10), width: 10, height: 10 };
  assert.throws(() => findChangedBoxes(bad, bad, OPTS), /비트맵 크기 불일치/);
});

test('mergeNearBoxes — 합친 결과가 또 다른 box 에 닿으면 연쇄로 합친다', () => {
  const merged = mergeNearBoxes(
    [
      { x: 0, y: 0, w: 10, h: 10 },
      { x: 100, y: 0, w: 10, h: 10 },
      { x: 15, y: 0, w: 80, h: 10 },
    ],
    5,
  );
  assert.deepEqual(merged, [{ x: 0, y: 0, w: 110, h: 10 }]);
});

test('방향 — 비율 1.6 이하는 좌우, 더 넓으면 상하', () => {
  assert.equal(chooseOrientation(800, 600), 'horizontal');
  assert.equal(chooseOrientation(160, 100), 'horizontal');
  assert.equal(chooseOrientation(161, 100), 'vertical');
  assert.equal(chooseOrientation(1920, 400), 'vertical');
});

test('레이아웃 — 좌우 배치 치수와 패널 위치', () => {
  const layout = computeLayout({ width: 400, height: 300 }, 2);
  assert.equal(layout.orientation, 'horizontal');
  assert.equal(layout.width, 24 * 2 + 400 * 2 + 24);
  assert.equal(layout.height, 24 * 2 + 44 + 300);
  assert.deepEqual(layout.before.image, { x: 24, y: 68, w: 400, h: 300 });
  assert.deepEqual(layout.after.image, { x: 24 + 400 + 24, y: 68, w: 400, h: 300 });
  assert.deepEqual(layout.after.label, { x: 448, y: 24, w: 400, h: 44 });
});

test('레이아웃 — 상하 배치에서 After 는 Before 아래', () => {
  const layout = computeLayout({ width: 1000, height: 200 }, 1);
  assert.equal(layout.orientation, 'vertical');
  assert.equal(layout.width, 12 * 2 + 1000);
  assert.equal(layout.height, 12 * 2 + (22 + 200) * 2 + 12);
  assert.deepEqual(layout.after.image, { x: 12, y: 12 + 22 + 200 + 12 + 22, w: 1000, h: 200 });
});

test('레이아웃 — 잘못된 unit·크기는 throw', () => {
  assert.throws(() => computeLayout({ width: 10, height: 10 }, 1.5), /unit/);
  assert.throws(() => computeLayout({ width: 0, height: 10 }, 1), /크기가 0/);
});

test('unitFor — Retina 2배·혼합 배율 반올림·최소 1', () => {
  assert.equal(unitFor(1600, 800), 2);
  assert.equal(unitFor(801, 400), 2);
  assert.equal(unitFor(300, 800), 1);
  assert.throws(() => unitFor(100, 0), /영역 폭/);
});

test('BgraCanvas — fill·blend·stroke·blit 픽셀 값', () => {
  const canvas = new BgraCanvas(20, 20);
  canvas.fillRect({ x: 0, y: 0, w: 20, h: 20 }, { r: 0, g: 0, b: 0 });
  canvas.blendRect({ x: 0, y: 0, w: 10, h: 10 }, { r: 200, g: 100, b: 50 }, 0.5);
  assert.deepEqual(canvas.pixelAt(1, 1), [100, 50, 25, 255]);
  assert.deepEqual(canvas.pixelAt(15, 15), [0, 0, 0, 255]);

  canvas.strokeRect({ x: 10, y: 10, w: 10, h: 10 }, 2, { r: 255, g: 0, b: 0 });
  assert.deepEqual(canvas.pixelAt(10, 10), [255, 0, 0, 255]);
  assert.deepEqual(canvas.pixelAt(15, 15), [0, 0, 0, 255]);

  const src = paint(solid(4, 4, 0), { x: 0, y: 0, w: 4, h: 4 }, [1, 2, 3]);
  canvas.blit(src, { x: 18, y: -2 });
  assert.deepEqual(canvas.pixelAt(19, 0), [3, 2, 1, 255]);
  assert.deepEqual(canvas.pixelAt(19, 2), [0, 0, 0, 255]);
});

test('BgraCanvas — 글자 그리기와 폭, 없는 글자는 throw', () => {
  assert.equal(textWidth('AFTER', 2), (5 * 6 - 1) * 2);
  const canvas = new BgraCanvas(40, 10);
  canvas.drawText('T', { x: 0, y: 0, scale: 1 }, { r: 255, g: 255, b: 255 });
  assert.deepEqual(canvas.pixelAt(0, 0), [255, 255, 255, 255]);
  assert.deepEqual(canvas.pixelAt(0, 1), [0, 0, 0, 0]);
  assert.deepEqual(canvas.pixelAt(2, 1), [255, 255, 255, 255]);
  assert.throws(() => canvas.drawText('Z', { x: 0, y: 0, scale: 1 }, { r: 0, g: 0, b: 0 }), /글꼴에 없는/);
});
