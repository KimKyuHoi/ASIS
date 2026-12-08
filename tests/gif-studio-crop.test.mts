import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CROP_MIN, cropFilter, cropProblem } from '../src/main/gif-studio/cropFilter.ts';
import {
  CROP_MIN as RENDERER_CROP_MIN,
  dragRegion,
  fullRegion,
  isFullRegion,
  regionFromPoints,
  sourceSize,
} from '../src/renderer/gif-studio/lib/region-crop.ts';

const media = { width: 640, height: 360 };

test('main·renderer 최소 크기가 같다', () => {
  assert.equal(CROP_MIN, RENDERER_CROP_MIN);
});

test('cropFilter: null 이면 필터 없음, 있으면 w:h:x:y + exact', () => {
  assert.equal(cropFilter(null), null);
  assert.equal(
    cropFilter({ x: 11, y: 7, width: 301, height: 99 }),
    'crop=301:99:11:7:exact=1',
  );
});

test('cropProblem: 정상 영역·원본 전체는 통과', () => {
  assert.equal(cropProblem({ x: 0, y: 0, width: 640, height: 360 }, media), null);
  assert.equal(cropProblem({ x: 624, y: 344, width: 16, height: 16 }, media), null);
});

test('cropProblem: 소수·음수·너무 작음·원본 밖은 거절', () => {
  assert.notEqual(cropProblem({ x: 0.5, y: 0, width: 100, height: 100 }, media), null);
  assert.notEqual(cropProblem({ x: -1, y: 0, width: 100, height: 100 }, media), null);
  assert.notEqual(cropProblem({ x: 0, y: 0, width: 15, height: 100 }, media), null);
  assert.notEqual(cropProblem({ x: 600, y: 0, width: 41, height: 100 }, media), null);
  assert.notEqual(cropProblem({ x: 0, y: 300, width: 100, height: 61 }, media), null);
});

test('regionFromPoints: 거꾸로 끌어도 양수 크기, 원본 밖은 잘림, 정수 픽셀', () => {
  assert.deepEqual(
    regionFromPoints({ x: 200.4, y: 100.6 }, { x: 50.2, y: -20 }, media),
    { x: 50, y: 0, width: 150, height: 101 },
  );
  assert.deepEqual(
    regionFromPoints({ x: 600, y: 300 }, { x: 900, y: 999 }, media),
    { x: 600, y: 300, width: 40, height: 60 },
  );
});

test('dragRegion move: 원본 안에서만 이동', () => {
  const origin = { x: 100, y: 100, width: 200, height: 100 };
  const drag = { origin, handle: 'move' as const, bounds: media };
  const size = { width: 200, height: 100 };
  assert.deepEqual(dragRegion(drag, { x: 30.4, y: -10 }), { x: 130, y: 90, ...size });
  assert.deepEqual(dragRegion(drag, { x: 9999, y: 9999 }), { x: 440, y: 260, ...size });
  assert.deepEqual(dragRegion(drag, { x: -9999, y: -9999 }), { x: 0, y: 0, ...size });
});

test('dragRegion 핸들: 반대 변은 고정, 최소 크기·원본 경계에서 멈춤', () => {
  const origin = { x: 100, y: 100, width: 200, height: 100 };
  const nw = { origin, handle: 'nw' as const, bounds: media };
  assert.deepEqual(dragRegion(nw, { x: -50, y: -20 }), { x: 50, y: 80, width: 250, height: 120 });
  assert.deepEqual(dragRegion(nw, { x: 500, y: 500 }), {
    x: 300 - CROP_MIN,
    y: 200 - CROP_MIN,
    width: CROP_MIN,
    height: CROP_MIN,
  });
  const e = { origin, handle: 'e' as const, bounds: media };
  assert.deepEqual(dragRegion(e, { x: 9999, y: 50 }), { x: 100, y: 100, width: 540, height: 100 });
  const s = { origin, handle: 's' as const, bounds: media };
  assert.deepEqual(dragRegion(s, { x: 50, y: 30 }), { x: 100, y: 100, width: 200, height: 130 });
});

test('fullRegion·isFullRegion·sourceSize', () => {
  const full = fullRegion(media);
  assert.ok(isFullRegion(full, media));
  assert.ok(!isFullRegion({ ...full, width: 639 }, media));
  assert.deepEqual(sourceSize(media, null), media);
  assert.deepEqual(sourceSize(media, { x: 10, y: 10, width: 320, height: 180 }), {
    width: 320,
    height: 180,
  });
});
