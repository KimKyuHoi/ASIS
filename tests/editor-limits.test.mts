import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_CANVAS_PX, MAX_STAGE_PX, fitsEditorCanvas } from '../src/shared/editor-limits.ts';

test('Retina(2x) 스크롤 캡처 — 논리 긴 변이 MAX_STAGE_PX 이하면 에디터로 연다', () => {
  assert.equal(fitsEditorCanvas(2400, MAX_STAGE_PX * 2, 2), true);
  assert.equal(fitsEditorCanvas(2400, MAX_STAGE_PX * 2 + 2, 2), false);
});

test('1x 디스플레이 — 물리 = 논리라 MAX_STAGE_PX 가 기준', () => {
  assert.equal(fitsEditorCanvas(1200, MAX_STAGE_PX, 1), true);
  assert.equal(fitsEditorCanvas(1200, MAX_STAGE_PX + 1, 1), false);
});

test('배율이 커도 물리 긴 변이 MAX_CANVAS_PX 를 넘으면 에디터로 열지 않는다 (export 실패 방지)', () => {
  assert.equal(fitsEditorCanvas(1000, MAX_CANVAS_PX, 4), true);
  assert.equal(fitsEditorCanvas(1000, MAX_CANVAS_PX + 4, 5), false);
});

test('가로로 긴 결과도 긴 변 기준', () => {
  assert.equal(fitsEditorCanvas(MAX_STAGE_PX * 2 + 2, 800, 2), false);
});
