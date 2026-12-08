import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ESC_CONFIRM_MS,
  TOOLBAR_GAP,
  decideEscape,
  layoutAnnotate,
  placeToolbar,
  roundBox,
} from '../src/shared/annotate-layout.ts';
import {
  commandForKey,
  isAnnotateTool,
  type KeyInput,
} from '../src/renderer/annotate/lib/annotate-keys.ts';

const AREA = { x: 0, y: 25, w: 1440, h: 875 };
const BAR = { w: 560, h: 80 };

test('roundBox: 가장자리를 정수 격자에 맞추고 최소 1px', () => {
  const rounded = roundBox({ x: 10.4, y: 20.6, w: 100.2, h: 0.1 });
  assert.deepEqual(rounded, { x: 10, y: 21, w: 101, h: 1 });
  assert.deepEqual(roundBox({ x: 0, y: 0, w: 50, h: 40 }), { x: 0, y: 0, w: 50, h: 40 });
});

test('placeToolbar: 기본은 rect 아래, 오른쪽 끝 정렬', () => {
  const bar = placeToolbar({ x: 300, y: 100, w: 600, h: 300 }, AREA, BAR);
  assert.deepEqual(bar, { x: 340, y: 400 + TOOLBAR_GAP, ...BAR });
});

test('placeToolbar: 아래 자리가 없으면 위', () => {
  const bar = placeToolbar({ x: 300, y: 400, w: 600, h: 450 }, AREA, BAR);
  assert.equal(bar.y, 400 - BAR.h - TOOLBAR_GAP);
});

test('placeToolbar: 위아래 모두 없으면 rect 안쪽 아래', () => {
  const rect = { x: 0, y: 25, w: 1440, h: 875 };
  const bar = placeToolbar(rect, AREA, BAR);
  assert.equal(bar.y, 25 + 875 - BAR.h - TOOLBAR_GAP);
  assert.equal(bar.x, 1440 - BAR.w);
});

test('placeToolbar: 좁은 rect 가 왼쪽 끝이면 workArea 안으로 가로 clamp', () => {
  const bar = placeToolbar({ x: 5, y: 100, w: 100, h: 100 }, AREA, BAR);
  assert.equal(bar.x, 0);
});

test('placeToolbar: 보조 디스플레이(음수 좌표) workArea 기준으로 판정', () => {
  const area = { x: -1920, y: 0, w: 1920, h: 1080 };
  const bar = placeToolbar({ x: -1000, y: 200, w: 400, h: 300 }, area, BAR);
  assert.deepEqual(bar, { x: -1160, y: 508, ...BAR });
});

test('layoutAnnotate: 창은 rect ∪ 툴바, 이미지·툴바는 창 로컬 좌표', () => {
  const layout = layoutAnnotate({ x: 300, y: 100, w: 200, h: 150 }, AREA, BAR);
  assert.deepEqual(layout.window, { x: 0, y: 100, w: 560, h: 150 + TOOLBAR_GAP + 80 });
  assert.deepEqual(layout.image, { x: 300, y: 0, w: 200, h: 150 });
  assert.deepEqual(layout.toolbar, { x: 0, y: 150 + TOOLBAR_GAP });
});

test('layoutAnnotate: 툴바가 rect 안쪽이면 창 = rect', () => {
  const layout = layoutAnnotate(AREA, AREA, BAR);
  assert.deepEqual(layout.window, AREA);
  assert.deepEqual(layout.image, { x: 0, y: 0, w: 1440, h: 875 });
});

test('layoutAnnotate: 소수 rect 는 반올림한 rect 로 배치', () => {
  const layout = layoutAnnotate({ x: 300.4, y: 100.6, w: 600.2, h: 300 }, AREA, BAR);
  assert.equal(layout.window.x, 300);
  assert.equal(layout.window.y, 101);
  assert.ok(Number.isInteger(layout.window.w) && Number.isInteger(layout.window.h));
});

test('decideEscape: 도형이 없으면 바로 닫는다', () => {
  assert.equal(decideEscape(0, null, 1000), 'close');
});

test('decideEscape: 도형이 있으면 두 번째 Esc 가 제한 시간 안일 때만 닫는다', () => {
  assert.equal(decideEscape(2, null, 1000), 'arm');
  assert.equal(decideEscape(2, 1000, 1000 + ESC_CONFIRM_MS), 'close');
  assert.equal(decideEscape(2, 1000, 1000 + ESC_CONFIRM_MS + 1), 'arm');
});

function key(partial: Partial<KeyInput>): KeyInput {
  return { key: '', code: '', meta: false, shift: false, alt: false, ...partial };
}

test('commandForKey: 액션 키', () => {
  assert.equal(commandForKey(key({ key: 'Escape' }), false), 'escape');
  assert.equal(commandForKey(key({ key: 'c', code: 'KeyC', meta: true }), false), 'copy');
  assert.equal(commandForKey(key({ key: 'Enter', code: 'Enter' }), false), 'copy');
  assert.equal(commandForKey(key({ key: 's', code: 'KeyS', meta: true }), false), 'save');
  assert.equal(commandForKey(key({ key: 'z', code: 'KeyZ', meta: true }), false), 'undo');
  assert.equal(
    commandForKey(key({ key: 'z', code: 'KeyZ', meta: true, shift: true }), false),
    'redo',
  );
});

test('commandForKey: 한글 자판에서도 code 로 판정', () => {
  assert.equal(commandForKey(key({ key: 'ㅊ', code: 'KeyC', meta: true }), false), 'copy');
});

test('commandForKey: Delete 는 선택이 있을 때만 삭제', () => {
  assert.equal(commandForKey(key({ key: 'Backspace', code: 'Backspace' }), true), 'delete');
  assert.deepEqual(commandForKey(key({ key: 'Backspace', code: 'Backspace' }), false), {
    kind: 'tool-key',
    code: 'Backspace',
  });
});

test('commandForKey: 수식키 없는 글자는 도구 후보, 그 밖의 조합은 무시', () => {
  assert.deepEqual(commandForKey(key({ key: 'r', code: 'KeyR' }), false), {
    kind: 'tool-key',
    code: 'KeyR',
  });
  assert.equal(commandForKey(key({ key: 'v', code: 'KeyV', meta: true }), false), null);
  assert.equal(commandForKey(key({ key: 'R', code: 'KeyR', shift: true }), false), null);
  assert.equal(commandForKey(key({ key: 'Enter', code: 'Enter', alt: true }), false), null);
});

test('isAnnotateTool: 툴바에 없는 도구는 거른다', () => {
  assert.equal(isAnnotateTool('rect'), true);
  assert.equal(isAnnotateTool('blur'), true);
  assert.equal(isAnnotateTool('ellipse'), false);
});
