import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_CANVAS_AREA_PX, MAX_CANVAS_PX, editorFitScale } from '../src/shared/editor-limits.ts';

test('상한 안쪽이면 줄이지 않는다 — 논리 4096 을 넘는 Retina 스크롤 결과도 그대로', () => {
  assert.equal(editorFitScale(2400, 12000), 1);
  assert.equal(editorFitScale(1000, MAX_CANVAS_PX), 1);
});

test('긴 변이 MAX_CANVAS_PX 를 넘으면 긴 변이 정확히 상한이 되게 줄인다', () => {
  const scale = editorFitScale(2000, MAX_CANVAS_PX * 2);
  assert.equal(scale, 0.5);
  assert.equal(MAX_CANVAS_PX * 2 * scale, MAX_CANVAS_PX);
});

test('가로로 긴 결과도 긴 변 기준', () => {
  assert.equal(editorFitScale(MAX_CANVAS_PX * 4, 800), 0.25);
});

test('한 변은 상한 안쪽이어도 면적이 넘으면 면적 기준으로 줄인다', () => {
  const w = 10000;
  const h = 16000;
  const scale = editorFitScale(w, h);
  assert.ok(scale < 1);
  assert.ok(w * scale * (h * scale) <= MAX_CANVAS_AREA_PX + 1);
});
